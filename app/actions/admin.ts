"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { audit, canStaffAccessStudent, requireRole } from "@/lib/auth";
import { teacherRegrade } from "@/lib/exams";
import { saveSettings, DEFAULT_SETTINGS } from "@/lib/settings";
import { buildReportData, periodFor } from "@/lib/analytics";
import { nextReportNo } from "@/lib/ids";
import { tryIssueCertificate } from "@/lib/certificates";
import type { AssessmentType, QuestionType, RubricLevel, Skill, AttendanceStatus } from "@/lib/generated/prisma/client";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const n = (f: FormData, k: string) => { const v = s(f, k); return v === "" ? null : Number(v); };

async function staffFor(studentId: string) {
  const staff = await requireRole("ADMIN", "TEACHER");
  if (!(await canStaffAccessStudent(staff, studentId))) throw new Error("You do not have access to this student.");
  return staff;
}

// ───────────── Student support ─────────────

export async function addFeedback(studentId: string, formData: FormData) {
  const staff = await staffFor(studentId);
  const comment = s(formData, "comment");
  if (!comment) return;
  await db.teacherFeedback.create({ data: { studentId, authorId: staff.id, comment, targetType: s(formData, "targetType") || "GENERAL", targetId: s(formData, "targetId") || null, skill: (s(formData, "skill") || null) as Skill | null } });
  await audit(staff.id, "feedback.create", "StudentProfile", studentId);
  revalidatePath(`/admin/students/${studentId}`);
}

export async function assignPractice(studentId: string, formData: FormData) {
  const staff = await staffFor(studentId);
  await db.assignedPractice.create({
    data: {
      studentId, source: "TEACHER", assignedById: staff.id, title: s(formData, "title") || "Extra practice",
      reason: s(formData, "reason") || "Assigned by your teacher", sessionId: s(formData, "sessionId") || null,
      assessmentId: s(formData, "assessmentId") || null, skill: (s(formData, "skill") || null) as Skill | null,
    },
  });
  await audit(staff.id, "practice.assign", "StudentProfile", studentId, { title: s(formData, "title") });
  revalidatePath(`/admin/students/${studentId}`);
}

export async function generateStudentReport(studentId: string, formData: FormData) {
  const staff = await staffFor(studentId);
  const kind = (s(formData, "kind") || "MONTHLY") as "WEEKLY" | "MONTHLY" | "COURSE";
  const st = await db.studentProfile.findUniqueOrThrow({ where: { id: studentId } });
  const { from, to } = periodFor(kind, st.registrationDate);
  const data = await buildReportData(studentId, from, to, kind);
  const r = await db.$transaction(async (tx) => tx.progressReport.create({ data: { reportNo: await nextReportNo(tx), studentId, kind, periodStart: from, periodEnd: to, data: data as never, generatedById: staff.id } }));
  await audit(staff.id, "report.generate", "ProgressReport", r.id);
  redirect(`/admin/reports/${r.id}`);
}

export async function regradeAnswer(answerId: string, formData: FormData) {
  const ans = await db.assessmentAnswer.findUniqueOrThrow({ where: { id: answerId }, include: { attempt: true } });
  const staff = await staffFor(ans.attempt.studentId);
  const attemptId = await teacherRegrade(answerId, Number(s(formData, "marks")), s(formData, "feedback"));
  await audit(staff.id, "answer.regrade", "AssessmentAnswer", answerId, { marks: s(formData, "marks") });
  revalidatePath(`/admin/attempts/${attemptId}`);
}

export async function updateStudentAccount(studentId: string, formData: FormData) {
  const staff = await requireRole("ADMIN");
  await db.studentProfile.update({
    where: { id: studentId },
    data: {
      accountStatus: s(formData, "accountStatus") as never,
      currentLevelId: s(formData, "currentLevelId") || null, programme: s(formData, "programme") || null,
    },
  });
  await audit(staff.id, "student.update", "StudentProfile", studentId, Object.fromEntries(formData));
  revalidatePath(`/admin/students/${studentId}`);
}

