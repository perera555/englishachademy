import type { ChartSpec } from "@/lib/content-types";

const COLORS = ["#1d4ed8", "#f59e0b", "#10b981", "#8b5cf6", "#ef4444", "#0ea5e9"];

/** Renders bar / line / pie charts and tables for graph-description writing tasks. Hook-free (server or client). */
export function DataChart({ chart }: { chart: ChartSpec }) {
  const unit = chart.unit ?? "";
  return (
    <figure className="rounded-xl border border-slate-200 bg-white p-3">
      <figcaption className="mb-2 text-center text-sm font-semibold text-slate-700">{chart.title}</figcaption>
      {chart.type === "table" ? <Table chart={chart} /> : chart.type === "pie" ? <Pie chart={chart} /> : <XY chart={chart} />}
      {chart.type !== "table" && chart.series.length > 1 && (
        <div className="mt-2 flex flex-wrap justify-center gap-3 text-xs">{chart.series.map((s, i) => <span key={s.name}><span className="mr-1 inline-block h-2 w-3 rounded" style={{ background: COLORS[i % COLORS.length] }} />{s.name}</span>)}</div>
      )}
      {unit && chart.type !== "table" && <div className="mt-1 text-center text-[11px] text-slate-500">Unit: {unit}</div>}
    </figure>
  );
}

function XY({ chart }: { chart: ChartSpec }) {
  const W = 560, H = 240, L = 40, B = 36, T = 10, R = 10;
  const max = Math.max(1, ...chart.series.flatMap((s) => s.values));
  const nice = Math.ceil(max / 10 ** Math.floor(Math.log10(max))) * 10 ** Math.floor(Math.log10(max));
  const y = (v: number) => T + (H - T - B) * (1 - v / nice);
  const band = (W - L - R) / chart.labels.length;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={chart.title}>
      {[0, 0.25, 0.5, 0.75, 1].map((f) => (
        <g key={f}><line x1={L} x2={W - R} y1={y(nice * f)} y2={y(nice * f)} stroke="#e2e8f0" /><text x={L - 4} y={y(nice * f) + 3} fontSize="9" textAnchor="end" fill="#64748b">{Math.round(nice * f * 10) / 10}</text></g>
      ))}
      {chart.labels.map((l, i) => <text key={l} x={L + band * i + band / 2} y={H - B + 14} fontSize="9" textAnchor="middle" fill="#334155">{l}</text>)}
      {chart.type === "bar"
        ? chart.series.map((s, si) => s.values.map((v, i) => {
            const bw = (band * 0.75) / chart.series.length;
            return <rect key={`${si}-${i}`} x={L + band * i + band * 0.125 + bw * si} y={y(v)} width={bw - 2} height={H - B - y(v)} rx="2" fill={COLORS[si % COLORS.length]}><title>{`${s.name} ${chart.labels[i]}: ${v}`}</title></rect>;
          }))
        : chart.series.map((s, si) => (
            <g key={s.name}>
              <path d={s.values.map((v, i) => `${i ? "L" : "M"}${L + band * i + band / 2},${y(v)}`).join(" ")} fill="none" stroke={COLORS[si % COLORS.length]} strokeWidth="2.5" />
              {s.values.map((v, i) => <circle key={i} cx={L + band * i + band / 2} cy={y(v)} r="3" fill={COLORS[si % COLORS.length]}><title>{`${s.name} ${chart.labels[i]}: ${v}`}</title></circle>)}
            </g>
          ))}
    </svg>
  );
}

function Pie({ chart }: { chart: ChartSpec }) {
  const values = chart.series[0]?.values ?? [];
  const total = values.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  const cx = 110, cy = 110, r = 95;
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <svg viewBox="0 0 220 220" className="w-48" role="img" aria-label={chart.title}>
        {values.map((v, i) => {
          const a0 = (acc / total) * Math.PI * 2 - Math.PI / 2; acc += v;
          const a1 = (acc / total) * Math.PI * 2 - Math.PI / 2;
          const large = a1 - a0 > Math.PI ? 1 : 0;
          return <path key={i} d={`M${cx},${cy} L${cx + r * Math.cos(a0)},${cy + r * Math.sin(a0)} A${r},${r} 0 ${large} 1 ${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)} Z`} fill={COLORS[i % COLORS.length]} stroke="#fff" strokeWidth="2"><title>{`${chart.labels[i]}: ${v}`}</title></path>;
        })}
      </svg>
      <ul className="space-y-1 text-xs">{chart.labels.map((l, i) => <li key={l}><span className="mr-1 inline-block h-2 w-3 rounded" style={{ background: COLORS[i % COLORS.length] }} />{l}: <b>{values[i]}{chart.unit === "%" ? "%" : ""}</b></li>)}</ul>
    </div>
  );
}

function Table({ chart }: { chart: ChartSpec }) {
  return (
    <table className="table text-xs">
      <thead><tr><th />{chart.series.map((s) => <th key={s.name}>{s.name}</th>)}</tr></thead>
      <tbody>{chart.labels.map((l, i) => <tr key={l}><td className="font-semibold">{l}</td>{chart.series.map((s) => <td key={s.name}>{s.values[i]}{chart.unit ? ` ${chart.unit}` : ""}</td>)}</tr>)}</tbody>
    </table>
  );
}
