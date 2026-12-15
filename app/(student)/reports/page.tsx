import Link from "next/link";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { Badge, Empty, fmtDate } from "@/components/ui";
import { GenerateReport } from "./generate";

export const instant = false;
export const metadata = { title: "Progress reports" };

export default async function ReportsPage() {
  const { student } = await requireStudent();
  const reports = await db.progressReport.findMany({ where: { studentId: student.id }, orderBy: { createdAt: "desc" }, include: { generatedBy: { select: { fullName: true } } } });
  return (
    <div className="space-y-5">
      <div><h1 className="h1">Progress reports</h1><p className="muted">Generate weekly, monthly or full-course reports. Each report is saved so you can compare your progress over time.</p></div>
      <section className="card flex flex-wrap gap-2"><GenerateReport /><Link className="btn-outline" href="/results-sheet">Zero-to-Hero result sheet</Link><Link className="btn-outline" href="/exams/results">Examination report</Link></section>
      <section className="card">
        {reports.length === 0 ? <Empty>No reports yet – generate your first weekly report above.</Empty> : (
          <table className="table">
            <thead><tr><th>Report no.</th><th>Type</th><th>Period</th><th>Created</th><th>By</th><th /></tr></thead>
            <tbody>{reports.map((r) => (
              <tr key={r.id}>
                <td className="font-mono">{r.reportNo}</td><td><Badge tone="blue">{r.kind}</Badge></td>
                <td>{fmtDate(r.periodStart)} – {fmtDate(r.periodEnd)}</td><td>{fmtDate(r.createdAt, true)}</td><td>{r.generatedBy?.fullName ?? "Me"}</td>
                <td className="whitespace-nowrap"><Link className="text-brand" href={`/reports/${r.id}`}>View</Link> · <a className="text-brand" href={`/api/reports/${r.id}/pdf`}>PDF</a></td>
              </tr>))}</tbody>
          </table>
        )}
      </section>
    </div>
  );
}
