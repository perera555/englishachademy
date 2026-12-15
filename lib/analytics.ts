import "server-only";
import { db } from "./db";
import { getSettings } from "./settings";
import { nextRecommendedSessions } from "./learning";
import type { Skill } from "./generated/prisma/client";

export const CORE_SKILLS: Skill[] = ["LISTENING", "SPEAKING", "READING", "WRITING"];
export const EXTRA_SKILLS: Skill[] = ["GRAMMAR", "VOCABULARY", "PRONUNCIATION", "SENTENCE_CONSTRUCTION", "FLUENCY", "SPELLING"];
export const skillLabel = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");

const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);

async function skillAverages(studentId: string, from: Date, to: Date) {
  const rows = await db.skillScore.findMany({ where: { studentId, recordedAt: { gte: from, lte: to } } });
  const top = new Map<string, number[]>();
  const sub = new Map<string, number[]>();
  for (const r of rows) {
    const m = r.subskill ? sub : top;
    const k = r.subskill ? `${r.skill}::${r.subskill}` : r.skill;
    m.set(k, [...(m.get(k) ?? []), r.percentage]);
  }
  return { top, sub };
}

// ───────────── Personalised improvement plan ─────────────

const PLAYBOOK: Record<string, { problem: string; steps: string[] }> = {
  LISTENING: {
    problem: "Understanding spoken English",
    steps: ["Re-do easier listening sessions at a slower pace", "Listen to extra audio with the transcript, then without", "Learn the key vocabulary before listening", "Daily dictation: write what you hear", "Retake the listening test and compare your scores"],
  },
  SPEAKING: {
    problem: "Speaking clearly and confidently",
    steps: ["Daily speaking challenge: 1 minute about your day", "Repeat model sentences (shadowing)", "Practise target phrases until they feel natural", "Role-play a real-life conversation", "Record yourself again and compare with last week"],
  },
  READING: {
    problem: "Understanding written texts",
    steps: ["Read shorter texts first, then longer ones", "Underline new words and add them to your vocabulary list", "Find the main idea of each paragraph", "Practise answering 'why' questions (inference)", "Retake the reading test and compare"],
  },
  WRITING: {
    problem: "Writing correct, organised sentences",
    steps: ["Review the grammar lessons linked below", "Sentence-building practice: 5 sentences a day", "Write one short paragraph and check capitals and full stops", "Read your teacher's feedback and rewrite once", "Retake a writing task and compare"],
  },
  GRAMMAR: { problem: "Grammar accuracy", steps: ["Revise the grammar explanation in Sinhala", "Do the grammar exercises again", "Take the daily grammar test"] },
  VOCABULARY: { problem: "Vocabulary range", steps: ["Learn 5 new words a day with examples", "Use each new word in a sentence", "Take the daily vocabulary test"] },
  PRONUNCIATION: { problem: "Pronunciation", steps: ["Listen and repeat each word slowly", "Practise difficult sounds daily", "Record and compare with the model"] },
  SPELLING: { problem: "Spelling", steps: ["Daily spelling test", "Write new words three times", "Check capitals and endings"] },
  SENTENCE_CONSTRUCTION: { problem: "Building sentences", steps: ["Use the sentence pattern: Subject + Verb + Object", "Re-order jumbled sentences", "Write 5 sentences a day"] },
  FLUENCY: { problem: "Speaking without long pauses", steps: ["Speak for 30 seconds without stopping", "Use filler phrases like 'Well…' and 'I think…'", "Daily conversation mission"] },
};

export const CONFIDENCE_ACTIVITIES = [
  { title: "Daily speaking challenge", detail: "Speak for one minute about your day. Record it. Celebrate finishing!" },
  { title: "Conversation mission", detail: "Use three new phrases with a friend, family member or shopkeeper this week." },
  { title: "Weekly mini-presentation", detail: "Prepare 5 sentences about a topic you like and present them on camera." },
  { title: "Real-life role-play", detail: "Practise ordering food, asking for directions or introducing yourself." },
  { title: "Timed writing", detail: "Write for 10 minutes without stopping, then check capitals and full stops." },
  { title: "Listening challenge", detail: "Listen to a short audio twice and write three things you understood." },
  { title: "Reading challenge", detail: "Read one short text a day and tell someone what it was about." },
];

