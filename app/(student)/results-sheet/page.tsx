import { requireStudent } from "@/lib/auth";
import { buildResultSheet } from "@/lib/result-sheet";
import { ResultSheetView } from "@/components/result-sheet-view";
import { PrintButton } from "@/components/print-button";

export const instant = false;
export const metadata = { title: "Zero-to-Hero result sheet" };

export default async function ResultSheetPage() {
  const { student } = await requireStudent();
  const sheet = await buildResultSheet(student.id);
  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap justify-end gap-2">
        <PrintButton />
        <a className="btn" href="/api/results-sheet/pdf">Download PDF</a>
      </div>
      <ResultSheetView sheet={sheet} reviewBase="/exams/result" />
    </div>
  );
}
