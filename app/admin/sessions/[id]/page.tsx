import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { Badge } from "@/components/ui";
import { deleteContent, moveContent, saveSession } from "@/app/actions/admin-content";
import { ContentEditor } from "./content-editor";

export const instant = false;
const SKILLS = ["LISTENING", "SPEAKING", "READING", "WRITING", "GRAMMAR", "VOCABULARY", "PRONUNCIATION"];

export default async function EditSession({ params }: PageProps<"/admin/sessions/[id]">) {
  const { id } = await params;
  await requireRole("ADMIN", "TEACHER");
  const s = await db.learningSession.findUnique({ where: { id }, include: { module: { include: { course: true } }, contents: { orderBy: { order: "asc" } }, assessments: { select: { id: true, title: true } } } });
  if (!s) notFound();
  return (
    <div className="space-y-5">
      <div className="flex justify-between"><Link href={`/admin/courses/${s.module.courseId}`} className="text-sm text-brand">← {s.module.course.title} › {s.module.title}</Link><Link className="btn-outline btn-sm" href={`/admin/portal/session/${s.id}`}>👁 Preview as student</Link></div>
      <section className="card">
        <h1 className="h1 mb-3">Session {s.number}: {s.title}</h1>
        <form action={saveSession.bind(null, s.id)} className="grid gap-2 sm:grid-cols-2">
          <input name="title" defaultValue={s.title} className="input" />
          <input name="summary" defaultValue={s.summary ?? ""} className="input" placeholder="Summary" />
          <textarea name="objectives" defaultValue={s.objectives.join("\n")} className="input sm:col-span-2" rows={3} placeholder="Objectives, one per line" />
          <div className="flex flex-wrap gap-2 text-xs sm:col-span-2">{SKILLS.map((k) => <label key={k} className="flex items-center gap-1"><input type="checkbox" name="skills" value={k} defaultChecked={s.skills.includes(k as never)} />{k.toLowerCase()}</label>)}</div>
          <input name="estimatedMinutes" type="number" defaultValue={s.estimatedMinutes} className="input" placeholder="Minutes" />
          <select name="unlockRule" defaultValue={s.unlockRule} className="input"><option value="SEQUENTIAL">Unlock after previous session</option><option value="OPEN">Always open</option></select>
          <input name="passMark" type="number" defaultValue={s.passMark ?? ""} className="input" placeholder="Pass mark override (blank = global)" />
          <input name="minContentPercent" type="number" defaultValue={s.minContentPercent ?? ""} className="input" placeholder="Min content % override" />
          <button className="btn sm:col-span-2">Save session</button>
        </form>
        <p className="mt-3 text-sm">Exams: {s.assessments.map((a) => <Link key={a.id} className="mr-2 text-brand" href={`/admin/assessments/${a.id}`}>{a.title}</Link>)} <Link className="text-brand" href={`/admin/assessments?newFor=${s.id}`}>+ new exam</Link></p>
      </section>
      <section className="space-y-3">
        <h2 className="h2">Content blocks</h2>
        {s.contents.map((c, i) => (
          <details key={c.id} className="card">
            <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
              <span><Badge tone="blue">{c.kind}</Badge> <b>{c.title}</b> {c.skill && <Badge>{c.skill.toLowerCase()}</Badge>} {!c.mandatory && <Badge>optional</Badge>}</span>
              <span className="flex gap-2 text-xs">
                {i > 0 && <form action={moveContent.bind(null, s.id, c.id, -1)}><button>▲</button></form>}
                {i < s.contents.length - 1 && <form action={moveContent.bind(null, s.id, c.id, 1)}><button>▼</button></form>}
                <form action={deleteContent.bind(null, s.id, c.id)}><button className="text-rose-600">Delete</button></form>
              </span>
            </summary>
            <div className="mt-3"><ContentEditor sessionId={s.id} content={{ id: c.id, kind: c.kind, title: c.title, skill: c.skill, mandatory: c.mandatory, body: JSON.stringify(c.body, null, 2) }} /></div>
          </details>
        ))}
        <div className="card"><h3 className="mb-2 font-semibold">+ Add content block</h3><ContentEditor sessionId={s.id} content={null} /></div>
      </section>
    </div>
  );
}
