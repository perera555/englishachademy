import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { skillLabel } from "@/lib/analytics";
import { Badge, Empty, Stat, fmtDate, fmtPct } from "@/components/ui";

export const instant = false;
export const metadata = { title: "Staff overview" };

export default async function AdminHome() {
  await requireRole("ADMIN", "TEACHER");
  const settings = await getSettings();
  const inactiveSince = new Date(Date.now() - settings.inactiveDays * 86400_000);
  const since30 = new Date(Date.now() - 30 * 86400_000);
  const [students, active7, attempts30, pending, inactive, weakRows] = await Promise.all([
    db.studentProfile.count({ where: { deletedAt: null } }),
    db.studentProfile.count({ where: { lastActiveAt: { gte: new Date(Date.now() - 7 * 86400_000) } } }),
    db.assessmentAttempt.count({ where: { completedAt: { gte: since30 } } }),
    db.assessmentAttempt.count({ where: { status: "PENDING_REVIEW" } }),
    db.studentProfile.findMany({ where: { deletedAt: null, accountStatus: "ACTIVE", OR: [{ lastActiveAt: { lt: inactiveSince } }, { lastActiveAt: null }] }, include: { user: true, currentLevel: true }, orderBy: { lastActiveAt: "asc" }, take: 15 }),
    db.skillScore.groupBy({ by: ["studentId", "skill"], where: { recordedAt: { gte: since30 }, subskill: null }, _avg: { percentage: true }, having: { percentage: { _avg: { lt: settings.weakSkillThreshold } } } }),
  ]);
  const weakStudents = await db.studentProfile.findMany({ where: { id: { in: [...new Set(weakRows.map((w) => w.studentId))].slice(0, 20) } }, include: { user: true } });
  const weakBySkill = new Map<string, number>();
  for (const w of weakRows) weakBySkill.set(w.skill, (weakBySkill.get(w.skill) ?? 0) + 1);

  return (
    <div className="space-y-6">
      <h1 className="h1">Academy overview</h1>
      <div className="grid gap-4 sm:grid-cols-4">
        <Stat label="Students" value={students} />
        <Stat label="Active (7 days)" value={active7} />
        <Stat label="Exams (30 days)" value={attempts30} />
        <Stat label="Awaiting review" value={<Link className="text-brand" href="/admin/reviews">{pending}</Link>} hint="AI-estimated speaking / writing" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <h2 className="h2 mb-1">Students who have stopped learning</h2>
          <p className="muted mb-3">No activity for {settings.inactiveDays}+ days. Reach out with encouragement.</p>
          {inactive.length === 0 ? <Empty>Everyone is active 🎉</Empty> : (
            <table className="table"><tbody>{inactive.map((s) => (
              <tr key={s.id}><td><Link className="font-medium text-brand" href={`/admin/students/${s.id}`}>{s.user.fullName}</Link><div className="font-mono text-xs text-slate-500">{s.studentCode}</div></td>
                <td>{s.currentLevel?.name}</td><td className="text-xs text-slate-500">last active {fmtDate(s.lastActiveAt)}</td></tr>
            ))}</tbody></table>
          )}
        </section>
        <section className="card">
          <h2 className="h2 mb-1">Weak learning areas (30 days)</h2>
          <div className="mb-3 flex flex-wrap gap-2">{[...weakBySkill.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => <Badge key={k} tone="amber">{skillLabel(k)}: {v} student(s)</Badge>)}</div>
          {weakStudents.length === 0 ? <Empty>No students below {settings.weakSkillThreshold}% in any skill.</Empty> : (
            <table className="table"><tbody>{weakStudents.map((s) => (
              <tr key={s.id}><td><Link className="font-medium text-brand" href={`/admin/students/${s.id}`}>{s.user.fullName}</Link><div className="font-mono text-xs text-slate-500">{s.studentCode}</div></td>
                <td className="text-xs">{weakRows.filter((w) => w.studentId === s.id).map((w) => `${skillLabel(w.skill)} ${fmtPct(w._avg.percentage)}`).join(", ")}</td></tr>
            ))}</tbody></table>
          )}
        </section>
      </div>
      <a className="btn-outline" href="/api/admin/export">⬇ Export student performance (CSV)</a>
    </div>
  );
}
