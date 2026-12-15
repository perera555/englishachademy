"use server";

import * as z from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireStudent } from "@/lib/auth";
import { saveFile } from "@/lib/storage";
import { canEnrol, markContentComplete, logActivity, isSessionUnlocked, ensureProgress } from "@/lib/learning";
import { estimateSpeaking, estimateWriting, isObjectiveCorrect, type Rubric } from "@/lib/grading";
import { startAttempt, submitAttempt, type Responses } from "@/lib/exams";
import { buildReportData, periodFor } from "@/lib/analytics";
import { nextReportNo } from "@/lib/ids";
import type { InlineQuestion, SpeakingBody, WritingBody } from "@/lib/content-types";
import type { Skill } from "@/lib/generated/prisma/client";

const ProfileSchema = z.object({
  fullName: z.string().trim().min(2),
  contactNumber: z.string().trim().max(30).optional(),
  country: z.string().trim().max(60).optional(),
  preferredLanguage: z.enum(["si", "en", "ta"]),
  gender: z.enum(["MALE", "FEMALE", "UNSPECIFIED"]).default("UNSPECIFIED"),
});

export async function updateProfile(_: unknown, formData: FormData) {
  const { user, student } = await requireStudent();
  const parsed = ProfileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  let photoUrl: string | undefined;
  const photo = formData.get("photo");
  if (photo instanceof File && photo.size > 0) {
    try { photoUrl = await saveFile("photos", photo, ["image/"], 2_000_000); }
    catch (e) { return { error: (e as Error).message }; }
  }
  await db.user.update({ where: { id: user.id }, data: { fullName: parsed.data.fullName } });
  await db.studentProfile.update({
    where: { id: student.id },
    data: { gender: parsed.data.gender, contactNumber: parsed.data.contactNumber || null, country: parsed.data.country || null, preferredLanguage: parsed.data.preferredLanguage, ...(photoUrl ? { photoUrl } : {}) },
  });
  revalidatePath("/profile");
  return { ok: true };
}

export async function enrol(courseId: string) {
  const { student } = await requireStudent();
  const check = await canEnrol(student.id, courseId);
  if (!check.ok) return { error: check.reason };
  await db.enrollment.upsert({ where: { studentId_courseId: { studentId: student.id, courseId } }, create: { studentId: student.id, courseId }, update: { status: "ACTIVE" } });
  const course = await db.course.findUniqueOrThrow({ where: { id: courseId } });
  redirect(`/courses/${course.slug}`);
}

async function loadContent(studentId: string, contentId: string) {
  const content = await db.sessionContent.findUniqueOrThrow({ where: { id: contentId }, include: { session: { include: { module: { include: { course: { include: { level: true } } } } } } } });
  if (!(await isSessionUnlocked(studentId, content.sessionId))) throw new Error("This session is locked.");
  return content;
}

/** Reading-type blocks (explanation, examples, vocabulary, audio, homework) */
export async function completeReadBlock(contentId: string, durationSec: number) {
  const { student } = await requireStudent();
  const c = await loadContent(student.id, contentId);
  const type = c.kind === "AUDIO" ? "LISTENING_ACTIVITY" : "CONTENT_COMPLETED";
  const r = await markContentComplete(student.id, c.sessionId, c.id, { skill: c.skill, durationSec, type, payload: { title: c.title, kind: c.kind } });
  revalidatePath(`/learn/${c.sessionId}`);
  return r;
}

/** Interactive question blocks: every answer (right or wrong) is logged. */
export async function submitQuestions(contentId: string, answers: Record<string, unknown>, durationSec: number) {
  const { student } = await requireStudent();
  const c = await loadContent(student.id, contentId);
  const body = c.body as { questions: InlineQuestion[] };
  const results = body.questions.map((q) => {
    const ok = isObjectiveCorrect(q.type, q.answer, answers[q.id]) === true;
    return { id: q.id, prompt: q.prompt, response: answers[q.id] ?? null, correct: ok, answer: q.answer, explanation: q.explanation, explanationSi: q.explanationSi };
  });
  const score = Math.round((results.filter((r) => r.correct).length / Math.max(1, results.length)) * 100);
  const activityType = c.kind === "LISTENING" ? "LISTENING_ACTIVITY" : c.kind === "READING" ? "READING_ACTIVITY" : "EXERCISE_ATTEMPT";
  for (const r of results)
    await logActivity({ studentId: student.id, sessionId: c.sessionId, contentId: c.id, type: "ANSWER_SUBMITTED", skill: c.skill, isCorrect: r.correct, payload: r });
  // Exercises count as complete once attempted with ≥ 50%; otherwise the student retries (no penalty).
  const passed = score >= 50;
  if (passed) await markContentComplete(student.id, c.sessionId, c.id, { skill: c.skill, score, durationSec, type: activityType, payload: { title: c.title, score } });
  else await logActivity({ studentId: student.id, sessionId: c.sessionId, contentId: c.id, type: activityType, skill: c.skill, score, durationSec, payload: { title: c.title, score, retry: true } });
  if (c.skill && ["LISTENING", "READING", "GRAMMAR", "VOCABULARY"].includes(c.skill))
    await db.skillScore.create({ data: { studentId: student.id, skill: c.skill as Skill, subskill: "practice", percentage: score } });
  revalidatePath(`/learn/${c.sessionId}`);
  return { score, passed, results };
}

