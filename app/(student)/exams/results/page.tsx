import Link from "next/link";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { TYPE_LABELS } from "@/lib/exams";
import { LineChart } from "@/components/charts";
import { Empty, PassBadge, fmtDate, fmtDuration, fmtPct } from "@/components/ui";

export const instant = false;
export const metadata = { title: "My examination results" };

export default async function ResultsPage() {
  const { student } = await requireStudent();
  const attempts = await db.assessmentAttempt.findMany({ where: { studentId: student.id, status: { not: "IN_PROGRESS" } }, orderBy: { completedAt: "desc" } });
  const trend = attempts.slice().reverse().map((a) => ({ label: a.assessmentTitle, value: a.percentage ?? 0 }));
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div><h1 className="h1">My examination results</h1><p className="muted">Student ID {student.studentCode} · every attempt is kept permanently</p></div>
        <Link className="btn-outline" href="/results-sheet">Zero-to-Hero result sheet</Link>
      </div>
      <section className="card"><h2 className="h2 mb-2">Score trend</h2><LineChart points={trend} passMark={70} /></section>
      <section className="card overflow-x-auto">
        {attempts.length === 0 ? <Empty>No results yet.</Empty> : (
          <table className="table">
            <thead><tr><th>Date</th><th>Examination</th><th>Type</th><th>Level</th><th>Attempt</th><th>Correct / wrong / blank</th><th>Score</th><th>Time</th><th>Result</th><th /></tr></thead>
            <tbody>{attempts.map((a) => (
              <tr key={a.id}>
                <td>{fmtDate(a.completedAt)}</td><td className="font-medium">{a.assessmentTitle}</td><td>{TYPE_LABELS[a.assessmentType]}</td><td>{a.levelName ?? "—"}</td>
                <td>#{a.attemptNo}</td><td>{a.correctCount} / {a.incorrectCount} / {a.unansweredCount}</td><td>{fmtPct(a.percentage)}</td><td>{fmtDuration(a.timeTakenSec)}</td>
                <td><PassBadge passed={a.passed} estimate={a.containsEstimate} /></td><td><Link className="text-brand" href={`/exams/result/${a.id}`}>Review</Link></td>
              </tr>))}</tbody>
          </table>
        )}
      </section>
    </div>
  );
}
