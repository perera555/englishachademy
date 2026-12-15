import "server-only";
import { db } from "./db";
import { getSettings } from "./settings";
import type { ActivityType, Skill } from "./generated/prisma/client";

export async function logActivity(input: {
  studentId: string;
  type: ActivityType;
  sessionId?: string | null;
  contentId?: string | null;
  skill?: Skill | null;
  isCorrect?: boolean | null;
  score?: number | null;
  durationSec?: number | null;
  payload?: unknown;
}) {
  await db.$transaction([
    db.sessionActivity.create({ data: { ...input, payload: (input.payload ?? undefined) as never } }),
    db.studentProfile.update({ where: { id: input.studentId }, data: { lastActiveAt: new Date() } }),
  ]);
}

// ───────────── Level gating (zero-to-hero ladder) ─────────────

/** Highest level order the student may study: their current level, or the next one after a passed level exam. */
export async function maxUnlockedLevelOrder(studentId: string) {
  const s = await db.studentProfile.findUniqueOrThrow({ where: { id: studentId }, include: { currentLevel: true } });
  return s.currentLevel?.order ?? 1;
}

export async function canEnrol(studentId: string, courseId: string) {
  const settings = await getSettings();
  const course = await db.course.findUniqueOrThrow({ where: { id: courseId }, include: { level: true } });
  if (!course.published) return { ok: false, reason: "This course is not available yet." };
  if (!settings.levelGateEnabled) return { ok: true as const };
  const max = await maxUnlockedLevelOrder(studentId);
  if (course.level.order <= max) return { ok: true as const };
  return {
    ok: false,
    reason: `Pass the final examination of your current level to unlock ${course.level.name}. Every level builds the foundation for the next one.`,
  };
}

// ───────────── Course tree with lock / completion state ─────────────

export async function getCourseTree(studentId: string, courseId: string) {
  const settings = await getSettings();
  const course = await db.course.findUniqueOrThrow({
    where: { id: courseId },
    include: {
      level: true,
      modules: {
        orderBy: { order: "asc" },
        include: {
          sessions: {
            orderBy: { number: "asc" },
            include: { contents: { select: { id: true, mandatory: true } }, assessments: { where: { published: true }, select: { id: true, title: true, type: true } } },
          },
          assessments: { where: { published: true }, select: { id: true, title: true, type: true, category: true } },
        },
      },
    },
  });
  const progress = await db.sessionProgress.findMany({
    where: { studentId, session: { module: { courseId } } },
  });
  const byId = new Map(progress.map((p) => [p.sessionId, p]));
  let prevCompleted = true;
  let total = 0, done = 0;
  const modules = course.modules.map((m) => ({
    ...m,
    sessions: m.sessions.map((s) => {
      const p = byId.get(s.id);
      const status = p?.status ?? "NOT_STARTED";
      const locked = s.unlockRule === "SEQUENTIAL" && settings.sequentialSessions ? !prevCompleted : false;
      const mandatory = s.contents.filter((c) => c.mandatory);
      const contentPct = mandatory.length
        ? Math.round((mandatory.filter((c) => p?.completedContent.includes(c.id)).length / mandatory.length) * 100)
        : 100;
      prevCompleted = status === "COMPLETED";
      total++;
      if (status === "COMPLETED") done++;
      const examUnlocked = status === "COMPLETED" || contentPct >= (s.minContentPercent ?? settings.minContentPercent);
      return { ...s, status, locked, contentPct, examUnlocked, bestScore: p?.bestScore ?? null };
    }),
  }));
  return { course, modules, total, done, percent: total ? Math.round((done / total) * 100) : 0 };
}

export async function isSessionUnlocked(studentId: string, sessionId: string) {
  const s = await db.learningSession.findUniqueOrThrow({ where: { id: sessionId }, include: { module: true } });
  const enrolled = await db.enrollment.findUnique({ where: { studentId_courseId: { studentId, courseId: s.module.courseId } } });
  if (!enrolled) return false;
  const tree = await getCourseTree(studentId, s.module.courseId);
  const found = tree.modules.flatMap((m) => m.sessions).find((x) => x.id === sessionId);
  return !!found && !found.locked;
}

// ───────────── Completion ─────────────

