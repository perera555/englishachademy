import Link from "next/link";
import type { ResultSheet } from "@/lib/result-sheet";
import { skillLabel } from "@/lib/analytics";
import { TYPE_LABELS } from "@/lib/exams";
import { Badge, fmtDate, fmtDuration, fmtPct, genderLabel, ProgressBar, StudentPhoto } from "./ui";
import { Letterhead } from "./logo";

export function ResultSheetView({ sheet, reviewBase }: { sheet: ResultSheet; reviewBase?: string }) {
  const s = sheet.summary;
  return (
    <div className="space-y-5">
      <section className="card">
        <Letterhead title="Zero-to-Hero Academic Result Sheet" />
        <div className="flex flex-wrap justify-between gap-3">
          <div className="flex items-center gap-4">
            <StudentPhoto id={sheet.student.id} name={sheet.student.name} hasPhoto={sheet.student.hasPhoto} />
            <div>
              <h1 className="h1 mt-1">{sheet.student.name}</h1>
              <p className="muted">Student ID <b className="font-mono text-slate-800">{sheet.student.code}</b> · {genderLabel(sheet.student.gender)}</p>
              <p className="muted">Current level: <b>{sheet.student.level}</b> · Registered {fmtDate(sheet.student.registrationDate)}</p>
            </div>
          </div>
          <div className="text-right text-xs text-slate-500">Generated {fmtDate(sheet.generatedAt, true)}</div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 text-center sm:grid-cols-6">
          {[["Exam attempts", s.totalAttempts], ["Different exams", s.distinctExams], ["Exams passed", s.passed], ["Average score", fmtPct(s.average)], ["Sessions completed", s.sessionsCompleted], ["Certificates", s.certificates]].map(([k, v]) => (
            <div key={String(k)} className="rounded-lg bg-slate-50 p-2"><div className="text-lg font-bold">{v}</div><div className="text-xs text-slate-500">{k}</div></div>
          ))}
        </div>
      </section>

      {sheet.levels.map((l) => (
        <section key={l.level} className="card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="h2">Level {l.order}: {l.level}</h2>
            <span className="flex gap-2">
              <Badge tone={l.status === "Passed" ? "green" : l.status === "In progress" ? "blue" : "slate"}>{l.status}</Badge>
              {l.average !== null && <Badge tone="violet">Avg best {fmtPct(l.average)}</Badge>}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500">Sessions {l.sessionsDone}/{l.sessionsTotal} · {l.totalAttempts} exam attempt(s)</div>
          <ProgressBar value={l.sessionsTotal ? (l.sessionsDone / l.sessionsTotal) * 100 : 0} className="mt-1" />
          {l.skills.length > 0 && <p className="mt-2 text-xs text-slate-600">Skills: {l.skills.map((x) => `${skillLabel(x.skill)} ${x.average}%`).join(" · ")}</p>}
          {l.certificates.map((c) => <p key={c.no} className="mt-1 text-xs text-emerald-700">🏅 Certificate {c.no} – {c.course} ({c.score}%)</p>)}
          {l.exams.length === 0 ? <p className="muted mt-3">No examinations taken at this level yet.</p> : (
            <div className="mt-3 overflow-x-auto">
              <table className="table">
                <thead><tr><th>Examination</th><th>Attempt</th><th>Date</th><th>✓ / ✗ / –</th><th>Marks</th><th>Score</th><th>Time</th><th>Result</th></tr></thead>
                <tbody>
                  {l.exams.map((e) => e.attempts.map((a, i) => (
                    <tr key={a.id} className={i === 0 ? "border-t-2 border-slate-200" : ""}>
                      {i === 0 && (
                        <td rowSpan={e.attempts.length} className="font-medium">
                          {e.title}<div className="text-xs font-normal text-slate-500">{TYPE_LABELS[e.type]} · pass {e.passMark}%</div>
                          <div className="text-xs font-normal">Best <b>{fmtPct(e.best)}</b>{e.improvement !== null && <span className={e.improvement >= 0 ? " text-emerald-600" : " text-rose-600"}> · {e.improvement >= 0 ? "▲" : "▼"} {Math.abs(e.improvement)} since #1</span>}</div>
                        </td>
                      )}
                      <td>{reviewBase ? <Link className="text-brand" href={`${reviewBase}/${a.id}`}>#{a.attemptNo}</Link> : `#${a.attemptNo}`}</td>
                      <td>{fmtDate(a.date)}</td>
                      <td>{a.correct} / {a.incorrect} / {a.unanswered}</td>
                      <td>{a.marks}</td>
                      <td className="font-semibold">{fmtPct(a.percentage)}{a.band !== null && <div className="text-xs font-normal">Band ≈ {a.band}</div>}{a.pte !== null && <div className="text-xs font-normal">PTE ≈ {a.pte}</div>}</td>
                      <td>{fmtDuration(a.timeTakenSec)}</td>
                      <td>{a.passed ? <Badge tone="green">Pass</Badge> : <Badge tone="amber">Not yet</Badge>}{a.estimate && <Badge tone="violet">Est.</Badge>}</td>
                    </tr>
                  )))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ))}
      <p className="text-xs text-slate-500">Speaking/writing marks marked “Est.” and IELTS/PTE bands are AI estimates, not official examiner scores.</p>
    </div>
  );
}