export async function improvementPlan(studentId: string) {
  const settings = await getSettings();
  const since = new Date(Date.now() - 60 * 86400_000);
  const { top, sub } = await skillAverages(studentId, since, new Date());
  const student = await db.studentProfile.findUniqueOrThrow({ where: { id: studentId }, include: { currentLevel: true } });
  const levelOrder = student.currentLevel?.order ?? 1;

  const skills = [...CORE_SKILLS, ...EXTRA_SKILLS].map((skill) => {
    const scores = top.get(skill) ?? [];
    const recent = scores.slice(-3), earlier = scores.slice(0, -3);
    return { skill, average: avg(scores), recent: avg(recent), earlier: avg(earlier), attempts: scores.length };
  });
  const weak = skills.filter((s) => s.average !== null && s.average < settings.weakSkillThreshold).sort((a, b) => (a.average ?? 0) - (b.average ?? 0));
  const strengths = skills.filter((s) => s.average !== null && s.average >= 80);
  const weakSubskills = [...sub.entries()].map(([k, v]) => ({ key: k, avg: avg(v)! })).filter((x) => x.avg < settings.weakSkillThreshold)
    .map((x) => ({ skill: x.key.split("::")[0], subskill: x.key.split("::")[1], average: x.avg }));

  const focus = await Promise.all(weak.slice(0, 4).map(async (w) => {
    const sessions = await db.learningSession.findMany({
      where: { skills: { has: w.skill }, module: { course: { published: true, level: { order: { lte: levelOrder } } } } },
      orderBy: [{ module: { course: { level: { order: "asc" } } } }, { number: "asc" }],
      take: 3, select: { id: true, title: true, number: true, module: { select: { title: true, course: { select: { title: true } } } } },
    });
    const tests = await db.assessment.findMany({
      where: { type: "DAILY", published: true, questions: { some: { bankItem: { skill: w.skill } } } },
      take: 2, select: { id: true, title: true },
    });
    const pb = PLAYBOOK[w.skill];
    return { ...w, problem: pb?.problem ?? skillLabel(w.skill), steps: pb?.steps ?? [], sessions, tests, subskills: weakSubskills.filter((s) => s.skill === w.skill) };
  }));

  const assigned = await db.assignedPractice.findMany({ where: { studentId, status: "ASSIGNED" }, orderBy: { createdAt: "desc" }, take: 10, include: { assignedBy: { select: { fullName: true } } } });
  const completedSessions = await db.sessionProgress.count({ where: { studentId, status: "COMPLETED" } });
  const milestones = [1, 5, 10, 25, 50, 100].map((n) => ({ label: `${n} session${n > 1 ? "s" : ""} completed`, reached: completedSessions >= n }));
  return { skills, weak: focus, strengths, assigned, confidence: CONFIDENCE_ACTIVITIES, milestones, completedSessions };
}

// ───────────── Progress report data (frozen into ProgressReport.data) ─────────────

