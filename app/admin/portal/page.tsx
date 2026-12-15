import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { TYPE_LABELS } from "@/lib/exams";

export const instant = false;
export const metadata = { title: "Student portal (preview)" };

export default async function Portal() {
  await requireRole("ADMIN", "TEACHER");
  const [levels, examCounts] = await Promise.all([
    db.level.findMany({ orderBy: { order: "asc" }, include: { courses: { orderBy: { order: "asc" }, include: { modules: { include: { _count: { select: { sessions: true } } } } } } } }),
    db.assessment.groupBy({ by: ["type"], _count: true }),
  ]);
  return (
    <div className="space-y-5">
      <div>
        <h1 className="h1">Student portal – staff preview</h1>
        <p className="muted">See every level, course, session and examination exactly as students see them, with correct answers shown.</p>
      </div>
      <section className="card">
        <h2 className="h2 mb-2">Examination centre</h2>
        <div className="flex flex-wrap gap-2">{examCounts.map((e) => <Link key={e.type} className="btn-outline btn-sm" href={`/admin/assessments?type=${e.type}`}>{TYPE_LABELS[e.type]} ({e._count})</Link>)}</div>
      </section>
      {levels.map((l) => (
        <section key={l.id} className="card">
          <h2 className="h2 mb-2">Level {l.order}: {l.name}</h2>
          <div className="grid gap-3 md:grid-cols-2">{l.courses.map((c) => (
            <Link key={c.id} href={`/admin/portal/course/${c.id}`} className="card block">
              <div className="font-semibold">{c.title}</div><p className="muted">{c.description}</p>
              <p className="mt-1 text-xs text-slate-500">{c.modules.length} modules · {c.modules.reduce((s, m) => s + m._count.sessions, 0)} sessions</p>
            </Link>
          ))}</div>
        </section>
      ))}
    </div>
  );
}
