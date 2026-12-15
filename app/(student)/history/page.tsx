import Link from "next/link";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { ActivityLog } from "@/components/activity-log";

export const instant = false;
export const metadata = { title: "Learning record" };

const FILTERS = [
  ["", "All"], ["LESSON_OPENED", "Lessons opened"], ["SESSION_COMPLETED", "Sessions completed"], ["ANSWER_SUBMITTED", "Answers"],
  ["LISTENING_ACTIVITY", "Listening"], ["SPEAKING_ACTIVITY", "Speaking"], ["READING_ACTIVITY", "Reading"], ["WRITING_SUBMISSION", "Writing"],
  ["ASSESSMENT_SUBMITTED", "Examinations"],
] as const;

export default async function HistoryPage({ searchParams }: PageProps<"/history">) {
  const { type, page } = await searchParams;
  const { student } = await requireStudent();
  const p = Math.max(1, Number(page) || 1);
  const where = { studentId: student.id, ...(type ? { type: type as never } : {}) };
  const [items, total, time] = await Promise.all([
    db.sessionActivity.findMany({ where, orderBy: { createdAt: "desc" }, take: 50, skip: (p - 1) * 50, include: { session: { select: { title: true, number: true } } } }),
    db.sessionActivity.count({ where }),
    db.sessionProgress.aggregate({ where: { studentId: student.id }, _sum: { timeSpentSec: true } }),
  ]);
  return (
    <div className="space-y-4">
      <div><h1 className="h1">My learning record</h1><p className="muted">Everything you have done is saved permanently. Total learning time recorded: {Math.round((time._sum.timeSpentSec ?? 0) / 60)} minutes.</p></div>
      <nav className="flex flex-wrap gap-2">{FILTERS.map(([v, l]) => <Link key={v} href={v ? `/history?type=${v}` : "/history"} className={`rounded-full px-3 py-1 text-sm ${type === v || (!type && !v) ? "bg-brand text-white" : "bg-white ring-1 ring-slate-200"}`}>{l}</Link>)}</nav>
      <ActivityLog items={items} />
      <div className="flex justify-between text-sm">
        {p > 1 ? <Link className="text-brand" href={`/history?${type ? `type=${type}&` : ""}page=${p - 1}`}>← Newer</Link> : <span />}
        {p * 50 < total ? <Link className="text-brand" href={`/history?${type ? `type=${type}&` : ""}page=${p + 1}`}>Older →</Link> : <span />}
      </div>
    </div>
  );
}
