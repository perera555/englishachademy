import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { TYPE_LABELS } from "@/lib/exams";
import { addModule, addSession, saveCourse, saveModule } from "@/app/actions/admin-content";

export const instant = false;
const SKILLS = ["LISTENING", "SPEAKING", "READING", "WRITING", "GRAMMAR", "VOCABULARY", "PRONUNCIATION"];

export default async function EditCourse({ params }: PageProps<"/admin/courses/[id]">) {
  const { id } = await params;
  const staff = await requireRole("ADMIN", "TEACHER");
  const [c, levels] = await Promise.all([
    db.course.findUnique({ where: { id }, include: { modules: { orderBy: { order: "asc" }, include: { sessions: { orderBy: { number: "asc" }, include: { _count: { select: { contents: true, assessments: true } } } }, assessments: { select: { id: true, title: true, type: true } } } }, assessments: { where: { moduleId: null, sessionId: null }, select: { id: true, title: true, type: true } } } }),
    db.level.findMany({ orderBy: { order: "asc" } }),
  ]);
  if (!c) notFound();
  return (
    <div className="space-y-5">
      <div className="flex justify-between"><Link href="/admin/courses" className="text-sm text-brand">← Courses</Link><Link className="btn-outline btn-sm" href={`/admin/portal/course/${c.id}`}>👁 Preview as student</Link></div>
      {staff.role === "ADMIN" && (
        <section className="card">
          <h1 className="h1 mb-3">{c.title}</h1>
          <form action={saveCourse.bind(null, c.id)} className="grid gap-2 sm:grid-cols-3">
            <input name="title" defaultValue={c.title} className="input" />
            <input name="slug" defaultValue={c.slug} className="input" />
            <select name="levelId" defaultValue={c.levelId} className="input">{levels.map((l) => <option key={l.id} value={l.id}>{l.order}. {l.name}</option>)}</select>
            <textarea name="description" defaultValue={c.description} className="input sm:col-span-3" />
            <input name="order" type="number" defaultValue={c.order} className="input" />
            <input name="certMinFinalScore" type="number" defaultValue={c.certMinFinalScore} className="input" />
            <span className="flex gap-4 text-sm">
              <label className="flex items-center gap-1"><input type="checkbox" name="published" defaultChecked={c.published} /> Published</label>
              <label className="flex items-center gap-1"><input type="checkbox" name="certRequireAllSessions" defaultChecked={c.certRequireAllSessions} /> Cert needs all sessions</label>
            </span>
            <button className="btn sm:col-span-3">Save course</button>
          </form>
        </section>
      )}
      {c.modules.map((m) => (
        <section key={m.id} className="card">
          <form action={saveModule.bind(null, m.id)} className="mb-3 flex flex-wrap gap-2">
            <span className="self-center font-semibold">Module {m.order}</span>
            <input name="title" defaultValue={m.title} className="input flex-1" />
            <input name="description" defaultValue={m.description ?? ""} className="input flex-1" placeholder="Description" />
            <button className="btn-outline btn-sm">Save</button>
          </form>
          <table className="table">
            <tbody>{m.sessions.map((s) => (
              <tr key={s.id}><td className="w-24 font-mono">S{String(s.number).padStart(2, "0")}</td><td><Link className="text-brand" href={`/admin/sessions/${s.id}`}>{s.title}</Link></td>
                <td className="text-xs text-slate-500">{s._count.contents} blocks · {s._count.assessments} exams · {s.skills.join(", ").toLowerCase()}</td>
                <td><Link className="text-brand" href={`/admin/portal/session/${s.id}`}>Preview</Link></td></tr>
            ))}</tbody>
          </table>
          {m.assessments.length > 0 && <p className="mt-2 text-xs">Module exams: {m.assessments.map((a) => <Link key={a.id} className="mr-2 text-brand" href={`/admin/assessments/${a.id}`}>{TYPE_LABELS[a.type]}: {a.title}</Link>)}</p>}
          <form action={addSession.bind(null, m.id)} className="mt-3 grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-2">
            <input name="title" className="input" placeholder="New session title" required />
            <textarea name="objectives" className="input" rows={1} placeholder="Objectives (one per line)" />
            <div className="flex flex-wrap gap-2 text-xs sm:col-span-2">{SKILLS.map((k) => <label key={k} className="flex items-center gap-1"><input type="checkbox" name="skills" value={k} />{k.toLowerCase()}</label>)}</div>
            <button className="btn btn-sm sm:col-span-2">+ Add session</button>
          </form>
        </section>
      ))}
      <section className="card">
        <h2 className="h2 mb-2">Add module</h2>
        <form action={addModule.bind(null, c.id)} className="flex flex-wrap gap-2"><input name="title" className="input flex-1" placeholder="Module title" required /><input name="description" className="input flex-1" placeholder="Description" /><button className="btn">Add</button></form>
        {c.assessments.length > 0 && <p className="mt-3 text-sm">Course exams: {c.assessments.map((a) => <Link key={a.id} className="mr-2 text-brand" href={`/admin/assessments/${a.id}`}>{TYPE_LABELS[a.type]}: {a.title}</Link>)}</p>}
      </section>
    </div>
  );
}
