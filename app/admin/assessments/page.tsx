import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { TYPE_LABELS } from "@/lib/exams";
import { Badge } from "@/components/ui";
import { createAssessment } from "@/app/actions/admin";
import type { AssessmentType } from "@/lib/generated/prisma/client";

export const instant = false;
export const metadata = { title: "Examination builder" };

export default async function AssessmentsAdmin({ searchParams }: PageProps<"/admin/assessments">) {
  const { type, newFor } = await searchParams;
  await requireRole("ADMIN", "TEACHER");
  const t = (typeof type === "string" ? type : undefined) as AssessmentType | undefined;
  const [list, levels, courses, sessionFor] = await Promise.all([
    db.assessment.findMany({ where: t ? { type: t } : {}, orderBy: [{ type: "asc" }, { code: "asc" }], include: { level: true, _count: { select: { questions: true, attempts: true } } }, take: 300 }),
    db.level.findMany({ orderBy: { order: "asc" } }),
    db.course.findMany({ orderBy: { order: "asc" }, include: { modules: { orderBy: { order: "asc" } } } }),
    typeof newFor === "string" ? db.learningSession.findUnique({ where: { id: newFor }, include: { module: true } }) : null,
  ]);
  return (
    <div className="space-y-5">
      <h1 className="h1">Examinations</h1>
      <nav className="flex flex-wrap gap-2">
        <Link href="/admin/assessments" className={`rounded-full px-3 py-1 text-sm ${!t ? "bg-brand text-white" : "bg-white ring-1 ring-slate-200"}`}>All</Link>
        {Object.entries(TYPE_LABELS).map(([k, v]) => <Link key={k} href={`/admin/assessments?type=${k}`} className={`rounded-full px-3 py-1 text-sm ${t === k ? "bg-brand text-white" : "bg-white ring-1 ring-slate-200"}`}>{v}</Link>)}
      </nav>
      <section className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Code</th><th>Title</th><th>Type</th><th>Level</th><th>Questions</th><th>Attempts</th><th>Rules</th><th /></tr></thead>
          <tbody>{list.map((a) => (
            <tr key={a.id}><td className="font-mono text-xs">{a.code}</td><td><Link className="text-brand" href={`/admin/assessments/${a.id}`}>{a.title}</Link> {!a.published && <Badge tone="amber">Draft</Badge>} {a.isFinalForCourse && <Badge tone="violet">Certificate final</Badge>}</td>
              <td>{TYPE_LABELS[a.type]}</td><td>{a.level?.name ?? "—"}</td><td>{a._count.questions}</td><td>{a._count.attempts}</td>
              <td className="text-xs">{a.timeLimitMin ? `${a.timeLimitMin}m` : "untimed"} · pass {a.passMark}% · {a.maxAttempts ?? "∞"} attempts</td>
              <td><Link className="text-brand" href={`/admin/assessments/${a.id}`}>Build</Link></td></tr>
          ))}</tbody>
        </table>
      </section>
      <section className="card">
        <h2 className="h2 mb-3">Create examination {sessionFor && <span className="text-sm font-normal">for session “{sessionFor.title}”</span>}</h2>
        <form action={createAssessment} className="grid gap-2 sm:grid-cols-4">
          <input name="title" className="input sm:col-span-2" placeholder="Title" required />
          <input name="code" className="input" placeholder="Code (unique)" />
          <select name="type" className="input" defaultValue={sessionFor ? "SESSION" : "WEEKLY"}>{Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <input name="category" className="input" placeholder="Category e.g. grammar, mixed, ielts-academic" />
          <select name="rubric" className="input">{["BEGINNER", "ELEMENTARY", "INTERMEDIATE", "ADVANCED", "IELTS", "PTE"].map((r) => <option key={r}>{r}</option>)}</select>
          <select name="levelId" className="input" defaultValue=""><option value="">Level (optional)</option>{levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
          <select name="courseId" className="input" defaultValue={sessionFor ? "" : ""}><option value="">Course (optional)</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
          <select name="moduleId" className="input" defaultValue={sessionFor?.moduleId ?? ""}><option value="">Module (optional)</option>{courses.flatMap((c) => c.modules.map((m) => <option key={m.id} value={m.id}>{c.title} › {m.title}</option>))}</select>
          <input type="hidden" name="sessionId" value={sessionFor?.id ?? ""} />
          <input name="timeLimitMin" type="number" className="input" placeholder="Time limit (min, blank = untimed)" />
          <input name="passMark" type="number" className="input" placeholder="Pass mark %" defaultValue={70} />
          <input name="maxAttempts" type="number" className="input" placeholder="Max attempts (blank = unlimited)" />
          <input name="cooldownHours" type="number" className="input" placeholder="Hours between attempts" defaultValue={0} />
          <textarea name="description" className="input sm:col-span-4" placeholder="Description" />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="published" defaultChecked /> Published</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isFinalForCourse" /> Final exam for certificate</label>
          <button className="btn sm:col-span-2">Create & add questions</button>
        </form>
      </section>
    </div>
  );
}
