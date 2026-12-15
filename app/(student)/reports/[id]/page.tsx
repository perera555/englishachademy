import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import type { ReportData } from "@/lib/analytics";
import { ReportView } from "@/components/report-view";
import { PrintButton } from "@/components/print-button";

export const instant = false;

export default async function ReportPage({ params }: PageProps<"/reports/[id]">) {
  const { id } = await params;
  const { student } = await requireStudent();
  const r = await db.progressReport.findFirst({ where: { id, studentId: student.id } });
  if (!r) notFound();
  return (
    <div className="space-y-4">
      <div className="no-print flex justify-between"><Link className="text-sm text-brand" href="/reports">← All reports</Link>
        <span className="flex gap-2"><PrintButton /><a className="btn" href={`/api/reports/${r.id}/pdf`}>Download PDF</a></span></div>
      <ReportView data={r.data as unknown as ReportData} reportNo={r.reportNo} />
    </div>
  );
}
