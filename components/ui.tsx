import type { ReactNode } from "react";

export function ProgressBar({ value, className = "" }: { value: number; className?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={`h-2.5 w-full overflow-hidden rounded-full bg-slate-100 shadow-[inset_0_1px_2px_rgba(15,23,42,.12)] ${className}`} role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-gradient-to-b from-blue-400 to-blue-700 shadow-[inset_0_1px_0_rgba(255,255,255,.4)]" style={{ width: `${v}%` }} />
    </div>
  );
}

const TONES = {
  green: "bg-emerald-50 text-emerald-700",
  red: "bg-rose-50 text-rose-700",
  amber: "bg-amber-50 text-amber-700",
  blue: "bg-blue-50 text-blue-700",
  slate: "bg-slate-100 text-slate-600",
  violet: "bg-violet-50 text-violet-700",
};
export function Badge({ tone = "slate", children }: { tone?: keyof typeof TONES; children: ReactNode }) {
  return <span className={`badge badge-3d ${TONES[tone]}`}>{children}</span>;
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="card card-3d p-4">
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-bold text-slate-900">{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  );
}

export function PassBadge({ passed, estimate }: { passed: boolean | null; estimate?: boolean }) {
  return (
    <span className="inline-flex gap-1">
      {passed === null ? <Badge>Pending</Badge> : passed ? <Badge tone="green">Passed</Badge> : <Badge tone="amber">Not yet passed</Badge>}
      {estimate && <Badge tone="violet">Estimate</Badge>}
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">{children}</div>;
}

export function fmtDate(d: Date | string | null | undefined, withTime = false) {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleString("en-GB", withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" });
}

/** Passport-style student photo (served via the permission-checked file route) or an initial placeholder. */
export function StudentPhoto({ id, name, hasPhoto, size = 88 }: { id: string; name: string; hasPhoto: boolean; size?: number }) {
  const style = { width: size, height: Math.round(size * 1.2) };
  return hasPhoto
    ? <img src={`/api/files/photo/${id}`} alt={`${name} photo`} style={style} className="rounded-lg border-2 border-amber-400 object-cover shadow" />
    : <div style={style} className="flex items-center justify-center rounded-lg border-2 border-amber-400 bg-blue-50 text-3xl font-bold text-brand shadow">{name.charAt(0)}</div>;
}

export function genderLabel(g: string | null | undefined) {
  return g === "MALE" ? "Male" : g === "FEMALE" ? "Female" : "Prefer not to say";
}

export function fmtPct(n: number | null | undefined) {
  return n === null || n === undefined ? "—" : `${Math.round(n * 10) / 10}%`;
}

export function fmtDuration(sec: number | null | undefined) {
  if (!sec) return "—";
  const m = Math.floor(sec / 60), s = sec % 60;
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m ${s}s`;
}