export async function buildReportData(studentId: string, from: Date, to: Date, kind: string) {
  const settings = await getSettings();
  const s = await db.studentProfile.findUniqueOrThrow({
    where: { id: studentId },
    include: { user: true, currentLevel: true, enrollments: { include: { course: { include: { modules: { include: { sessions: { select: { id: true } } } } } } } } },
  });
  const sessionIds = s.enrollments.flatMap((e) => e.course.modules.flatMap((m) => m.sessions.map((x) => x.id)));
  const [completedSessions, completedInPeriod, attempts, prevAttempts, activities, feedback, attendance] = await Promise.all([
    db.sessionProgress.count({ where: { studentId, status: "COMPLETED", sessionId: { in: sessionIds } } }),
    db.sessionProgress.count({ where: { studentId, status: "COMPLETED", completedAt: { gte: from, lte: to } } }),
    db.assessmentAttempt.findMany({ where: { studentId, completedAt: { gte: from, lte: to }, status: { not: "IN_PROGRESS" } }, orderBy: { completedAt: "asc" } }),
    db.assessmentAttempt.findMany({
      where: { studentId, completedAt: { gte: new Date(from.getTime() - (to.getTime() - from.getTime())), lt: from }, status: { not: "IN_PROGRESS" } },
      select: { percentage: true },
    }),
    db.sessionActivity.findMany({ where: { studentId, createdAt: { gte: from, lte: to } }, select: { type: true, createdAt: true, durationSec: true } }),
    db.teacherFeedback.findMany({ where: { studentId, createdAt: { gte: from, lte: to } }, orderBy: { createdAt: "desc" }, include: { author: { select: { fullName: true } } } }),
    db.attendance.findMany({ where: { studentId, meeting: { scheduledAt: { gte: from, lte: to } } }, select: { status: true } }),
  ]);
  const pcts = attempts.map((a) => a.percentage ?? 0);
  const prevAvg = avg(prevAttempts.map((a) => a.percentage ?? 0));
  const curAvg = avg(pcts);
  const half = Math.floor(pcts.length / 2);
  const improvement = prevAvg !== null && curAvg !== null ? Math.round((curAvg - prevAvg) * 10) / 10
    : pcts.length >= 2 ? Math.round(((avg(pcts.slice(half)) ?? 0) - (avg(pcts.slice(0, half)) ?? 0)) * 10) / 10 : null;

  const prevFrom = new Date(from.getTime() - (to.getTime() - from.getTime()));
  const cur = await skillAverages(studentId, from, to);
  const prev = await skillAverages(studentId, prevFrom, from);
  const skillBlock = (skill: Skill) => {
    const c = avg(cur.top.get(skill) ?? []), p = avg(prev.top.get(skill) ?? []);
    const weakAreas = [...cur.sub.entries()].filter(([k, v]) => k.startsWith(skill + "::") && (avg(v) ?? 100) < settings.weakSkillThreshold).map(([k]) => k.split("::")[1]);
    return { skill, current: c, previous: p, improvement: c !== null && p !== null ? Math.round((c - p) * 10) / 10 : null, weakAreas };
  };
  const activeDays = new Set(activities.map((a) => a.createdAt.toISOString().slice(0, 10))).size;
  const periodDays = Math.max(1, Math.round((to.getTime() - from.getTime()) / 86400_000));
  const learningSec = activities.reduce((t, a) => t + (a.durationSec ?? 0), 0) + attempts.reduce((t, a) => t + (a.timeTakenSec ?? 0), 0);
  const countType = (t: string) => activities.filter((a) => a.type === t).length;
  const plan = await improvementPlan(studentId);
  const next = await nextRecommendedSessions(studentId, 3);

  return {
    kind,
    generatedAt: new Date().toISOString(),
    period: { from: from.toISOString(), to: to.toISOString() },
    student: {
      id: s.id, gender: s.gender, hasPhoto: !!s.photoUrl,
      name: s.user.fullName, code: s.studentCode, registrationDate: s.registrationDate.toISOString(),
      level: s.currentLevel?.name ?? "Not assigned", courses: s.enrollments.map((e) => e.course.title),
    },
    academic: {
      totalLessons: sessionIds.length, completedLessons: completedSessions, pendingLessons: sessionIds.length - completedSessions,
      completedSessionsInPeriod: completedInPeriod,
      totalExercises: countType("EXERCISE_ATTEMPT") + countType("CONTENT_COMPLETED"),
      totalExams: attempts.length, averageScore: curAvg, highestScore: pcts.length ? Math.max(...pcts) : null,
      latestScore: pcts.length ? pcts[pcts.length - 1] : null,
      passRate: attempts.length ? Math.round((attempts.filter((a) => a.passed).length / attempts.length) * 100) : null,
      failedAssessments: attempts.filter((a) => a.passed === false).length, improvement,
    },
    skills: CORE_SKILLS.map(skillBlock),
    additional: {
      skills: EXTRA_SKILLS.map(skillBlock),
      learningMinutes: Math.round(learningSec / 60),
      attendance: attendance.length ? { present: attendance.filter((a) => a.status === "PRESENT" || a.status === "LATE").length, total: attendance.length } : null,
      consistency: Math.round((activeDays / periodDays) * 100), activeDays, periodDays,
      activityCounts: {
        listening: countType("LISTENING_ACTIVITY"), speaking: countType("SPEAKING_ACTIVITY"), reading: countType("READING_ACTIVITY"), writing: countType("WRITING_SUBMISSION"),
      },
    },
    examTrend: attempts.map((a) => ({ date: a.completedAt!.toISOString(), title: a.assessmentTitle, percentage: a.percentage ?? 0 })),
    examHistory: attempts.slice().reverse().map((a) => ({
      date: a.completedAt!.toISOString(), title: a.assessmentTitle, type: a.assessmentType, attemptNo: a.attemptNo,
      percentage: a.percentage, passed: a.passed, estimate: a.containsEstimate,
    })),
    teacherComments: feedback.map((f) => ({ date: f.createdAt.toISOString(), author: f.author.fullName, skill: f.skill, comment: f.comment })),
    recommendations: plan.weak.map((w) => ({ skill: w.skill, problem: w.problem, average: w.average, steps: w.steps.slice(0, 3) })),
    strengths: plan.strengths.map((x) => x.skill),
    nextSessions: next.map((n) => `${n.courseTitle} › ${n.moduleTitle} › Session ${String(n.number).padStart(2, "0")}: ${n.title}`),
    revision: plan.assigned.map((p) => p.title),
  };
}

export type ReportData = Awaited<ReturnType<typeof buildReportData>>;

export function periodFor(kind: "WEEKLY" | "MONTHLY" | "COURSE" | "EXAM" | "CUSTOM", registration: Date, now = new Date()) {
  const to = now;
  if (kind === "WEEKLY") return { from: new Date(now.getTime() - 7 * 86400_000), to };
  if (kind === "MONTHLY") return { from: new Date(now.getTime() - 30 * 86400_000), to };
  return { from: registration, to };
}
