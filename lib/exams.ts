import "server-only";
import { db } from "./db";
import { getSettings } from "./settings";
import { estimateSpeaking, estimateWriting, isObjectiveCorrect, type Rubric } from "./grading";
import { evaluateSessionCompletion, logActivity } from "./learning";
import { tryIssueCertificate } from "./certificates";
import type { Skill } from "./generated/prisma/client";

export const TYPE_LABELS: Record<string, string> = {
  DAILY: "Daily", SESSION: "Session", MODULE: "Module", WEEKLY: "Weekly", MONTHLY: "Monthly",
  LEVEL: "Level final", FINAL_COURSE: "Final course", IELTS: "IELTS", PTE: "PTE",
};

export async function attemptEligibility(studentId: string, assessmentId: string) {
  const settings = await getSettings();
  const a = await db.assessment.findUniqueOrThrow({ where: { id: assessmentId } });
  if (!a.published) return { ok: false as const, reason: "This examination is not open." };
  const attempts = await db.assessmentAttempt.findMany({ where: { studentId, assessmentId }, orderBy: { attemptNo: "desc" } });
  const inProgress = attempts.find((x) => x.status === "IN_PROGRESS");
  if (inProgress) return { ok: true as const, resume: inProgress.id, attempts: attempts.length };
  const max = a.maxAttempts ?? settings.defaultMaxAttempts;
  if (max !== null && attempts.length >= max)
    return { ok: false as const, reason: `You have used all ${max} attempts. Ask your teacher to review your work – revision sessions are still open to you.` };
  const last = attempts[0];
  if (last?.completedAt && a.cooldownHours > 0) {
    const next = new Date(last.completedAt.getTime() + a.cooldownHours * 3600_000);
    if (next > new Date()) return { ok: false as const, reason: `Revise first, then retake from ${next.toLocaleString("en-GB")}.` };
  }
  return { ok: true as const, attempts: attempts.length };
}

export async function startAttempt(studentId: string, assessmentId: string) {
  const elig = await attemptEligibility(studentId, assessmentId);
  if (!elig.ok) throw new Error(elig.reason);
  if ("resume" in elig && elig.resume) return elig.resume;
  const a = await db.assessment.findUniqueOrThrow({ where: { id: assessmentId }, include: { level: true, _count: { select: { questions: true } } } });
  const attempt = await db.assessmentAttempt.create({
    data: {
      assessmentId, studentId, attemptNo: elig.attempts + 1,
      assessmentTitle: a.title, assessmentType: a.type, levelName: a.level?.name ?? null,
      assessmentVersion: a.version, passMark: a.passMark, timeLimitMin: a.timeLimitMin,
      totalQuestions: a._count.questions,
    },
  });
  await logActivity({ studentId, type: "ASSESSMENT_STARTED", payload: { attemptId: attempt.id, title: a.title } });
  return attempt.id;
}

/** Questions for the exam screen – never includes answers. */
export async function getAttemptForTaking(studentId: string, attemptId: string) {
  const attempt = await db.assessmentAttempt.findFirst({ where: { id: attemptId, studentId } });
  if (!attempt) return null;
  const qs = await db.assessmentQuestion.findMany({
    where: { assessmentId: attempt.assessmentId },
    orderBy: { order: "asc" },
    include: { bankItem: true },
  });
  return {
    attempt,
    questions: qs.map((q) => ({
      id: q.id,
      section: q.section,
      skill: q.bankItem.skill,
      type: q.bankItem.type,
      prompt: q.bankItem.prompt,
      passage: q.bankItem.skill === "LISTENING" ? null : q.bankItem.passage,
      audioText: q.bankItem.audioText,
      audioUrl: q.bankItem.audioUrl,
      chart: (q.bankItem.chart as import("./content-types").ChartSpec | null) ?? null,
      options: (q.bankItem.options as string[] | null) ?? null,
      marks: q.marks ?? q.bankItem.marks,
      targets: q.bankItem.type === "SPEAKING" ? ((q.bankItem.answer as string[] | null) ?? []) : undefined,
    })),
  };
}

