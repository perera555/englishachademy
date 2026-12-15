import "server-only";
import { db } from "./db";
import { CORE_SKILLS, EXTRA_SKILLS } from "./analytics";
import { estimatedIeltsBand, estimatedPteScore } from "./grading";

/**
 * Zero-to-Hero result sheet: every examination attempt the student has ever made,
 * grouped by level → examination, with every retake listed (attempt #1, #2, …),
 * plus best / latest / improvement and per-level skill averages.
 */
export async function buildResultSheet(studentId: string) {
  const student = await db.studentProfile.findUniqueOrThrow({ where: { id: studentId }, include: { user: true, currentLevel: true } });
  const [levels, attempts, progress, certificates, skillRows] = await Promise.all([
    db.level.findMany({ orderBy: { order: "asc" }, include: { courses: { include: { modules: { include: { sessions: { select: { id: true } } } } } } } }),
    db.assessmentAttempt.findMany({
      where: { studentId, status: { not: "IN_PROGRESS" } },
      orderBy: [{ completedAt: "asc" }],
      include: { assessment: { select: { id: true, code: true, levelId: true, course: { select: { levelId: true } } } } },
    }),
    db.sessionProgress.findMany({ where: { studentId, status: "COMPLETED" }, select: { sessionId: true } }),
    db.certificate.findMany({ where: { studentId, status: "ISSUED" } }),
    db.skillScore.findMany({ where: { studentId, subskill: null }, include: { attempt: { select: { assessment: { select: { levelId: true } } } } } }),
  ]);
  const done = new Set(progress.map((p) => p.sessionId));

  type Row = (typeof attempts)[number];
  const byExam = new Map<string, Row[]>();
  for (const a of attempts) byExam.set(a.assessmentId, [...(byExam.get(a.assessmentId) ?? []), a]);

  const examGroup = (rows: Row[]) => {
    const pcts = rows.map((r) => r.percentage ?? 0);
    const first = pcts[0], latest = pcts[pcts.length - 1];
    const type = rows[0].assessmentType;
    return {
      assessmentId: rows[0].assessmentId,
      title: rows[0].assessmentTitle,
      type,
      passMark: rows[0].passMark,
      attempts: rows.map((r) => ({
        id: r.id, attemptNo: r.attemptNo, date: r.completedAt!.toISOString(), percentage: r.percentage ?? 0, passed: !!r.passed,
        correct: r.correctCount, incorrect: r.incorrectCount, unanswered: r.unansweredCount, marks: `${Math.round(r.marksAwarded * 10) / 10}/${r.totalMarks}`,
        timeTakenSec: r.timeTakenSec, estimate: r.containsEstimate,
        band: type === "IELTS" ? estimatedIeltsBand(r.percentage ?? 0) : null,
        pte: type === "PTE" ? estimatedPteScore(r.percentage ?? 0) : null,
      })),
      best: Math.max(...pcts), latest, improvement: rows.length > 1 ? Math.round((latest - first) * 10) / 10 : null,
      passed: rows.some((r) => r.passed),
    };
  };

  const ORDER = ["SESSION", "DAILY", "MODULE", "WEEKLY", "MONTHLY", "LEVEL", "FINAL_COURSE", "IELTS", "PTE"];
  const levelOf = (r: Row) => r.assessment.levelId ?? r.assessment.course?.levelId ?? null;

  const levelBlocks = levels.map((l) => {
    const sessionIds = l.courses.flatMap((c) => c.modules.flatMap((m) => m.sessions.map((s) => s.id)));
    const exams = [...byExam.values()].filter((rows) => levelOf(rows[0]) === l.id).map(examGroup)
      .sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type) || a.title.localeCompare(b.title));
    const finals = exams.filter((e) => e.type === "LEVEL");
    const skills = [...CORE_SKILLS, ...EXTRA_SKILLS].map((sk) => {
      const xs = skillRows.filter((r) => r.skill === sk && r.attempt?.assessment.levelId === l.id).map((r) => r.percentage);
      return { skill: sk, average: xs.length ? Math.round((xs.reduce((s, x) => s + x, 0) / xs.length) * 10) / 10 : null };
    }).filter((s) => s.average !== null);
    const order = student.currentLevel?.order ?? 1;
    return {
      level: l.name, order: l.order,
      status: finals.some((f) => f.passed) || l.order < order ? "Passed" : l.order === order ? "In progress" : "Not started",
      sessionsDone: sessionIds.filter((id) => done.has(id)).length, sessionsTotal: sessionIds.length,
      totalAttempts: exams.reduce((s, e) => s + e.attempts.length, 0),
      average: exams.length ? Math.round((exams.reduce((s, e) => s + e.best, 0) / exams.length) * 10) / 10 : null,
      exams, skills,
      certificates: certificates.filter((c) => l.courses.some((co) => co.id === c.courseId)).map((c) => ({ no: c.certificateNo, course: c.courseTitle, score: c.finalScore })),
    };
  });
  const unlevelled = [...byExam.values()].filter((rows) => !levelOf(rows[0])).map(examGroup);
  const all = attempts.map((a) => a.percentage ?? 0);
  return {
    generatedAt: new Date().toISOString(),
    student: {
      id: student.id, name: student.user.fullName, code: student.studentCode, level: student.currentLevel?.name ?? "—",
      registrationDate: student.registrationDate.toISOString(), gender: student.gender, hasPhoto: !!student.photoUrl, photoUrl: student.photoUrl,
    },
    summary: {
      totalAttempts: attempts.length, distinctExams: byExam.size,
      passed: [...byExam.values()].filter((r) => r.some((x) => x.passed)).length,
      average: all.length ? Math.round((all.reduce((s, x) => s + x, 0) / all.length) * 10) / 10 : null,
      sessionsCompleted: done.size, certificates: certificates.length,
    },
    levels: levelBlocks,
    other: unlevelled,
  };
}

export type ResultSheet = Awaited<ReturnType<typeof buildResultSheet>>;
