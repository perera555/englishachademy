import type { ReportData } from "@/lib/analytics";
import { skillLabel } from "@/lib/analytics";
import { TYPE_LABELS } from "@/lib/exams";
import { LineChart, SkillBars } from "./charts";
import { Badge, fmtDate, fmtPct, genderLabel, StudentPhoto } from "./ui";
import { Letterhead } from "./logo";

export function ReportView({ data, reportNo }: { data: ReportData; reportNo: string }) {
  const a = data.academic;
  const imp = (n: number | null) => n === null ? "—" : <span className={n >= 0 ? "text-emerald-600" : "text-rose-600"}>{n >= 0 ? "▲" : "▼"} {Math.abs(n)}</span>;
  return (
    <div className="space-y-5">
      <section className="card">
        <Letterhead title={`${data.kind.toLowerCase()} student progress report`} />
        <div className="flex flex-wrap justify-between gap-2">
          <div className="flex items-center gap-4">
            {data.student.id && <StudentPhoto id={data.student.id} name={data.student.name} hasPhoto={!!data.student.hasPhoto} size={72} />}
            <div><h1 className="h1 mt-1">{data.student.name}</h1><p className="muted">{genderLabel(data.student.gender)}</p></div>
          </div>
          <div className="text-right text-xs text-slate-500">Report {reportNo}<br />Generated {fmtDate(data.generatedAt, true)}</div>
        </div>
        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
          <div><dt className="text-xs text-slate-500">Student ID</dt><dd className="font-mono font-semibold">{data.student.code}</dd></div>
          <div><dt className="text-xs text-slate-500">Registration date</dt><dd>{fmtDate(data.student.registrationDate)}</dd></div>
          <div><dt className="text-xs text-slate-500">Current level</dt><dd>{data.student.level}</dd></div>
          <div className="sm:col-span-2"><dt className="text-xs text-slate-500">Course(s)</dt><dd>{data.student.courses.join(", ") || "—"}</dd></div>
          <div><dt className="text-xs text-slate-500">Report period</dt><dd>{fmtDate(data.period.from)} – {fmtDate(data.period.to)}</dd></div>
        </dl>
      </section>

      <section className="card">
        <h2 className="h2 mb-3">Academic performance</h2>
        <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          {([
            ["Total lessons (sessions)", a.totalLessons], ["Completed lessons", a.completedLessons], ["Pending lessons", a.pendingLessons],
            ["Completed this period", a.completedSessionsInPeriod], ["Exercises", a.totalExercises], ["Examinations", a.totalExams],
            ["Average score", fmtPct(a.averageScore)], ["Highest score", fmtPct(a.highestScore)], ["Latest score", fmtPct(a.latestScore)],
            ["Pass rate", a.passRate === null ? "—" : `${a.passRate}%`], ["Not yet passed", a.failedAssessments], ["Improvement", imp(a.improvement)],
          ] as [string, React.ReactNode][]).map(([k, v]) => (
            <div key={k} className="rounded-lg bg-slate-50 p-2"><div className="text-xs text-slate-500">{k}</div><div className="font-semibold">{v}</div></div>
          ))}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card">
          <h2 className="h2 mb-3">Four-skill performance</h2>
          <SkillBars rows={data.skills.map((s) => ({ label: skillLabel(s.skill), current: s.current, previous: s.previous }))} />
          <table className="table mt-3">
            <thead><tr><th>Skill</th><th>Current</th><th>Previous</th><th>Change</th><th>Weak areas</th></tr></thead>
            <tbody>{data.skills.map((s) => (
              <tr key={s.skill}><td>{skillLabel(s.skill)}</td><td>{fmtPct(s.current)}</td><td>{fmtPct(s.previous)}</td><td>{imp(s.improvement)}</td><td className="text-xs">{s.weakAreas.join(", ") || "—"}</td></tr>
            ))}</tbody>
          </table>
        </section>
        <section className="card">
          <h2 className="h2 mb-3">Additional performance</h2>
          <SkillBars rows={data.additional.skills.map((s) => ({ label: skillLabel(s.skill), current: s.current, previous: s.previous }))} />
          <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
            <div><dt className="text-xs text-slate-500">Learning time</dt><dd>{data.additional.learningMinutes} min</dd></div>
            <div><dt className="text-xs text-slate-500">Consistency</dt><dd>{data.additional.consistency}% ({data.additional.activeDays}/{data.additional.periodDays} days active)</dd></div>
            <div><dt className="text-xs text-slate-500">Classroom attendance</dt><dd>{data.additional.attendance ? `${data.additional.attendance.present}/${data.additional.attendance.total} classes` : "Self-paced (no classes)"}</dd></div>
            <div><dt className="text-xs text-slate-500">Skill activities</dt><dd className="text-xs">🎧 {data.additional.activityCounts.listening} · 🗣️ {data.additional.activityCounts.speaking} · 📖 {data.additional.activityCounts.reading} · ✍️ {data.additional.activityCounts.writing}</dd></div>
          </dl>
        </section>
      </div>

      <section className="card"><h2 className="h2 mb-2">Progress chart – examination scores</h2><LineChart points={data.examTrend.map((e) => ({ label: e.title, value: e.percentage }))} passMark={70} /></section>

      <section className="card overflow-x-auto">
        <h2 className="h2 mb-2">Examination history</h2>
        {data.examHistory.length === 0 ? <p className="muted">No examinations in this period.</p> : (
          <table className="table">
            <thead><tr><th>Date</th><th>Examination</th><th>Type</th><th>Attempt</th><th>Score</th><th>Result</th></tr></thead>
            <tbody>{data.examHistory.map((e, i) => (
              <tr key={i}><td>{fmtDate(e.date)}</td><td>{e.title}</td><td>{TYPE_LABELS[e.type]}</td><td>#{e.attemptNo}</td><td>{fmtPct(e.percentage)}</td>
                <td>{e.passed ? <Badge tone="green">Pass</Badge> : <Badge tone="amber">Not yet</Badge>}{e.estimate && <Badge tone="violet">Est.</Badge>}</td></tr>
            ))}</tbody>
          </table>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card">
          <h2 className="h2 mb-2">AI learning recommendations</h2>
          {data.recommendations.length === 0 ? <p className="text-sm">Great balance across skills{data.strengths.length ? ` – strengths: ${data.strengths.map(skillLabel).join(", ")}` : ""}. Keep practising daily.</p> : (
            <ul className="space-y-2 text-sm">{data.recommendations.map((r) => <li key={r.skill}><b>{skillLabel(r.skill)}</b> ({fmtPct(r.average)}): {r.steps.join("; ")}.</li>)}</ul>
          )}
          <h3 className="mt-3 font-semibold">Next recommended sessions</h3>
          <ul className="list-disc pl-5 text-sm">{data.nextSessions.length ? data.nextSessions.map((n) => <li key={n}>{n}</li>) : <li>All current sessions completed.</li>}</ul>
          <h3 className="mt-3 font-semibold">Recommended revision</h3>
          <ul className="list-disc pl-5 text-sm">{data.revision.length ? data.revision.map((n) => <li key={n}>{n}</li>) : <li>None outstanding.</li>}</ul>
        </section>
        <section className="card">
          <h2 className="h2 mb-2">Teacher comments</h2>
          {data.teacherComments.length === 0 ? <p className="muted">No teacher comments in this period.</p> : data.teacherComments.map((c, i) => (
            <p key={i} className="mb-2 text-sm"><span className="text-xs text-slate-500">{fmtDate(c.date)} · {c.author}{c.skill ? ` · ${skillLabel(c.skill)}` : ""}</span><br />{c.comment}</p>
          ))}
        </section>
      </div>
      <p className="text-xs text-slate-500">Speaking and writing scores marked “Est.” are AI estimates, not official examiner scores.</p>
    </div>
  );
}