export type SpeakingResponse = { transcript: string; durationSec: number; recordingPath?: string };
export type Responses = Record<string, unknown>;

const MOTIVATION = {
  pass: "Excellent work! You passed. Keep this momentum going – review any mistakes below to make them strengths.",
  near: "So close! You are nearly there. Look at the explanations, do the recommended practice, and try again.",
  fail: "Every expert started as a beginner. We have added extra practice to your plan – revise those areas and retake when ready.",
};

export async function submitAttempt(studentId: string, attemptId: string, responses: Responses) {
  const attempt = await db.assessmentAttempt.findFirst({
    where: { id: attemptId, studentId },
    include: { assessment: { include: { level: true } } },
  });
  if (!attempt) throw new Error("Attempt not found");
  if (attempt.status !== "IN_PROGRESS") return attempt.id; // idempotent double-submit
  const rubric = attempt.assessment.rubric as Rubric;
  const qs = await db.assessmentQuestion.findMany({ where: { assessmentId: attempt.assessmentId }, orderBy: { order: "asc" }, include: { bankItem: true } });

  let correct = 0, incorrect = 0, unanswered = 0, total = 0, awarded = 0, estimate = false;
  const skillAgg = new Map<string, { got: number; max: number; est: boolean }>();
  const addSkill = (skill: Skill, got: number, max: number, est = false, sub?: string) => {
    const k = sub ? `${skill}::${sub}` : skill;
    const cur = skillAgg.get(k) ?? { got: 0, max: 0, est: false };
    skillAgg.set(k, { got: cur.got + got, max: cur.max + max, est: cur.est || est });
  };
  const answers = qs.map((q, i) => {
    const b = q.bankItem;
    const max = q.marks ?? b.marks;
    total += max;
    const response = responses[q.id];
    let isCorrect: boolean | null = null, marks = 0, feedback: string | null = null, analysis: unknown = null;
    let evaluatedBy: "AUTO" | "AI_ESTIMATE" = "AUTO";
    if (b.type === "WRITING") {
      const text = String(response ?? "");
      if (!text.trim()) unanswered++;
      else {
        const est = estimateWriting(text, rubric, b.answer && typeof b.answer === "object" && "minWords" in (b.answer as object) ? Number((b.answer as { minWords: number }).minWords) : 30);
        marks = Math.round((est.percentage / 100) * max * 10) / 10;
        isCorrect = est.percentage >= 50;
        isCorrect ? correct++ : incorrect++;
        feedback = `Estimated ${est.percentage}% (not an official examiner score). ` + est.feedback.join(" ");
        analysis = { errors: est.errors ?? [], criteria: est.criteria, wordCount: est.wordCount };
        evaluatedBy = "AI_ESTIMATE"; estimate = true;
        const map: Record<string, Skill> = { Grammar: "GRAMMAR", Vocabulary: "VOCABULARY", "Spelling & capitals": "SPELLING", "Sentence construction": "SENTENCE_CONSTRUCTION" };
        for (const [crit, v] of Object.entries(est.criteria)) if (map[crit]) addSkill(map[crit], v, 100, true);
      }
    } else if (b.type === "SPEAKING") {
      const r = (response ?? null) as SpeakingResponse | null;
      if (!r || (!r.transcript && !r.recordingPath)) unanswered++;
      else {
        const est = estimateSpeaking(r.transcript ?? "", (b.answer as string[] | null) ?? [], r.durationSec ?? 0, rubric);
        marks = Math.round((est.percentage / 100) * max * 10) / 10;
        isCorrect = est.percentage >= 50;
        isCorrect ? correct++ : incorrect++;
        feedback = `Estimated ${est.percentage}% (not an official examiner score). ` + est.feedback.join(" ");
        analysis = { criteria: est.criteria };
        evaluatedBy = "AI_ESTIMATE"; estimate = true;
        addSkill("PRONUNCIATION", est.criteria.Pronunciation, 100, true);
        addSkill("FLUENCY", est.criteria.Fluency, 100, true);
      }
    } else {
      isCorrect = isObjectiveCorrect(b.type, b.answer, response);
      if (isCorrect === null) unanswered++;
      else if (isCorrect) { correct++; marks = max; }
      else incorrect++;
      feedback = b.explanation;
    }
    awarded += marks;
    addSkill(b.skill, marks, max, evaluatedBy === "AI_ESTIMATE");
    if (b.subskill) addSkill(b.skill, marks, max, evaluatedBy === "AI_ESTIMATE", b.subskill);
    return {
      attemptId, bankItemId: b.id, order: i + 1, skill: b.skill,
      questionSnapshot: { prompt: b.prompt, type: b.type, options: b.options, answer: b.answer, passage: b.passage, audioText: b.audioText, chart: b.chart, explanation: b.explanation, explanationSi: b.explanationSi, subskill: b.subskill, section: q.section } as never,
      response: (response ?? undefined) as never,
      isCorrect, marksAwarded: marks, maxMarks: max, evaluatedBy, feedback, analysis: (analysis ?? undefined) as never,
    };
  });

  const percentage = total ? Math.round((awarded / total) * 1000) / 10 : 0;
  const passed = percentage >= attempt.passMark;
  const now = new Date();
  const timeTakenSec = Math.round((now.getTime() - attempt.startedAt.getTime()) / 1000);
  const overtime = attempt.timeLimitMin ? timeTakenSec > attempt.timeLimitMin * 60 + 60 : false;
  const fb = (passed ? MOTIVATION.pass : percentage >= attempt.passMark - 10 ? MOTIVATION.near : MOTIVATION.fail) +
    (overtime ? " (Submitted after the time limit.)" : "") +
    (estimate ? " Speaking/writing marks are AI estimates, not official examiner scores; a teacher may review them." : "");

  await db.$transaction(async (tx) => {
    await tx.assessmentAnswer.createMany({ data: answers });
    await tx.assessmentAttempt.update({
      where: { id: attemptId },
      data: {
        status: estimate ? "PENDING_REVIEW" : "GRADED",
        completedAt: now, timeTakenSec, totalQuestions: qs.length,
        correctCount: correct, incorrectCount: incorrect, unansweredCount: unanswered,
        totalMarks: total, marksAwarded: awarded, percentage, passed, containsEstimate: estimate, feedback: fb,
      },
    });
    const rows = [...skillAgg.entries()].filter(([, v]) => v.max > 0).map(([k, v]) => {
      const [skill, subskill] = k.split("::");
      return { studentId, attemptId, skill: skill as Skill, subskill: subskill ?? null, percentage: Math.round((v.got / v.max) * 1000) / 10, isEstimate: v.est };
    });
    if (rows.length) await tx.skillScore.createMany({ data: rows });
  });

  await logActivity({ studentId, type: "ASSESSMENT_SUBMITTED", score: percentage, isCorrect: passed, payload: { attemptId, title: attempt.assessmentTitle, type: attempt.assessmentType } });
  await afterGrading(studentId, attemptId);
  return attemptId;
}

