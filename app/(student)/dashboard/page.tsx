import Link from "next/link";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { nextRecommendedSessions, getCourseTree } from "@/lib/learning";
import { improvementPlan, skillLabel, CORE_SKILLS } from "@/lib/analytics";
import { Badge, Empty, PassBadge, ProgressBar, Stat, fmtDate, fmtPct } from "@/components/ui";

export const instant = false;
export const metadata = { title: "Dashboard" };

export default async function Dashboard({ searchParams }: PageProps<"/dashboard">) {
  const { welcome } = await searchParams;
  const { user, student } = await requireStudent();
  const [enrollments, attempts, next, plan, certificates] = await Promise.all([
    db.enrollment.findMany({ where: { studentId: student.id }, include: { course: { include: { level: true } } }, orderBy: { enrolledAt: "asc" } }),
    db.assessmentAttempt.findMany({ where: { studentId: student.id, status: { not: "IN_PROGRESS" } }, orderBy: { completedAt: "desc" }, take: 5 }),
    nextRecommendedSessions(student.id, 3),
    improvementPlan(student.id),
    db.certificate.count({ where: { studentId: student.id, status: "ISSUED" } }),
  ]);
  const trees = await Promise.all(enrollments.map((e) => getCourseTree(student.id, e.courseId)));
  const avg = attempts.length ? attempts.reduce((s, a) => s + (a.percentage ?? 0), 0) / attempts.length : null;

  return (
    <div className="space-y-6">
      {welcome && (
        <div className="card border-emerald-200 bg-emerald-50">
          <p className="font-semibold text-emerald-800">Welcome to English Master Academy, {user.fullName}! 🎉</p>
          <p className="text-sm text-emerald-700">Your permanent Student ID is <b>{student.studentCode}</b>. Start with Pre-English – no English knowledge needed.</p>
        </div>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h1">Hello, {user.fullName.split(" ")[0]}</h1>
          <p className="muted">Student ID <span className="font-mono font-semibold text-slate-800">{student.studentCode}</span> · Level: <b>{student.currentLevel?.name ?? "—"}</b></p>
        </div>
        <Link className="btn" href={next[0] ? `/learn/${next[0].id}` : "/courses"}>{next[0] ? "Continue learning" : "Choose a course"}</Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Stat label="Sessions completed" value={plan.completedSessions} />
        <Stat label="Examinations taken" value={attempts.length ? `${attempts.length}+` : 0} hint="latest 5 shown below" />
        <Stat label="Average (recent)" value={fmtPct(avg)} />
        <Stat label="Certificates" value={certificates} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <h2 className="h2 mb-3">My courses</h2>
          {trees.length === 0 ? <Empty>You have not enrolled yet. <Link className="font-semibold text-brand" href="/courses">Browse courses →</Link></Empty> : (
            <ul className="space-y-4">
              {trees.map((t) => (
                <li key={t.course.id}>
                  <div className="mb-1 flex justify-between text-sm">
                    <Link className="font-semibold hover:text-brand" href={`/courses/${t.course.slug}`}>{t.course.title}</Link>
                    <span className="text-slate-500">{t.done}/{t.total} sessions</span>
                  </div>
                  <ProgressBar value={t.percent} />
                </li>
              ))}
            </ul>
          )}
          <h3 className="mt-6 mb-2 font-semibold">Next recommended sessions</h3>
          {next.length === 0 ? <p className="muted">Nothing pending – great job, or enrol in a course.</p> : (
            <ul className="divide-y divide-slate-100">
              {next.map((n) => (
                <li key={n.id} className="flex items-center justify-between py-2 text-sm">
                  <span><span className="text-slate-400">{n.courseTitle} › {n.moduleTitle} ›</span> Session {String(n.number).padStart(2, "0")}: <b>{n.title}</b></span>
                  <Link className="btn-outline btn-sm" href={`/learn/${n.id}`}>{n.status === "IN_PROGRESS" ? "Resume" : "Start"}</Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h2 className="h2 mb-3">My four skills</h2>
          <ul className="space-y-3">
            {plan.skills.filter((s) => CORE_SKILLS.includes(s.skill)).map((s) => (
              <li key={s.skill}>
                <div className="mb-1 flex justify-between text-sm"><span>{skillLabel(s.skill)}</span><span className="text-slate-500">{fmtPct(s.average)}</span></div>
                <ProgressBar value={s.average ?? 0} />
              </li>
            ))}
          </ul>
          {plan.weak.length > 0 && (
            <div className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
              Focus area: <b>{skillLabel(plan.weak[0].skill)}</b>. <Link className="font-semibold underline" href="/plan">See your plan →</Link>
            </div>
          )}
          {plan.assigned.length > 0 && <p className="mt-3 text-sm"><Badge tone="blue">{plan.assigned.length}</Badge> practice task(s) waiting in <Link className="text-brand" href="/plan">your plan</Link>.</p>}
        </section>
      </div>

      <section className="card">
        <div className="mb-3 flex items-center justify-between"><h2 className="h2">Recent examination results</h2><Link className="text-sm text-brand" href="/exams/results">All results →</Link></div>
        {attempts.length === 0 ? <Empty>No examinations yet. Your first session quiz is waiting!</Empty> : (
          <table className="table">
            <thead><tr><th>Date</th><th>Examination</th><th>Attempt</th><th>Score</th><th>Result</th><th /></tr></thead>
            <tbody>
              {attempts.map((a) => (
                <tr key={a.id}>
                  <td>{fmtDate(a.completedAt)}</td><td>{a.assessmentTitle}</td><td>#{a.attemptNo}</td><td>{fmtPct(a.percentage)}</td>
                  <td><PassBadge passed={a.passed} estimate={a.containsEstimate} /></td>
                  <td><Link className="text-brand" href={`/exams/result/${a.id}`}>Review</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
