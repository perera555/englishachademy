import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import { canStaffAccessStudent, requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import type { ReportData } from "@/lib/analytics";
import { ReportView } from "@/components/report-view";
import { PrintButton } from "@/components/print-button";

export const instant = false;

export default async function StaffReport({ params }: PageProps<"/admin/reports/[id]">) {
  const { id } = await params;
  const staff = await requireRole("ADMIN", "TEACHER");
  const r = await db.progressReport.findUnique({ where: { id } });
  if (!r) notFound();
  if (!(await canStaffAccessStudent(staff, r.studentId))) forbidden();
  return (
    <div className="space-y-4">
      <div className="no-print flex justify-between"><Link className="text-sm text-brand" href={`/admin/students/${r.studentId}`}>← Student record</Link>
        <span className="flex gap-2"><PrintButton /><a className="btn" href={`/api/reports/${r.id}/pdf`}>Download PDF</a></span></div>
      <ReportView data={r.data as unknown as ReportData} reportNo={r.reportNo} />
    </div>
  );
}
