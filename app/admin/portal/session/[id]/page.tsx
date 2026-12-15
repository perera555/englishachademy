import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { SessionPreview } from "@/components/session-preview";

export const instant = false;

export default async function PortalSession({ params }: PageProps<"/admin/portal/session/[id]">) {
  const { id } = await params;
  await requireRole("ADMIN", "TEACHER");
  const s = await db.learningSession.findUnique({ where: { id }, include: { module: { include: { course: true } }, contents: { orderBy: { order: "asc" } }, assessments: { select: { id: true, title: true } } } });
  if (!s) notFound();
  const stats = await db.sessionProgress.groupBy({ by: ["status"], where: { sessionId: id }, _count: true });
  return (
    <div className="space-y-5">
      <div className="flex justify-between"><Link href={`/admin/portal/course/${s.module.courseId}`} className="text-sm text-brand">← {s.module.course.title}</Link><Link className="btn-outline btn-sm" href={`/admin/sessions/${s.id}`}>✏️ Edit session</Link></div>
      <section className="card">
        <h1 className="h1">Session {String(s.number).padStart(2, "0")}: {s.title}</h1>
        <p className="muted">{s.module.title} · ~{s.estimatedMinutes} min · students: {stats.map((x) => `${x._count} ${x.status.toLowerCase().replace("_", " ")}`).join(", ") || "none yet"}</p>
        <ul className="mt-2 list-disc pl-5 text-sm">{s.objectives.map((o) => <li key={o}>{o}</li>)}</ul>
        <div className="mt-3 flex flex-wrap gap-2">{s.assessments.map((a) => <Link key={a.id} className="btn-outline btn-sm" href={`/admin/assessments/${a.id}`}>📝 {a.title}</Link>)}</div>
      </section>
      <SessionPreview blocks={s.contents} />
    </div>
  );
}
