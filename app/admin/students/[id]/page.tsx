import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import { canStaffAccessStudent, requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { getCourseTree } from "@/lib/learning";
import { improvementPlan, skillLabel, CORE_SKILLS } from "@/lib/analytics";
import { TYPE_LABELS } from "@/lib/exams";
import { ActivityLog } from "@/components/activity-log";
import { Badge, PassBadge, ProgressBar, fmtDate, fmtPct } from "@/components/ui";
import { addFeedback, assignPractice, createHomework, generateStudentReport, updateStudentAccount } from "@/app/actions/admin";

export const instant = false;

export default async function StudentRecord({ params }: PageProps<"/admin/students/[id]">) {
  const { id } = await params;
  const staff = await requireRole("ADMIN", "TEACHER");
  const st = await db.studentProfile.findUnique({ where: { id }, include: { user: true, currentLevel: true, enrollments: { include: { course: true } } } });
  if (!st) notFound();
  if (!(await canStaffAccessStudent(staff, id))) forbidden();
  const [trees, attempts, submissions, feedback, plan, levels, reports, certs, sessions, assessments, attendance] = await Promise.all([
    Promise.all(st.enrollments.map((e) => getCourseTree(id, e.courseId))),
    db.assessmentAttempt.findMany({ where: { studentId: id, status: { not: "IN_PROGRESS" } }, orderBy: { completedAt: "desc" }, take: 30 }),
    db.sessionActivity.findMany({ where: { studentId: id, type: { in: ["WRITING_SUBMISSION", "SPEAKING_ACTIVITY"] } }, orderBy: { createdAt: "desc" }, take: 20, include: { session: { select: { title: true, number: true } } } }),
    db.teacherFeedback.findMany({ where: { studentId: id }, orderBy: { createdAt: "desc" }, include: { author: { select: { fullName: true } } } }),
    improvementPlan(id),
    db.level.findMany({ orderBy: { order: "asc" } }),
    db.progressReport.findMany({ where: { studentId: id }, orderBy: { createdAt: "desc" }, take: 10 }),
    db.certificate.findMany({ where: { studentId: id } }),
    db.learningSession.findMany({ where: { module: { courseId: { in: st.enrollments.map((e) => e.courseId) } } }, select: { id: true, title: true, number: true, module: { select: { title: true } } }, orderBy: [{ module: { order: "asc" } }, { number: "asc" }] }),
    db.assessment.findMany({ where: { published: true, OR: [{ levelId: st.currentLevelId }, { type: "DAILY" }] }, select: { id: true, title: true }, take: 80 }),
    db.attendance.findMany({ where: { studentId: id }, select: { status: true } }),
  ]);
  const isAdmin = staff.role === "ADMIN";

  return (
    <div className="space-y-5">
      <Link href="/admin/students" className="text-sm text-brand">← Students</Link>
      <section className="card flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="h1">{st.user.fullName}</h1>
          <p className="muted"><span className="font-mono font-semibold text-slate-800">{st.studentCode}</span> · {st.user.email} · {st.contactNumber ?? "no phone"} · {st.country ?? "—"}</p>
          <p className="muted">Registered {fmtDate(st.registrationDate)} · Level <b>{st.currentLevel?.name}</b> · Last active {fmtDate(st.lastActiveAt, true)}</p>
          <div className="mt-2 flex gap-2"><Badge tone={st.accountStatus === "ACTIVE" ? "green" : "red"}>{st.accountStatus}</Badge><Badge tone="green">Free access</Badge>
            {attendance.length > 0 && <Badge>Attendance {attendance.filter((a) => a.status !== "ABSENT").length}/{attendance.length}</Badge>}</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link className="btn-outline" href={`/admin/students/${id}/results`}>Result sheet</Link>
          <form action={generateStudentReport.bind(null, id)} className="flex gap-1">
            <select name="kind" className="input w-auto"><option value="WEEKLY">Weekly</option><option value="MONTHLY">Monthly</option><option value="COURSE">Course</option></select>
            <button className="btn">Generate report</button>
          </form>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <h2 className="h2 mb-3">Session completion</h2>
          {trees.length === 0 && <p className="muted">Not enrolled in any course.</p>}
          {trees.map((t) => (
            <div key={t.course.id} className="mb-4">
              <div className="mb-1 flex justify-between text-sm"><b>{t.course.title}</b><span>{t.done}/{t.total}</span></div>
              <ProgressBar value={t.percent} />
              <div className="mt-2 flex flex-wrap gap-1">{t.modules.flatMap((m) => m.sessions).map((s) => (
                <span key={s.id} title={`${s.title} – ${s.status}${s.bestScore !== null ? ` – best ${s.bestScore}%` : ""}`}
                  className={`h-5 w-5 rounded text-center text-[10px] leading-5 ${s.status === "COMPLETED" ? "bg-emerald-500 text-white" : s.status === "IN_PROGRESS" ? "bg-blue-200" : "bg-slate-100"}`}>{s.number}</span>
              ))}</div>
            </div>
          ))}
        </section>
        <section className="card">
          <h2 className="h2 mb-3">Skills (60 days)</h2>
          {plan.skills.filter((s) => s.average !== null).map((s) => (
            <div key={s.skill} className="mb-2"><div className="flex justify-between text-sm"><span>{skillLabel(s.skill)}</span><span className={(s.average ?? 0) < 60 ? "text-rose-600" : ""}>{fmtPct(s.average)}</span></div><ProgressBar value={s.average ?? 0} /></div>
          ))}
          {plan.skills.every((s) => s.average === null) && <p className="muted">No scores yet.</p>}
          {plan.weak.length > 0 && <p className="mt-2 text-sm text-amber-700">Weak: {plan.weak.map((w) => skillLabel(w.skill)).join(", ")}</p>}
          {!plan.skills.some((s) => CORE_SKILLS.includes(s.skill) && s.average !== null) && <p className="muted mt-2 text-xs">Four-skill data appears after exams.</p>}
        </section>
      </div>

      <section className="card overflow-x-auto">
        <h2 className="h2 mb-3">Examination results</h2>
        <table className="table">
          <thead><tr><th>Date</th><th>Examination</th><th>Type</th><th>#</th><th>Score</th><th>Result</th><th /></tr></thead>
          <tbody>{attempts.map((a) => (
            <tr key={a.id}><td>{fmtDate(a.completedAt)}</td><td>{a.assessmentTitle}</td><td>{TYPE_LABELS[a.assessmentType]}</td><td>{a.attemptNo}</td><td>{fmtPct(a.percentage)}</td>
              <td><PassBadge passed={a.passed} estimate={a.containsEstimate} />{a.status === "PENDING_REVIEW" && <Badge tone="amber">Review</Badge>}</td>
              <td><Link className="text-brand" href={`/admin/attempts/${a.id}`}>Open</Link></td></tr>))}</tbody>
        </table>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section>
          <h2 className="h2 mb-2">Writing & speaking submissions</h2>
          <ActivityLog items={submissions} />
        </section>
        <div className="space-y-5">
          <section className="card">
            <h2 className="h2 mb-2">Teacher feedback</h2>
            <form action={addFeedback.bind(null, id)} className="space-y-2">
              <select name="skill" className="input"><option value="">General</option>{["LISTENING", "SPEAKING", "READING", "WRITING", "GRAMMAR", "VOCABULARY", "PRONUNCIATION"].map((s) => <option key={s} value={s}>{skillLabel(s)}</option>)}</select>
              <textarea name="comment" className="input" rows={3} placeholder="Encouraging, specific feedback…" required />
              <button className="btn btn-sm">Add feedback</button>
            </form>
            <ul className="mt-3 space-y-2 text-sm">{feedback.map((f) => <li key={f.id}><span className="text-xs text-slate-500">{fmtDate(f.createdAt)} · {f.author.fullName}{f.skill ? ` · ${skillLabel(f.skill)}` : ""}</span><br />{f.comment}</li>)}</ul>
          </section>
          <section className="card">
            <h2 className="h2 mb-2">Assign extra exercises / revision</h2>
            <form action={assignPractice.bind(null, id)} className="space-y-2">
              <input name="title" className="input" placeholder="Title, e.g. Revise WH questions" required />
              <input name="reason" className="input" placeholder="Why (shown to the student)" />
              <select name="sessionId" className="input"><option value="">— Revision session (optional) —</option>{sessions.map((s) => <option key={s.id} value={s.id}>{s.module.title} · S{s.number} {s.title}</option>)}</select>
              <select name="assessmentId" className="input"><option value="">— Test (optional) —</option>{assessments.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}</select>
              <button className="btn btn-sm">Assign</button>
            </form>
            {plan.assigned.length > 0 && <p className="mt-2 text-xs text-slate-500">Open tasks: {plan.assigned.map((p) => p.title).join(" · ")}</p>}
          </section>
          <section className="card">
            <h2 className="h2 mb-2">Individual homework</h2>
            <form action={createHomework} className="space-y-2">
              <input type="hidden" name="studentId" value={id} />
              <input name="title" className="input" placeholder="Homework title" required />
              <textarea name="instructions" className="input" rows={2} placeholder="Instructions" required />
              <div className="flex gap-2"><input name="dueAt" type="date" className="input" /><select name="skill" className="input"><option value="">Skill</option>{["LISTENING", "SPEAKING", "READING", "WRITING"].map((s) => <option key={s} value={s}>{skillLabel(s)}</option>)}</select></div>
              <button className="btn btn-sm">Assign homework</button>
            </form>
          </section>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card">
          <h2 className="h2 mb-2">Reports & certificates</h2>
          <ul className="text-sm">{reports.map((r) => <li key={r.id}><Link className="text-brand" href={`/admin/reports/${r.id}`}>{r.reportNo}</Link> · {r.kind} · {fmtDate(r.createdAt)}</li>)}</ul>
          <ul className="mt-2 text-sm">{certs.map((c) => <li key={c.id}>🏅 {c.certificateNo} · {c.courseTitle} · <a className="text-brand" href={`/api/certificates/${c.id}/pdf`}>PDF</a> {c.status === "REVOKED" && <Badge tone="red">Revoked</Badge>}</li>)}</ul>
        </section>
        {isAdmin && (
          <section className="card">
            <h2 className="h2 mb-2">Account (admin)</h2>
            <form action={updateStudentAccount.bind(null, id)} className="grid grid-cols-2 gap-2">
              <select name="accountStatus" defaultValue={st.accountStatus} className="input">{["ACTIVE", "SUSPENDED", "DEACTIVATED"].map((v) => <option key={v}>{v}</option>)}</select>
              <select name="currentLevelId" defaultValue={st.currentLevelId ?? ""} className="input">{levels.map((l) => <option key={l.id} value={l.id}>{l.order}. {l.name}</option>)}</select>
              <input name="programme" defaultValue={st.programme ?? ""} className="input" placeholder="Programme" />
              <button className="btn btn-sm col-span-2">Save account</button>
            </form>
          </section>
        )}
      </div>
    </div>
  );
}