export async function reviewHomework(submissionId: string, formData: FormData) {
  const sub = await db.homeworkSubmission.findUniqueOrThrow({ where: { id: submissionId } });
  const staff = await staffFor(sub.studentId);
  await db.homeworkSubmission.update({ where: { id: submissionId }, data: { score: n(formData, "score"), feedback: s(formData, "feedback") || null, reviewedAt: new Date() } });
  await audit(staff.id, "homework.review", "HomeworkSubmission", submissionId);
  revalidatePath("/admin/classes");
}

export async function issueCertificateManually(studentId: string, courseId: string) {
  const staff = await requireRole("ADMIN");
  const c = await tryIssueCertificate(studentId, courseId);
  await audit(staff.id, c ? "certificate.issue" : "certificate.issue.denied", "StudentProfile", studentId, { courseId });
  revalidatePath(`/admin/students/${studentId}`);
}

export async function revokeCertificate(certificateId: string, formData: FormData) {
  const staff = await requireRole("ADMIN");
  await db.certificate.update({ where: { id: certificateId }, data: { status: "REVOKED", revokedReason: s(formData, "reason") || "Revoked by administrator" } });
  await audit(staff.id, "certificate.revoke", "Certificate", certificateId);
  revalidatePath("/admin");
}

// ───────────── Question bank & examination builder ─────────────

function parseOptions(raw: string) { return raw.split("\n").map((x) => x.trim()).filter(Boolean); }

export async function createQuestion(formData: FormData) {
  const staff = await requireRole("ADMIN", "TEACHER");
  const type = s(formData, "type") as QuestionType;
  const options = ["MCQ", "ORDERING"].includes(type) ? parseOptions(s(formData, "options")) : null;
  let answer: unknown = null;
  if (type === "ORDERING") answer = parseOptions(s(formData, "answer")).length > 1 ? parseOptions(s(formData, "answer")) : s(formData, "answer").split(/\s+/);
  else if (type === "SPEAKING") answer = s(formData, "answer").split(",").map((x) => x.trim()).filter(Boolean);
  else if (type === "WRITING") answer = { minWords: Number(s(formData, "answer")) || 40 };
  else answer = s(formData, "answer").split("|").map((x) => x.trim()).filter(Boolean);
  const q = await db.questionBankItem.create({
    data: {
      skill: s(formData, "skill") as Skill, subskill: s(formData, "subskill") || null, type, levelCode: s(formData, "levelCode") || null,
      prompt: s(formData, "prompt"), passage: s(formData, "passage") || null, audioText: s(formData, "audioText") || null, audioUrl: s(formData, "audioUrl") || null,
      options: options as never, answer: answer as never, explanation: s(formData, "explanation") || null, explanationSi: s(formData, "explanationSi") || null,
      marks: n(formData, "marks") ?? 1, tags: s(formData, "tags").split(",").map((x) => x.trim()).filter(Boolean),
    },
  });
  await audit(staff.id, "question.create", "QuestionBankItem", q.id);
  const addTo = s(formData, "addToAssessment");
  if (addTo) await addQuestionToAssessment(addTo, q.id);
  revalidatePath("/admin/questions");
}

export async function archiveQuestion(id: string) {
  const staff = await requireRole("ADMIN", "TEACHER");
  await db.questionBankItem.update({ where: { id }, data: { archived: true } });
  await audit(staff.id, "question.archive", "QuestionBankItem", id);
  revalidatePath("/admin/questions");
}