export async function ensureProgress(studentId: string, sessionId: string) {
  return db.sessionProgress.upsert({
    where: { studentId_sessionId: { studentId, sessionId } },
    create: { studentId, sessionId, status: "IN_PROGRESS", startedAt: new Date() },
    update: {},
  });
}

export async function markContentComplete(studentId: string, sessionId: string, contentId: string, extra?: { skill?: Skill | null; score?: number | null; payload?: unknown; type?: ActivityType; durationSec?: number }) {
  const p = await ensureProgress(studentId, sessionId);
  const completedContent = p.completedContent.includes(contentId) ? p.completedContent : [...p.completedContent, contentId];
  await db.sessionProgress.update({
    where: { id: p.id },
    data: {
      completedContent,
      status: p.status === "NOT_STARTED" ? "IN_PROGRESS" : p.status,
      timeSpentSec: { increment: Math.max(0, Math.min(extra?.durationSec ?? 0, 3600)) },
    },
  });
  await logActivity({
    studentId, sessionId, contentId,
    type: extra?.type ?? "CONTENT_COMPLETED",
    skill: extra?.skill ?? null,
    score: extra?.score ?? null,
    durationSec: extra?.durationSec ?? null,
    payload: extra?.payload,
  });
  return evaluateSessionCompletion(studentId, sessionId);
}

/**
 * A session is complete only when mandatory content ≥ threshold AND (if it has a
 * session assessment) the best attempt ≥ pass mark. Opening a lesson never completes it.
 */
export async function evaluateSessionCompletion(studentId: string, sessionId: string) {
  const settings = await getSettings();
  const session = await db.learningSession.findUniqueOrThrow({
    where: { id: sessionId },
    include: { contents: { select: { id: true, mandatory: true } }, assessments: { where: { type: "SESSION", published: true }, select: { id: true, passMark: true } } },
  });
  const p = await ensureProgress(studentId, sessionId);
  const mandatory = session.contents.filter((c) => c.mandatory);
  const contentPct = mandatory.length ? (mandatory.filter((c) => p.completedContent.includes(c.id)).length / mandatory.length) * 100 : 100;
  const needContent = session.minContentPercent ?? settings.minContentPercent;
  const passMark = session.passMark ?? settings.sessionPassMark;

  let best: number | null = null;
  if (session.assessments.length) {
    const agg = await db.assessmentAttempt.aggregate({
      where: { studentId, assessmentId: { in: session.assessments.map((a) => a.id) }, status: { in: ["GRADED", "PENDING_REVIEW"] } },
      _max: { percentage: true },
    });
    best = agg._max.percentage ?? null;
  }
  const assessmentOk = session.assessments.length === 0 || (best !== null && best >= passMark);
  const complete = contentPct >= needContent && assessmentOk;

  if (complete && p.status !== "COMPLETED") {
    await db.sessionProgress.update({ where: { id: p.id }, data: { status: "COMPLETED", completedAt: new Date(), bestScore: best } });
    await logActivity({ studentId, sessionId, type: "SESSION_COMPLETED", score: best });
    // close any system revision task pointing at this session
    await db.assignedPractice.updateMany({ where: { studentId, sessionId, status: "ASSIGNED", source: "SYSTEM" }, data: { status: "COMPLETED", completedAt: new Date() } });
  } else if (best !== null && best !== p.bestScore) {
    await db.sessionProgress.update({ where: { id: p.id }, data: { bestScore: best } });
  }
  return { complete, contentPct: Math.round(contentPct), needContent, best, passMark, hasAssessment: session.assessments.length > 0 };
}

/** Next session the student should do across their active enrolments. */
export async function nextRecommendedSessions(studentId: string, limit = 3) {
  const enrollments = await db.enrollment.findMany({ where: { studentId, status: "ACTIVE" }, orderBy: { enrolledAt: "asc" } });
  const out: { id: string; title: string; number: number; moduleTitle: string; courseTitle: string; status: string }[] = [];
  for (const e of enrollments) {
    const tree = await getCourseTree(studentId, e.courseId);
    for (const m of tree.modules)
      for (const s of m.sessions)
        if (!s.locked && s.status !== "COMPLETED" && out.length < limit)
          out.push({ id: s.id, title: s.title, number: s.number, moduleTitle: m.title, courseTitle: tree.course.title, status: s.status });
  }
  return out;
}
