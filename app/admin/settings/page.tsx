import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { fmtDate } from "@/components/ui";
import { createStaff, updateSettings } from "@/app/actions/admin";

export const instant = false;
export const metadata = { title: "Settings" };

const LABELS: Record<string, string> = {
  minContentPercent: "Mandatory session content required (%)",
  sessionPassMark: "Session assessment pass mark (%)",
  defaultMaxAttempts: "Default retake limit (blank = unlimited)",
  sequentialSessions: "Sessions unlock one after another",
  levelGateEnabled: "Next level unlocks only after passing the level final",
  levelPassMark: "Level final pass mark (%)",
  inactiveDays: "Flag students inactive after (days)",
  weakSkillThreshold: "Weak skill threshold (%)",
};

export default async function SettingsPage() {
  await requireRole("ADMIN");
  const [settings, logs] = await Promise.all([getSettings(), db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 30, include: { actor: { select: { fullName: true } } } })]);
  return (
    <div className="space-y-5">
      <h1 className="h1">Settings</h1>
      <section className="card">
        <h2 className="h2 mb-3">Completion, unlocking & examination rules</h2>
        <form action={updateSettings} className="grid gap-3 sm:grid-cols-2">
          {Object.entries(settings).map(([k, v]) => typeof v === "boolean"
            ? <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" name={k} defaultChecked={v} /> {LABELS[k] ?? k}</label>
            : <label key={k} className="text-sm"><span className="label">{LABELS[k] ?? k}</span><input name={k} type="number" defaultValue={v ?? ""} className="input" /></label>)}
          <button className="btn sm:col-span-2">Save settings</button>
        </form>
        <p className="mt-2 text-xs text-slate-500">Per-session overrides are available in Courses → session editor; per-exam rules in Examinations.</p>
      </section>
      <section className="card">
        <h2 className="h2 mb-2">Add staff account</h2>
        <form action={createStaff} className="grid gap-2 sm:grid-cols-5">
          <input name="fullName" className="input" placeholder="Name" required /><input name="email" type="email" className="input" placeholder="Email" required />
          <input name="password" type="password" className="input" placeholder="Password (8+)" required /><select name="role" className="input"><option>TEACHER</option><option>ADMIN</option></select>
          <button className="btn">Create</button>
        </form>
      </section>
      <section className="card">
        <h2 className="h2 mb-2">Audit history</h2>
        <table className="table text-xs"><tbody>{logs.map((l) => <tr key={l.id}><td>{fmtDate(l.createdAt, true)}</td><td>{l.actor?.fullName ?? "system"}</td><td>{l.action}</td><td>{l.entity} {l.entityId?.slice(0, 10)}</td></tr>)}</tbody></table>
      </section>
    </div>
  );
}