export async function createAssessment(formData: FormData) {
  const staff = await requireRole("ADMIN", "TEACHER");
  const a = await db.assessment.create({
    data: {
      code: s(formData, "code") || `CUSTOM-${Date.now()}`, title: s(formData, "title"), description: s(formData, "description") || null,
      type: s(formData, "type") as AssessmentType, category: s(formData, "category") || "mixed", rubric: (s(formData, "rubric") || "BEGINNER") as RubricLevel,
      levelId: s(formData, "levelId") || null, courseId: s(formData, "courseId") || null, moduleId: s(formData, "moduleId") || null, sessionId: s(formData, "sessionId") || null,
      timeLimitMin: n(formData, "timeLimitMin"), passMark: n(formData, "passMark") ?? 70, maxAttempts: n(formData, "maxAttempts"),
      cooldownHours: n(formData, "cooldownHours") ?? 0, published: formData.get("published") === "on", isFinalForCourse: formData.get("isFinalForCourse") === "on",
    },
  });
  await audit(staff.id, "assessment.create", "Assessment", a.id);
  redirect(`/admin/assessments/${a.id}`);
}

export async function updateAssessment(id: string, formData: FormData) {
  const staff = await requireRole("ADMIN", "TEACHER");
  await db.assessment.update({
    where: { id },
    data: {
      title: s(formData, "title"), description: s(formData, "description") || null, timeLimitMin: n(formData, "timeLimitMin"),
      passMark: n(formData, "passMark") ?? 70, maxAttempts: n(formData, "maxAttempts"), cooldownHours: n(formData, "cooldownHours") ?? 0,
      published: formData.get("published") === "on", isFinalForCourse: formData.get("isFinalForCourse") === "on",
      rubric: (s(formData, "rubric") || "BEGINNER") as RubricLevel, version: { increment: 1 },
    },
  });
  await audit(staff.id, "assessment.update", "Assessment", id, Object.fromEntries(formData));
  revalidatePath(`/admin/assessments/${id}`);
}

export async function addQuestionToAssessment(assessmentId: string, bankItemId: string) {
  await requireRole("ADMIN", "TEACHER");
  const max = await db.assessmentQuestion.aggregate({ where: { assessmentId }, _max: { order: true } });
  await db.assessmentQuestion.upsert({
    where: { assessmentId_bankItemId: { assessmentId, bankItemId } },
    create: { assessmentId, bankItemId, order: (max._max.order ?? 0) + 1 },
    update: {},
  });
  await db.assessment.update({ where: { id: assessmentId }, data: { version: { increment: 1 } } });
  revalidatePath(`/admin/assessments/${assessmentId}`);
}

export async function removeQuestionFromAssessment(assessmentId: string, questionId: string) {
  await requireRole("ADMIN", "TEACHER");
  await db.assessmentQuestion.delete({ where: { id: questionId } });
  await db.assessment.update({ where: { id: assessmentId }, data: { version: { increment: 1 } } });
  revalidatePath(`/admin/assessments/${assessmentId}`);
}

// ───────────── Settings ─────────────

export async function updateSettings(formData: FormData) {
  const staff = await requireRole("ADMIN");
  const patch: Record<string, unknown> = {};
  for (const [k, def] of Object.entries(DEFAULT_SETTINGS)) {
    if (typeof def === "boolean") patch[k] = formData.get(k) === "on";
    else if (k === "defaultMaxAttempts") patch[k] = n(formData, k);
    else patch[k] = Number(s(formData, k)) || def;
  }
  await saveSettings(patch);
  await audit(staff.id, "settings.update", "Setting", undefined, patch);
  revalidatePath("/admin/settings");
}

export async function updateSessionRules(sessionId: string, formData: FormData) {
  const staff = await requireRole("ADMIN");
  await db.learningSession.update({ where: { id: sessionId }, data: { passMark: n(formData, "passMark"), minContentPercent: n(formData, "minContentPercent"), unlockRule: s(formData, "unlockRule") as never } });
  await audit(staff.id, "session.rules", "LearningSession", sessionId, Object.fromEntries(formData));
  revalidatePath("/admin/settings");
}

// ───────────── Staff accounts ─────────────

