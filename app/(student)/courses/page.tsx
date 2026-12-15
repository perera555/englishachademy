import Link from "next/link";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { maxUnlockedLevelOrder } from "@/lib/learning";
import { getSettings } from "@/lib/settings";
import { Badge } from "@/components/ui";
import { EnrolButton } from "./enrol-button";

export const instant = false;
export const metadata = { title: "Courses" };

export default async function CoursesPage() {
  const { student } = await requireStudent();
  const [levels, enrollments, maxOrder, settings] = await Promise.all([
    db.level.findMany({ orderBy: { order: "asc" }, include: { courses: { where: { published: true }, orderBy: { order: "asc" }, include: { modules: { include: { _count: { select: { sessions: true } } } } } } } }),
    db.enrollment.findMany({ where: { studentId: student.id } }),
    maxUnlockedLevelOrder(student.id),
    getSettings(),
  ]);
  const enrolled = new Map(enrollments.map((e) => [e.courseId, e]));
  return (
    <div className="space-y-6">
      <div>
        <h1 className="h1">Zero-to-Hero learning path</h1>
        <p className="muted">Each level unlocks after you pass the previous level&apos;s final examination ({settings.levelPassMark}%+). Nothing is skipped – every level builds on the last.</p>
      </div>
      {levels.map((l) => {
        const locked = settings.levelGateEnabled && l.order > maxOrder;
        return (
          <section key={l.id} className={`card ${locked ? "opacity-70" : ""}`}>
            <div className="mb-3 flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-brand">{l.order}</span>
              <h2 className="h2">{l.name}</h2>
              {locked ? <Badge>🔒 Locked</Badge> : l.order < maxOrder ? <Badge tone="green">Level passed</Badge> : <Badge tone="blue">Your level</Badge>}
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {l.courses.map((c) => {
                const e = enrolled.get(c.id);
                const sessions = c.modules.reduce((s, m) => s + m._count.sessions, 0);
                return (
                  <div key={c.id} className="rounded-lg border border-slate-200 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold">{c.title}</div>
                      {e && <Badge tone={e.status === "COMPLETED" ? "green" : "blue"}>{e.status === "COMPLETED" ? "Completed" : "Enrolled"}</Badge>}
                    </div>
                    <p className="muted mt-1">{c.description}</p>
                    <p className="mt-2 text-xs text-slate-500">{c.modules.length} modules · {sessions} sessions</p>
                    <div className="mt-3">
                      {e ? <Link className="btn btn-sm" href={`/courses/${c.slug}`}>Open course</Link>
                        : locked ? <span className="text-xs text-slate-500">Pass the Level {l.order - 1} final examination to unlock.</span>
                        : <EnrolButton courseId={c.id} />}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
