import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { TYPE_LABELS } from "@/lib/exams";
import { Badge } from "@/components/ui";

export const instant = false;

export default async function PortalCourse({ params }: PageProps<"/admin/portal/course/[id]">) {
  const { id } = await params;
  await requireRole("ADMIN", "TEACHER");
  const c = await db.course.findUnique({
    where: { id },
    include: { level: true, modules: { orderBy: { order: "asc" }, include: { sessions: { orderBy: { number: "asc" }, include: { assessments: { select: { id: true, title: true } } } }, assessments: { select: { id: true, title: true, type: true } } } }, assessments: { where: { moduleId: null, sessionId: null }, select: { id: true, title: true, type: true } } },
  });
  if (!c) notFound();
  return (
    <div className="space-y-5">
      <div className="flex justify-between"><Link href="/admin/portal" className="text-sm text-brand">← Student portal</Link><Link className="btn-outline btn-sm" href={`/admin/courses/${c.id}`}>✏️ Edit course</Link></div>
      <div><Badge tone="violet">{c.level.name}</Badge><h1 className="h1 mt-1">{c.title}</h1><p className="muted">{c.description}</p></div>
      {c.modules.map((m) => (
        <section key={m.id} className="card">
          <h2 className="h2">Module {m.order}: {m.title}</h2>
          <ol className="mt-2 divide-y divide-slate-100">{m.sessions.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
              <span><span className="font-mono text-slate-400">S{String(s.number).padStart(2, "0")}</span> <b>{s.title}</b> {s.skills.map((k) => <Badge key={k}>{k.toLowerCase()}</Badge>)}</span>
              <span className="flex gap-2"><Link className="btn btn-sm" href={`/admin/portal/session/${s.id}`}>Open lesson</Link>
                {s.assessments.map((a) => <Link key={a.id} className="btn-outline btn-sm" href={`/admin/assessments/${a.id}`}>📝 {a.title.replace(/^Session \d+ /, "")}</Link>)}</span>
            </li>
          ))}</ol>
          {m.assessments.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{m.assessments.map((a) => <Link key={a.id} className="btn-outline btn-sm" href={`/admin/assessments/${a.id}`}>{TYPE_LABELS[a.type]}: {a.title}</Link>)}</div>}
        </section>
      ))}
      {c.assessments.length > 0 && <section className="card"><h2 className="h2 mb-2">Course examinations</h2><div className="flex flex-wrap gap-2">{c.assessments.map((a) => <Link key={a.id} className="btn-outline btn-sm" href={`/admin/assessments/${a.id}`}>{TYPE_LABELS[a.type]}: {a.title}</Link>)}</div></section>}
    </div>
  );
}
