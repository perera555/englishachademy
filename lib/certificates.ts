import "server-only";
import { db } from "./db";
import { nextCertificateNo, verificationCode } from "./ids";
import { logActivity } from "./learning";

export function verifyUrl(code: string) {
  return `${process.env.APP_URL ?? "http://localhost:3000"}/verify/${code}`;
}

/**
 * Issue a certificate only when the course's rules are met:
 *  - all sessions completed (if certRequireAllSessions), and
 *  - a passed final-course assessment with score ≥ certMinFinalScore.
 * Opening lessons alone can never trigger this.
 */
export async function certificateEligibility(studentId: string, courseId: string) {
  const course = await db.course.findUniqueOrThrow({ where: { id: courseId }, include: { level: true, modules: { include: { sessions: { select: { id: true } } } } } });
  const sessionIds = course.modules.flatMap((m) => m.sessions.map((s) => s.id));
  const completed = await db.sessionProgress.count({ where: { studentId, sessionId: { in: sessionIds }, status: "COMPLETED" } });
  const best = await db.assessmentAttempt.findFirst({
    where: { studentId, assessment: { courseId, isFinalForCourse: true }, passed: true },
    orderBy: { percentage: "desc" },
  });
  const sessionsOk = !course.certRequireAllSessions || completed >= sessionIds.length;
  const examOk = !!best && (best.percentage ?? 0) >= course.certMinFinalScore;
  return { course, sessionsOk, examOk, completed, totalSessions: sessionIds.length, best, eligible: sessionsOk && examOk };
}

export async function tryIssueCertificate(studentId: string, courseId: string) {
  const existing = await db.certificate.findUnique({ where: { studentId_courseId: { studentId, courseId } } });
  if (existing) return existing;
  const e = await certificateEligibility(studentId, courseId);
  if (!e.eligible || !e.best) return null;
  const student = await db.studentProfile.findUniqueOrThrow({ where: { id: studentId }, include: { user: true } });
  const cert = await db.$transaction(async (tx) => {
    const certificateNo = await nextCertificateNo(tx);
    const c = await tx.certificate.create({
      data: {
        certificateNo, verificationCode: verificationCode(), studentId, courseId,
        finalAttemptId: e.best!.id, studentName: student.user.fullName, studentCode: student.studentCode,
        courseTitle: e.course.title, levelName: e.course.level.name, finalScore: e.best!.percentage ?? 0,
        completionDate: new Date(),
      },
    });
    await tx.enrollment.updateMany({ where: { studentId, courseId }, data: { status: "COMPLETED", completedAt: new Date() } });
    return c;
  });
  await logActivity({ studentId, type: "CERTIFICATE_ISSUED", payload: { certificateNo: cert.certificateNo, course: cert.courseTitle } });
  return cert;
}
