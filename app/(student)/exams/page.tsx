import Link from "next/link";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { TYPE_LABELS } from "@/lib/exams";
import { Badge, Empty, fmtPct } from "@/components/ui";
import type { AssessmentType } from "@/lib/generated/prisma/client";

export const instant = false;
export const metadata = { title: "Examination Centre" };

const GROUPS: { type: AssessmentType; blurb: string }[] = [
  { type: "DAILY", blurb: "5-minute tests every day: vocabulary, grammar, listening, reading, sentences, spelling, pronunciation." },
  { type: "SESSION", blurb: "End-of-session quizzes – pass to complete the session." },
  { type: "MODULE", blurb: "Skill tests at the end of each module." },
  { type: "WEEKLY", blurb: "Weekly grammar, vocabulary, listening, reading, writing, speaking and mixed exams." },
  { type: "MONTHLY", blurb: "Full monthly English assessment across all four skills." },
  { type: "LEVEL", blurb: "Level final examinations – pass to move up the Zero-to-Hero ladder." },
  { type: "FINAL_COURSE", blurb: "Complete course assessments – required for certificates." },
  { type: "IELTS", blurb: "Pre-IELTS skill tests and full IELTS Academic / General mock tests with estimated band scores." },
  { type: "PTE", blurb: "Pre-PTE task practice and full PTE mock tests with estimated scores." },
];

export default async function ExamCentre({ searchParams }: PageProps<"/exams">) {
  const { type } = await searchParams;
  const { student } = await requireStudent();
  const active = GROUPS.find((g) => g.type === type) ?? GROUPS[0];
  // Per-session practice exams (19 per session) live on each lesson page, not in this list.
  const notPractice = { NOT: { type: "DAILY" as const, sessionId: { not: null } } };
  const [counts, exams, attempts, practiceCount] = await Promise.all([
    db.assessment.groupBy({ by: ["type"], where: { published: true, ...notPractice }, _count: true }),
    db.assessment.findMany({
      where: { published: true, type: active.type, ...notPractice },
      orderBy: [{ level: { order: "asc" } }, { code: "asc" }],
      include: { level: true, _count: { select: { questions: true } } },
    }),
    db.assessmentAttempt.findMany({ where: { studentId: student.id, status: { not: "IN_PROGRESS" } }, select: { assessmentId: true, percentage: true, passed: true } }),
    db.assessment.count({ where: { published: true, type: "DAILY", sessionId: { not: null } } }),
  ]);
  const count = new Map(counts.map((c) => [c.type, c._count]));
  const best = new Map<string, { best: number; n: number; passed: boolean }>();
  for (const a of attempts) {
    const cur = best.get(a.assessmentId) ?? { best: 0, n: 0, passed: false };
    best.set(a.assessmentId, { best: Math.max(cur.best, a.percentage ?? 0), n: cur.n + 1, passed: cur.passed || !!a.passed });
  }
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="h1">Examination Centre</h1><p className="muted">Regular exams show what you have really learned – and where to practise next.</p></div>
        <div className="flex gap-2"><Link className="btn-outline" href="/exams/results">My results</Link><Link className="btn-outline" href="/results-sheet">Zero-to-Hero result sheet</Link></div>
      </div>
      <nav className="flex flex-wrap gap-2">
        {GROUPS.map((g) => (
          <Link key={g.type} href={`/exams?type=${g.type}`} className={`rounded-full px-3 py-1.5 text-sm font-medium ${g.type === active.type ? "bg-brand text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}`}>
            {TYPE_LABELS[g.type]} <span className="opacity-70">({count.get(g.type) ?? 0})</span>
          </Link>
        ))}
      </nav>
      <p className="muted">{active.blurb}</p>
      {practiceCount > 0 && (
        <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-900">🏋️ Plus <b>{practiceCount}</b> session practice exams – every session has 19 practice exams on its lesson page (open a course → session → <i>Practice exams</i>). Unlimited retakes; every result goes to your Result Sheet.</p>
      )}
      {exams.length === 0 ? <Empty>No {TYPE_LABELS[active.type].toLowerCase()} examinations are published yet.</Empty> : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {exams.map((e) => {
            const b = best.get(e.id);
            return (
              <Link key={e.id} href={`/exams/${e.id}`} className="card block transition hover:border-brand">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-semibold">{e.title}</div>
                  {b ? (b.passed ? <Badge tone="green">Best {fmtPct(b.best)}</Badge> : <Badge tone="amber">Best {fmtPct(b.best)}</Badge>) : <Badge tone="blue">New</Badge>}
                </div>
                <div className="mt-1 text-xs text-slate-500">{e.level?.name ?? "All levels"} · {e.category} · {e._count.questions} questions{e.timeLimitMin ? ` · ${e.timeLimitMin} min` : ""} · pass {e.passMark}%</div>
                {e.description && <p className="muted mt-2 line-clamp-2">{e.description}</p>}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
