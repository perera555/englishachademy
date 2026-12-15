import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { TYPE_LABELS } from "@/lib/exams";
import { skillLabel } from "@/lib/analytics";
import { DataChart } from "@/components/data-chart";
import { Badge, fmtPct } from "@/components/ui";
import { addQuestionToAssessment, removeQuestionFromAssessment, updateAssessment } from "@/app/actions/admin";
import { QuestionForm } from "../../questions/question-form";
import type { ChartSpec } from "@/lib/content-types";

export const instant = false;

export default async function BuildAssessment({ params, searchParams }: PageProps<"/admin/assessments/[id]">) {
  const { id } = await params;
  const { bank } = await searchParams;
  await requireRole("ADMIN", "TEACHER");
  const a = await db.assessment.findUnique({ where: { id }, include: { level: true, session: true, questions: { orderBy: { order: "asc" }, include: { bankItem: true } } } });
  if (!a) notFound();
  const used = new Set(a.questions.map((q) => q.bankItemId));
  const term = typeof bank === "string" ? bank : "";
  const [candidates, stats] = await Promise.all([
    db.questionBankItem.findMany({ where: { archived: false, id: { notIn: [...used] }, ...(term ? { OR: [{ prompt: { contains: term, mode: "insensitive" } }, { tags: { has: term } }] } : a.level ? { levelCode: a.level.code } : {}) }, take: 30, orderBy: { createdAt: "desc" } }),
    db.assessmentAttempt.aggregate({ where: { assessmentId: id, status: { not: "IN_PROGRESS" } }, _avg: { percentage: true }, _count: true }),
  ]);
  const total = a.questions.reduce((s, q) => s + (q.marks ?? q.bankItem.marks), 0);
  return (
    <div className="space-y-5">
      <Link href={`/admin/assessments?type=${a.type}`} className="text-sm text-brand">← Examinations</Link>
      <section className="card">
        <div className="flex flex-wrap gap-2"><Badge tone="blue">{TYPE_LABELS[a.type]}</Badge><Badge>{a.code}</Badge>{a.level && <Badge tone="violet">{a.level.name}</Badge>}<Badge>v{a.version}</Badge></div>
        <p className="mt-2 text-sm text-slate-600">{a.questions.length} questions · {total} marks · {stats._count} attempts · average {fmtPct(stats._avg.percentage)}</p>
        <form action={updateAssessment.bind(null, a.id)} className="mt-3 grid gap-2 sm:grid-cols-4">
          <input name="title" defaultValue={a.title} className="input sm:col-span-2" />
          <input name="timeLimitMin" type="number" defaultValue={a.timeLimitMin ?? ""} className="input" placeholder="Time (blank = untimed)" />
          <input name="passMark" type="number" defaultValue={a.passMark} className="input" placeholder="Pass mark" />
          <input name="maxAttempts" type="number" defaultValue={a.maxAttempts ?? ""} className="input" placeholder="Max attempts (blank = unlimited)" />
          <input name="cooldownHours" type="number" defaultValue={a.cooldownHours} className="input" placeholder="Hours between attempts" />
          <select name="rubric" defaultValue={a.rubric} className="input">{["BEGINNER", "ELEMENTARY", "INTERMEDIATE", "ADVANCED", "IELTS", "PTE"].map((r) => <option key={r}>{r}</option>)}</select>
          <span className="flex gap-3 text-sm">
            <label className="flex items-center gap-1"><input type="checkbox" name="published" defaultChecked={a.published} />Published</label>
            <label className="flex items-center gap-1"><input type="checkbox" name="isFinalForCourse" defaultChecked={a.isFinalForCourse} />Certificate final</label>
          </span>
          <textarea name="description" defaultValue={a.description ?? ""} className="input sm:col-span-4" />
          <button className="btn sm:col-span-4">Save rules</button>
        </form>
        <p className="mt-2 text-xs text-slate-500">Editing rules or questions increments the version. Past attempts keep their own snapshot and are never changed.</p>
      </section>

      <section className="card">
        <h2 className="h2 mb-3">Questions (with answers)</h2>
        <ol className="space-y-2">{a.questions.map((q, i) => (
          <li key={q.id} className="rounded-lg border border-slate-200 p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span><b>{i + 1}.</b> <Badge>{skillLabel(q.bankItem.skill)}</Badge> <Badge tone="slate">{q.bankItem.type}</Badge> {q.section && <Badge tone="slate">{q.section}</Badge>} <span className="text-slate-500">{q.marks ?? q.bankItem.marks} marks</span></span>
              <form action={removeQuestionFromAssessment.bind(null, a.id, q.id)}><button className="text-xs text-rose-600">Remove</button></form>
            </div>
            {q.bankItem.chart && <div className="my-2 max-w-md"><DataChart chart={q.bankItem.chart as ChartSpec} /></div>}
            {q.bankItem.passage && <p className="mt-1 line-clamp-3 text-xs text-slate-500">{q.bankItem.passage}</p>}
            {q.bankItem.audioText && <p className="mt-1 text-xs text-slate-500">🎧 {q.bankItem.audioText}</p>}
            <div className="mt-1 font-medium">{q.bankItem.prompt}</div>
            {Array.isArray(q.bankItem.options) && <div className="text-xs text-slate-500">{(q.bankItem.options as string[]).join(" / ")}</div>}
            <div className="text-xs text-emerald-700">Answer: {JSON.stringify(q.bankItem.answer)}</div>
          </li>
        ))}</ol>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card">
          <h2 className="h2 mb-2">Add from question bank</h2>
          <form className="mb-2 flex gap-2"><input name="bank" defaultValue={term} className="input" placeholder="Search prompt or tag" /><button className="btn-outline">Search</button></form>
          <ul className="divide-y divide-slate-100 text-sm">{candidates.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-2 py-1.5">
              <span><Badge>{c.skill.toLowerCase()}</Badge> {c.prompt.slice(0, 80)}</span>
              <form action={addQuestionToAssessment.bind(null, a.id, c.id)}><button className="btn-outline btn-sm">Add</button></form>
            </li>
          ))}</ul>
        </section>
        <section className="card"><h2 className="h2 mb-2">Write a new question</h2><QuestionForm addToAssessment={a.id} defaultLevel={a.level?.code} /></section>
      </div>
    </div>
  );
}
