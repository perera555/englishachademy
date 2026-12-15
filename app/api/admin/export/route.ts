import { db } from "@/lib/db";
import { readSession } from "@/lib/session";
import { audit } from "@/lib/auth";

const esc = (v: unknown) => { const s = String(v ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

/** CSV export of student performance (admins: all students; teachers: their class students). */
export async function GET() {
  const s = await readSession();
  if (!s) return new Response("Unauthorized", { status: 401 });
  const user = await db.user.findUnique({ where: { id: s.userId } });
  if (!user || (user.role !== "ADMIN" && user.role !== "TEACHER")) return new Response("Forbidden", { status: 403 });
  const scoped = user.role === "TEACHER" && (await db.class.count({ where: { teacherId: user.id } })) > 0;
  const students = await db.studentProfile.findMany({
    where: { deletedAt: null, ...(scoped ? { classEnrollments: { some: { class: { teacherId: user.id } } } } : {}) },
    include: { user: true, currentLevel: true, _count: { select: { certificates: true } } },
  });
  const rows = [["student_id", "name", "email", "level", "registered", "last_active", "sessions_completed", "exam_attempts", "average_score", "pass_rate", "listening", "speaking", "reading", "writing", "certificates"]];
  for (const st of students) {
    const [done, attempts, skills] = await Promise.all([
      db.sessionProgress.count({ where: { studentId: st.id, status: "COMPLETED" } }),
      db.assessmentAttempt.findMany({ where: { studentId: st.id, status: { not: "IN_PROGRESS" } }, select: { percentage: true, passed: true } }),
      db.skillScore.groupBy({ by: ["skill"], where: { studentId: st.id, subskill: null }, _avg: { percentage: true } }),
    ]);
    const sk = (k: string) => skills.find((x) => x.skill === k)?._avg.percentage?.toFixed(1) ?? "";
    const avg = attempts.length ? (attempts.reduce((a, b) => a + (b.percentage ?? 0), 0) / attempts.length).toFixed(1) : "";
    const pr = attempts.length ? ((attempts.filter((a) => a.passed).length / attempts.length) * 100).toFixed(0) : "";
    rows.push([st.studentCode, st.user.fullName, st.user.email, st.currentLevel?.name ?? "", st.registrationDate.toISOString().slice(0, 10), st.lastActiveAt?.toISOString().slice(0, 10) ?? "",
      String(done), String(attempts.length), avg, pr, sk("LISTENING"), sk("SPEAKING"), sk("READING"), sk("WRITING"), String(st._count.certificates)]);
  }
  await audit(user.id, "export.students", "StudentProfile", undefined, { count: students.length });
  return new Response(rows.map((r) => r.map(esc).join(",")).join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="ema-student-performance-${new Date().toISOString().slice(0, 10)}.csv"` },
  });
}
