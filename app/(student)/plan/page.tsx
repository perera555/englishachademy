import Link from "next/link";
import { requireStudent } from "@/lib/auth";
import { improvementPlan, skillLabel } from "@/lib/analytics";
import { Badge, Empty, ProgressBar, fmtPct } from "@/components/ui";
import { DoneButton } from "./done-button";

export const instant = false;
export const metadata = { title: "My improvement plan" };

export default async function PlanPage() {
  const { student } = await requireStudent();
  const plan = await improvementPlan(student.id);
  return (
    <div className="space-y-5">
      <div>
        <h1 className="h1">My personal improvement plan</h1>
        <p className="muted">Built from your exam and practice results. Small daily steps make a big difference – you are improving every time you practise. 🌱</p>
      </div>

      {plan.assigned.length > 0 && (
        <section className="card">
          <h2 className="h2 mb-3">Practice tasks for you</h2>
          <ul className="divide-y divide-slate-100">
            {plan.assigned.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div>
                  <div className="font-medium">{p.title} {p.source === "TEACHER" ? <Badge tone="blue">From {p.assignedBy?.fullName ?? "teacher"}</Badge> : <Badge>Recommended</Badge>}</div>
                  <div className="text-sm text-slate-500">{p.reason}</div>
                </div>
                <span className="flex gap-2">
                  {p.sessionId && <Link className="btn btn-sm" href={`/learn/${p.sessionId}`}>Open session</Link>}
                  {p.assessmentId && <Link className="btn-outline btn-sm" href={`/exams/${p.assessmentId}`}>Open test</Link>}
                  <DoneButton id={p.id} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card">
        <h2 className="h2 mb-3">Focus areas</h2>
        {plan.weak.length === 0 ? <Empty>No weak areas detected yet{plan.skills.every((s) => s.average === null) ? " – take a few exams so we can personalise your plan" : " – excellent! Keep practising all four skills"}.</Empty> : (
          <div className="grid gap-4 md:grid-cols-2">
            {plan.weak.map((w) => (
              <div key={w.skill} className="rounded-lg border border-amber-200 bg-amber-50/50 p-4">
                <div className="flex items-center justify-between"><h3 className="font-semibold">{skillLabel(w.skill)} – {w.problem}</h3><Badge tone="amber">{fmtPct(w.average)}</Badge></div>
                {w.recent !== null && w.earlier !== null && <p className="text-xs text-slate-600">Earlier {fmtPct(w.earlier)} → recent {fmtPct(w.recent)}</p>}
                {w.subskills.length > 0 && <p className="mt-1 text-xs">Specific: {w.subskills.map((s) => `${s.subskill} (${s.average}%)`).join(", ")}</p>}
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">{w.steps.map((s) => <li key={s}>{s}</li>)}</ol>
                <div className="mt-3 flex flex-wrap gap-2">
                  {w.sessions.map((s) => <Link key={s.id} className="btn-outline btn-sm" href={`/learn/${s.id}`}>📘 {s.title}</Link>)}
                  {w.tests.map((t) => <Link key={t.id} className="btn-outline btn-sm" href={`/exams/${t.id}`}>📝 {t.title}</Link>)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card">
          <h2 className="h2 mb-3">All skills</h2>
          <ul className="space-y-2">
            {plan.skills.map((s) => (
              <li key={s.skill}><div className="flex justify-between text-sm"><span>{skillLabel(s.skill)}</span><span className="text-slate-500">{fmtPct(s.average)}</span></div><ProgressBar value={s.average ?? 0} /></li>
            ))}
          </ul>
          {plan.strengths.length > 0 && <p className="mt-3 text-sm text-emerald-700">Strengths: {plan.strengths.map((s) => skillLabel(s.skill)).join(", ")} 💪</p>}
        </section>
        <section className="card">
          <h2 className="h2 mb-3">Confidence builders</h2>
          <ul className="space-y-2 text-sm">{plan.confidence.map((c) => <li key={c.title}><b>{c.title}</b> – {c.detail}</li>)}</ul>
          <h3 className="mt-4 mb-2 font-semibold">Milestones</h3>
          <div className="flex flex-wrap gap-2">{plan.milestones.map((m) => <Badge key={m.label} tone={m.reached ? "green" : "slate"}>{m.reached ? "🏆" : "○"} {m.label}</Badge>)}</div>
        </section>
      </div>
    </div>
  );
}
