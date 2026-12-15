import Link from "next/link";
import { forbidden } from "next/navigation";
import { canStaffAccessStudent, requireRole } from "@/lib/auth";
import { buildResultSheet } from "@/lib/result-sheet";
import { ResultSheetView } from "@/components/result-sheet-view";
import { PrintButton } from "@/components/print-button";

export const instant = false;

export default async function StaffResultSheet({ params }: PageProps<"/admin/students/[id]/results">) {
  const { id } = await params;
  const staff = await requireRole("ADMIN", "TEACHER");
  if (!(await canStaffAccessStudent(staff, id))) forbidden();
  const sheet = await buildResultSheet(id);
  return (
    <div className="space-y-4">
      <div className="no-print flex justify-between"><Link href={`/admin/students/${id}`} className="text-sm text-brand">← Student record</Link>
        <span className="flex gap-2"><PrintButton /><a className="btn" href={`/api/results-sheet/pdf?student=${id}`}>Download PDF</a></span></div>
      <ResultSheetView sheet={sheet} reviewBase="/admin/attempts" />
    </div>
  );
}