/** Side effects of a graded attempt: session completion, level-up, certificate, adaptive practice. */
export async function afterGrading(studentId: string, attemptId: string) {
  const attempt = await db.assessmentAttempt.findUniqueOrThrow({ where: { id: attemptId }, include: { assessment: { include: { level: true } }, skillScores: true } });
  const a = attempt.assessment;
  if (a.sessionId) await evaluateSessionCompletion(studentId, a.sessionId);

  if (attempt.passed) {
    await db.assignedPractice.updateMany({ where: { studentId, assessmentId: a.id, status: "ASSIGNED" }, data: { status: "COMPLETED", completedAt: new Date() } });
    if (a.type === "LEVEL" && a.level) {
      const settings = await getSettings();
      if ((attempt.percentage ?? 0) >= settings.levelPassMark) {
        const next = await db.level.findFirst({ where: { order: a.level.order + 1 } });
        const student = await db.studentProfile.findUniqueOrThrow({ where: { id: studentId }, include: { currentLevel: true } });
        if (next && (student.currentLevel?.order ?? 0) < next.order)
          await db.studentProfile.update({ where: { id: studentId }, data: { currentLevelId: next.id } });
      }
    }
    if (a.isFinalForCourse && a.courseId) await tryIssueCertificate(studentId, a.courseId);
    return;
  }
  // Failed: build targeted practice (never blocks the student permanently)
  const settings = await getSettings();
  const weak = attempt.skillScores.filter((s) => !s.subskill && s.percentage < Math.max(settings.weakSkillThreshold, attempt.passMark));
  const tasks: { title: string; reason: string; skill?: Skill; sessionId?: string; assessmentId?: string }[] = [];
  if (a.sessionId) tasks.push({ title: "Revise this session", reason: `You scored ${attempt.percentage}% on "${a.title}". Review the lesson, then retake.`, sessionId: a.sessionId });
  for (const w of weak.slice(0, 3)) {
    const daily = await db.assessment.findFirst({ where: { type: "DAILY", published: true, questions: { some: { bankItem: { skill: w.skill } } } }, select: { id: true, title: true } });
    tasks.push({
      title: `Extra ${w.skill.toLowerCase().replace("_", " ")} practice`,
      reason: `${w.skill.toLowerCase()} was ${w.percentage}% in "${a.title}". Short daily practice will lift it quickly.`,
      skill: w.skill, assessmentId: daily?.id,
    });
  }
  tasks.push({ title: `Retake: ${a.title}`, reason: "After revising, try the examination again – every attempt is recorded so you can see your progress.", assessmentId: a.id });
  for (const t of tasks) {
    const dup = await db.assignedPractice.findFirst({ where: { studentId, status: "ASSIGNED", title: t.title } });
    if (!dup) await db.assignedPractice.create({ data: { studentId, source: "SYSTEM", ...t } });
  }
}

