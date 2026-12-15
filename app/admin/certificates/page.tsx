import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { verifyUrl } from "@/lib/certificates";
import { Badge, fmtDate, fmtPct } from "@/components/ui";
import { revokeCertificate } from "@/app/actions/admin";

export const instant = false;
export const metadata = { title: "Certificates" };

export default async function AdminCertificates() {
  const staff = await requireRole("ADMIN", "TEACHER");
  const certs = await db.certificate.findMany({ orderBy: { issuedAt: "desc" }, take: 200, include: { _count: { select: { verifications: true } } } });
  return (
    <div className="space-y-5">
      <h1 className="h1">Certificates</h1>
      <p className="muted">Issued automatically only when a student completes every session and passes the course final examination.</p>
      <section className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>No.</th><th>Student</th><th>Course</th><th>Score</th><th>Date</th><th>Verified</th><th>Status</th><th /></tr></thead>
          <tbody>{certs.map((c) => (
            <tr key={c.id}><td className="font-mono text-xs">{c.certificateNo}</td><td><Link className="text-brand" href={`/admin/students/${c.studentId}`}>{c.studentName}</Link><div className="font-mono text-xs">{c.studentCode}</div></td>
              <td>{c.courseTitle}</td><td>{fmtPct(c.finalScore)}</td><td>{fmtDate(c.completionDate)}</td><td>{c._count.verifications}×</td>
              <td>{c.status === "ISSUED" ? <Badge tone="green">Issued</Badge> : <Badge tone="red">Revoked</Badge>}</td>
              <td className="whitespace-nowrap text-xs"><a className="text-brand" href={`/api/certificates/${c.id}/pdf`}>PDF</a> · <a className="text-brand" href={verifyUrl(c.verificationCode)} target="_blank">Verify</a>
                {staff.role === "ADMIN" && c.status === "ISSUED" && <form action={revokeCertificate.bind(null, c.id)} className="mt-1 flex gap-1"><input name="reason" className="input w-28 py-1 text-xs" placeholder="reason" /><button className="text-rose-600">Revoke</button></form>}</td></tr>
          ))}</tbody>
        </table>
      </section>
    </div>
  );
}