export async function submitWriting(contentId: string, text: string, durationSec: number) {
  const { student } = await requireStudent();
  const c = await loadContent(student.id, contentId);
  const body = c.body as WritingBody;
  const est = estimateWriting(text, c.session.module.course.level.rubric as Rubric, body.minWords);
  await markContentComplete(student.id, c.sessionId, c.id, { skill: "WRITING", score: est.percentage, durationSec, type: "WRITING_SUBMISSION", payload: { title: c.title, prompt: body.prompt, text, estimate: est } });
  revalidatePath(`/learn/${c.sessionId}`);
  return est;
}

export async function submitSpeaking(formData: FormData) {
  const { student } = await requireStudent();
  const contentId = String(formData.get("contentId"));
  const transcript = String(formData.get("transcript") ?? "");
  const durationSec = Number(formData.get("durationSec") ?? 0);
  const c = await loadContent(student.id, contentId);
  const body = c.body as SpeakingBody;
  let recordingPath: string | undefined;
  const audio = formData.get("audio");
  if (audio instanceof File && audio.size > 0) recordingPath = await saveFile("recordings", audio, ["audio/", "video/"], 40_000_000);
  const est = estimateSpeaking(transcript, body.targetPhrases ?? [], durationSec, c.session.module.course.level.rubric as Rubric);
  await markContentComplete(student.id, c.sessionId, c.id, { skill: "SPEAKING", score: est.percentage, durationSec, type: "SPEAKING_ACTIVITY", payload: { title: c.title, prompt: body.prompt, transcript, recordingPath, estimate: est } });
  revalidatePath(`/learn/${c.sessionId}`);
  return est;
}

export async function openSession(sessionId: string) {
  const { student } = await requireStudent();
  await ensureProgress(student.id, sessionId);
  await logActivity({ studentId: student.id, sessionId, type: "LESSON_OPENED" });
}

// ───────────── Examinations ─────────────

export async function beginExam(assessmentId: string) {
  const { student } = await requireStudent();
  let id: string;
  try { id = await startAttempt(student.id, assessmentId); }
  catch (e) { return { error: (e as Error).message }; }
  redirect(`/exams/attempt/${id}`);
}

export async function finishExam(attemptId: string, responses: Responses) {
  const { student } = await requireStudent();
  await submitAttempt(student.id, attemptId, responses);
  redirect(`/exams/result/${attemptId}`);
}

export async function uploadExamRecording(formData: FormData) {
  await requireStudent();
  const audio = formData.get("audio");
  if (!(audio instanceof File) || audio.size === 0) return { path: null };
  return { path: await saveFile("recordings", audio, ["audio/", "video/"], 40_000_000) };
}

// ───────────── Reports & homework ─────────────

export async function generateMyReport(kind: "WEEKLY" | "MONTHLY" | "COURSE") {
  const { student } = await requireStudent();
  const { from, to } = periodFor(kind, student.registrationDate);
  const data = await buildReportData(student.id, from, to, kind);
  const report = await db.$transaction(async (tx) => tx.progressReport.create({
    data: { reportNo: await nextReportNo(tx), studentId: student.id, kind, periodStart: from, periodEnd: to, data: data as never },
  }));
  redirect(`/reports/${report.id}`);
}

export async function submitHomework(homeworkId: string, _: unknown, formData: FormData) {
  const { student } = await requireStudent();
  const content = String(formData.get("content") ?? "").trim();
  if (content.length < 2) return { error: "Write your answer before submitting." };
  const hw = await db.homework.findFirst({
    where: { id: homeworkId, OR: [{ studentId: student.id }, { class: { enrollments: { some: { studentId: student.id } } } }] },
  });
  if (!hw) return { error: "Homework not found." };
  await db.homeworkSubmission.upsert({
    where: { homeworkId_studentId: { homeworkId, studentId: student.id } },
    create: { homeworkId, studentId: student.id, content },
    update: { content, submittedAt: new Date() },
  });
  await logActivity({ studentId: student.id, sessionId: hw.sessionId, type: hw.skill === "WRITING" ? "WRITING_SUBMISSION" : "CONTENT_COMPLETED", skill: hw.skill, payload: { homework: hw.title, content } });
  revalidatePath("/homework");
  return { ok: true };
}

export async function dismissPractice(id: string) {
  const { student } = await requireStudent();
  await db.assignedPractice.updateMany({ where: { id, studentId: student.id }, data: { status: "COMPLETED", completedAt: new Date() } });
  revalidatePath("/plan");
}


// ───────────── Practice Studio (karaoke conversations & read-along) ─────────────

const PracticeSchema = z.object({
  kind: z.enum(["talk", "intro", "essay", "graph", "speech", "passage", "world", "voices"]),
  refId: z.string().min(1).max(100),
  title: z.string().min(1).max(200),
  score: z.number().min(0).max(100).nullable(),
  durationSec: z.number().int().min(0).max(7200),
  lines: z.number().int().min(0).max(500),
});

/** Records one Practice Studio run in the student's learning record. */
export async function logPractice(input: z.infer<typeof PracticeSchema>) {
  const { student } = await requireStudent();
  const p = PracticeSchema.safeParse(input);
  if (!p.success) return { ok: false };
  await logActivity({
    studentId: student.id, type: "SPEAKING_ACTIVITY", skill: "SPEAKING", score: p.data.score, durationSec: p.data.durationSec,
    payload: { practice: true, kind: p.data.kind, refId: p.data.refId, title: p.data.title, lines: p.data.lines },
  });
  return { ok: true };
}