/** Teacher review of an AI-estimated answer: replaces the estimate and recalculates the attempt. */
export async function teacherRegrade(answerId: string, marks: number, feedback: string) {
  const ans = await db.assessmentAnswer.findUniqueOrThrow({ where: { id: answerId } });
  const m = Math.max(0, Math.min(ans.maxMarks, marks));
  await db.assessmentAnswer.update({ where: { id: answerId }, data: { marksAwarded: m, isCorrect: m / ans.maxMarks >= 0.5, evaluatedBy: "TEACHER", feedback } });
  const all = await db.assessmentAnswer.findMany({ where: { attemptId: ans.attemptId } });
  const attempt = await db.assessmentAttempt.findUniqueOrThrow({ where: { id: ans.attemptId } });
  const awarded = all.reduce((s, x) => s + x.marksAwarded, 0);
  const total = all.reduce((s, x) => s + x.maxMarks, 0);
  const percentage = total ? Math.round((awarded / total) * 1000) / 10 : 0;
  const stillEstimated = all.some((x) => x.evaluatedBy === "AI_ESTIMATE");
  await db.assessmentAttempt.update({
    where: { id: attempt.id },
    data: { marksAwarded: awarded, percentage, passed: percentage >= attempt.passMark, status: stillEstimated ? "PENDING_REVIEW" : "GRADED", containsEstimate: stillEstimated },
  });
  // refresh the skill score of that skill for this attempt
  const sameSkill = all.filter((x) => x.skill === ans.skill);
  const sk = sameSkill.reduce((s, x) => s + x.marksAwarded, 0) / Math.max(1, sameSkill.reduce((s, x) => s + x.maxMarks, 0));
  await db.skillScore.updateMany({ where: { attemptId: attempt.id, skill: ans.skill, subskill: null }, data: { percentage: Math.round(sk * 1000) / 10, isEstimate: stillEstimated } });
  await afterGrading(attempt.studentId, attempt.id);
  return attempt.id;
}
