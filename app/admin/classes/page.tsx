import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { Empty, fmtDate } from "@/components/ui";
import { createClass } from "@/app/actions/admin";

export const instant = false;
export const metadata = { title: "Classes" };

export default async function Classes() {
  const staff = await requireRole("ADMIN", "TEACHER");
  const [classes, courses, teachers] = await Promise.all([
    db.class.findMany({ where: staff.role === "ADMIN" ? {} : { teacherId: staff.id }, include: { teacher: true, course: true, _count: { select: { enrollments: true, meetings: true } } }, orderBy: { createdAt: "desc" } }),
    db.course.findMany({ orderBy: { order: "asc" } }),
    db.user.findMany({ where: { role: { in: ["TEACHER", "ADMIN"] } } }),
  ]);
  return (
    <div className="space-y-5">
      <h1 className="h1">Instructor-led classes</h1>
      <p className="muted">Classroom attendance is recorded here. Self-paced online activity is tracked separately in each student&apos;s learning record.</p>
      <section className="card">
        {classes.length === 0 ? <Empty>No classes yet.</Empty> : (
          <table className="table"><thead><tr><th>Class</th><th>Course</th><th>Teacher</th><th>Students</th><th>Meetings</th><th>Starts</th></tr></thead>
            <tbody>{classes.map((c) => <tr key={c.id}><td><Link className="text-brand" href={`/admin/classes/${c.id}`}>{c.name}</Link></td><td>{c.course?.title ?? "—"}</td><td>{c.teacher.fullName}</td><td>{c._count.enrollments}</td><td>{c._count.meetings}</td><td>{fmtDate(c.startsOn)}</td></tr>)}</tbody></table>
        )}
      </section>
      <section className="card">
        <h2 className="h2 mb-2">New class</h2>
        <form action={createClass} className="grid gap-2 sm:grid-cols-4">
          <input name="name" className="input" placeholder="Class name" required />
          <select name="courseId" className="input"><option value="">Course</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
          {staff.role === "ADMIN" ? <select name="teacherId" className="input">{teachers.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}</select> : <span />}
          <input name="startsOn" type="date" className="input" />
          <button className="btn sm:col-span-4">Create class</button>
        </form>
      </section>
    </div>
  );
}
