import Link from "next/link";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { certificateEligibility, verifyUrl } from "@/lib/certificates";
import { Badge, Empty, fmtDate, fmtPct } from "@/components/ui";

export const instant = false;
export const metadata = { title: "Certificates" };

export default async function CertificatesPage() {
  const { student } = await requireStudent();
  const [certs, enrollments] = await Promise.all([
    db.certificate.findMany({ where: { studentId: student.id }, orderBy: { issuedAt: "desc" } }),
    db.enrollment.findMany({ where: { studentId: student.id, status: "ACTIVE" }, include: { course: true } }),
  ]);
  const pending = await Promise.all(enrollments.map((e) => certificateEligibility(student.id, e.courseId)));
  return (
    <div className="space-y-5">
      <h1 className="h1">My certificates</h1>
      {certs.length === 0 ? <Empty>No certificates yet. Complete all sessions of a course and pass its final examination to earn one.</Empty> : (
        <div className="grid gap-4 md:grid-cols-2">
          {certs.map((c) => (
            <div key={c.id} className="card border-amber-200">
              <div className="text-xs font-semibold uppercase text-amber-700">Certificate of completion</div>
              <div className="mt-1 text-lg font-bold">{c.courseTitle}</div>
              <div className="text-sm text-slate-600">{c.levelName} · Final assessment {fmtPct(c.finalScore)} · {fmtDate(c.completionDate)}</div>
              <div className="mt-1 font-mono text-xs">No. {c.certificateNo}</div>
              {c.status === "REVOKED" && <Badge tone="red">Revoked</Badge>}
              <div className="mt-3 flex gap-2"><a className="btn btn-sm" href={`/api/certificates/${c.id}/pdf`}>Download PDF</a><a className="btn-outline btn-sm" href={verifyUrl(c.verificationCode)} target="_blank">Verification page</a></div>
            </div>
          ))}
        </div>
      )}
      {pending.length > 0 && (
        <section className="card">
          <h2 className="h2 mb-2">In progress</h2>
          <ul className="space-y-2 text-sm">{pending.map((p) => (
            <li key={p.course.id}><Link className="font-semibold text-brand" href={`/courses/${p.course.slug}`}>{p.course.title}</Link>: sessions {p.completed}/{p.totalSessions} {p.sessionsOk ? "✅" : ""} · final exam ≥ {p.course.certMinFinalScore}% {p.examOk ? "✅" : "⏳"}</li>
          ))}</ul>
        </section>
      )}
    </div>
  );
}
