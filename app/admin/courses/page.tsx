import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { Badge } from "@/components/ui";
import { saveCourse } from "@/app/actions/admin-content";

export const instant = false;
export const metadata = { title: "Courses" };

export default async function AdminCourses() {
  const staff = await requireRole("ADMIN", "TEACHER");
  const levels = await db.level.findMany({ orderBy: { order: "asc" }, include: { courses: { orderBy: { order: "asc" }, include: { modules: { include: { _count: { select: { sessions: true } } } }, _count: { select: { enrollments: true, assessments: true } } } } } });
  return (
    <div className="space-y-5">
      <h1 className="h1">Courses & curriculum</h1>
      {levels.map((l) => (
        <section key={l.id} className="card">
          <h2 className="h2 mb-2">Level {l.order}: {l.name}</h2>
          <table className="table">
            <thead><tr><th>Course</th><th>Modules</th><th>Sessions</th><th>Exams</th><th>Students</th><th /></tr></thead>
            <tbody>{l.courses.map((c) => (
              <tr key={c.id}><td><Link className="font-medium text-brand" href={`/admin/courses/${c.id}`}>{c.title}</Link> {!c.published && <Badge tone="amber">Draft</Badge>}</td>
                <td>{c.modules.length}</td><td>{c.modules.reduce((s, m) => s + m._count.sessions, 0)}</td><td>{c._count.assessments}</td><td>{c._count.enrollments}</td>
                <td className="whitespace-nowrap"><Link className="text-brand" href={`/admin/courses/${c.id}`}>Edit</Link> · <Link className="text-brand" href={`/admin/portal/course/${c.id}`}>Preview</Link></td></tr>
            ))}</tbody>
          </table>
        </section>
      ))}
      {staff.role === "ADMIN" && (
        <section className="card">
          <h2 className="h2 mb-3">New course</h2>
          <form action={saveCourse.bind(null, null)} className="grid gap-2 sm:grid-cols-3">
            <input name="title" className="input" placeholder="Title" required />
            <input name="slug" className="input" placeholder="url-slug" required />
            <select name="levelId" className="input">{levels.map((l) => <option key={l.id} value={l.id}>{l.order}. {l.name}</option>)}</select>
            <textarea name="description" className="input sm:col-span-3" placeholder="Description" required />
            <input name="order" type="number" className="input" placeholder="Order" defaultValue={0} />
            <input name="certMinFinalScore" type="number" className="input" placeholder="Certificate min final score" defaultValue={70} />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="published" defaultChecked /> Published</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="certRequireAllSessions" defaultChecked /> Certificate requires all sessions</label>
            <button className="btn sm:col-span-3">Create course</button>
          </form>
        </section>
      )}
    </div>
  );
}
