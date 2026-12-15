import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { Empty, fmtDate, fmtPct } from "@/components/ui";

export const instant = false;
export const metadata = { title: "Reviews" };

export default async function Reviews() {
  const staff = await requireRole("ADMIN", "TEACHER");
  const scope = staff.role === "TEACHER" && (await db.class.count({ where: { teacherId: staff.id } })) > 0
    ? { student: { classEnrollments: { some: { class: { teacherId: staff.id } } } } } : {};
  const [attempts, homework] = await Promise.all([
    db.assessmentAttempt.findMany({ where: { status: "PENDING_REVIEW", ...scope }, orderBy: { completedAt: "asc" }, include: { student: { include: { user: true } } }, take: 50 }),
    db.homeworkSubmission.findMany({ where: { reviewedAt: null, ...scope }, orderBy: { submittedAt: "asc" }, include: { student: { include: { user: true } }, homework: true }, take: 50 }),
  ]);
  return (
    <div className="space-y-5">
      <h1 className="h1">Reviews</h1>
      <section className="card">
        <h2 className="h2 mb-2">Speaking & writing awaiting teacher review</h2>
        {attempts.length === 0 ? <Empty>Nothing to review.</Empty> : (
          <table className="table"><tbody>{attempts.map((a) => (
            <tr key={a.id}><td>{fmtDate(a.completedAt)}</td><td>{a.student.user.fullName} <span className="font-mono text-xs">{a.student.studentCode}</span></td><td>{a.assessmentTitle}</td><td>{fmtPct(a.percentage)} (est.)</td>
              <td><Link className="text-brand" href={`/admin/attempts/${a.id}`}>Review</Link></td></tr>))}</tbody></table>
        )}
      </section>
      <section className="card">
        <h2 className="h2 mb-2">Homework submissions</h2>
        {homework.length === 0 ? <Empty>No unreviewed homework.</Empty> : (
          <ul className="divide-y divide-slate-100">{homework.map((h) => (
            <li key={h.id} className="py-2 text-sm"><b>{h.homework.title}</b> – {h.student.user.fullName} ({h.student.studentCode}) · {fmtDate(h.submittedAt)}
              <p className="mt-1 whitespace-pre-line rounded bg-slate-50 p-2">{h.content}</p>
              <Link className="text-brand" href={h.homework.classId ? `/admin/classes/${h.homework.classId}` : `/admin/students/${h.studentId}`}>Open to mark</Link></li>))}</ul>
        )}
      </section>
    </div>
  );
}