export async function createStaff(formData: FormData) {
  const staff = await requireRole("ADMIN");
  const email = s(formData, "email").toLowerCase();
  if (!email || s(formData, "password").length < 8) return;
  await db.user.create({ data: { email, fullName: s(formData, "fullName"), role: s(formData, "role") === "ADMIN" ? "ADMIN" : "TEACHER", passwordHash: await bcrypt.hash(s(formData, "password"), 10) } });
  await audit(staff.id, "staff.create", "User", undefined, { email });
  revalidatePath("/admin/settings");
}

// ───────────── Classes & attendance ─────────────

export async function createClass(formData: FormData) {
  const staff = await requireRole("ADMIN", "TEACHER");
  const c = await db.class.create({
    data: { name: s(formData, "name"), courseId: s(formData, "courseId") || null, teacherId: staff.role === "ADMIN" ? (s(formData, "teacherId") || staff.id) : staff.id,
      startsOn: s(formData, "startsOn") ? new Date(s(formData, "startsOn")) : null },
  });
  await audit(staff.id, "class.create", "Class", c.id);
  redirect(`/admin/classes/${c.id}`);
}

async function staffForClass(classId: string) {
  const staff = await requireRole("ADMIN", "TEACHER");
  const c = await db.class.findUniqueOrThrow({ where: { id: classId } });
  if (staff.role !== "ADMIN" && c.teacherId !== staff.id) throw new Error("Not your class");
  return staff;
}

export async function enrolInClass(classId: string, formData: FormData) {
  const staff = await staffForClass(classId);
  const code = s(formData, "studentCode").toUpperCase();
  const st = await db.studentProfile.findUnique({ where: { studentCode: code } });
  if (st) await db.classEnrollment.upsert({ where: { classId_studentId: { classId, studentId: st.id } }, create: { classId, studentId: st.id }, update: {} });
  await audit(staff.id, "class.enrol", "Class", classId, { code, found: !!st });
  revalidatePath(`/admin/classes/${classId}`);
}

export async function scheduleMeeting(classId: string, formData: FormData) {
  const staff = await staffForClass(classId);
  await db.classMeeting.create({ data: { classId, title: s(formData, "title") || "Class session", scheduledAt: new Date(s(formData, "scheduledAt")), durationMin: n(formData, "durationMin") ?? 60, sessionId: s(formData, "sessionId") || null } });
  await audit(staff.id, "class.meeting", "Class", classId);
  revalidatePath(`/admin/classes/${classId}`);
}

export async function recordAttendance(meetingId: string, formData: FormData) {
  const m = await db.classMeeting.findUniqueOrThrow({ where: { id: meetingId }, include: { class: { include: { enrollments: true } } } });
  const staff = await staffForClass(m.classId);
  for (const e of m.class.enrollments) {
    const status = s(formData, `status_${e.studentId}`) as AttendanceStatus;
    if (!status) continue;
    const participation = n(formData, `part_${e.studentId}`);
    await db.attendance.upsert({
      where: { meetingId_studentId: { meetingId, studentId: e.studentId } },
      create: { meetingId, studentId: e.studentId, status, participation },
      update: { status, participation, recordedAt: new Date() },
    });
  }
  await audit(staff.id, "attendance.record", "ClassMeeting", meetingId);
  revalidatePath(`/admin/classes/${m.classId}`);
}

export async function createHomework(formData: FormData) {
  const staff = await requireRole("ADMIN", "TEACHER");
  const classId = s(formData, "classId") || null, studentId = s(formData, "studentId") || null;
  if (classId) await staffForClass(classId);
  if (studentId) await staffFor(studentId);
  await db.homework.create({
    data: { title: s(formData, "title"), instructions: s(formData, "instructions"), classId, studentId, authorId: staff.id,
      skill: (s(formData, "skill") || null) as Skill | null, dueAt: s(formData, "dueAt") ? new Date(s(formData, "dueAt")) : null },
  });
  await audit(staff.id, "homework.create", classId ? "Class" : "StudentProfile", classId ?? studentId ?? undefined);
  revalidatePath(classId ? `/admin/classes/${classId}` : `/admin/students/${studentId}`);
}
