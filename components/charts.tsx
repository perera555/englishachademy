// Dependency-free SVG charts (server-renderable, print-friendly).

export function LineChart({ points, height = 180, passMark }: { points: { label: string; value: number }[]; height?: number; passMark?: number }) {
  const w = 600, h = height, pad = 32;
  if (points.length === 0) return <div className="muted">No examination results in this period yet.</div>;
  const x = (i: number) => pad + (points.length === 1 ? (w - 2 * pad) / 2 : (i * (w - 2 * pad)) / (points.length - 1));
  const y = (v: number) => h - pad - (v / 100) * (h - 2 * pad);
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.value)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Score trend">
      {[0, 25, 50, 75, 100].map((t) => (
        <g key={t}>
          <line x1={pad} x2={w - pad} y1={y(t)} y2={y(t)} stroke="#e2e8f0" />
          <text x={4} y={y(t) + 4} fontSize="10" fill="#64748b">{t}</text>
        </g>
      ))}
      {passMark !== undefined && <line x1={pad} x2={w - pad} y1={y(passMark)} y2={y(passMark)} stroke="#f59e0b" strokeDasharray="4 4" />}
      <path d={d} fill="none" stroke="#1d4ed8" strokeWidth="2.5" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(p.value)} r="4" fill="#1d4ed8"><title>{`${p.label}: ${p.value}%`}</title></circle>
        </g>
      ))}
    </svg>
  );
}

export function SkillBars({ rows }: { rows: { label: string; current: number | null; previous: number | null }[] }) {
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="mb-1 flex justify-between text-xs">
            <span className="font-semibold text-slate-700">{r.label}</span>
            <span className="text-slate-500">
              {r.current === null ? "no data" : `${r.current}%`}
              {r.previous !== null && r.current !== null && (
                <span className={r.current >= r.previous ? "ml-2 text-emerald-600" : "ml-2 text-rose-600"}>
                  {r.current >= r.previous ? "▲" : "▼"} {Math.abs(Math.round((r.current - r.previous) * 10) / 10)}
                </span>
              )}
            </span>
          </div>
          <div className="relative h-3 rounded-full bg-slate-100">
            {r.previous !== null && <div className="absolute inset-y-0 left-0 rounded-full bg-slate-300" style={{ width: `${r.previous}%` }} />}
            {r.current !== null && <div className="absolute inset-y-0 left-0 rounded-full bg-brand/80" style={{ width: `${r.current}%`, height: "60%", top: "20%" }} />}
          </div>
        </div>
      ))}
      <div className="flex gap-4 text-xs text-slate-500">
        <span><span className="mr-1 inline-block h-2 w-3 rounded bg-brand/80" />Current period</span>
        <span><span className="mr-1 inline-block h-2 w-3 rounded bg-slate-300" />Previous period</span>
      </div>
    </div>
  );
}
