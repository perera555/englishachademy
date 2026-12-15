import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import { canStaffAccessStudent, requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { AttemptReview } from "@/components/attempt-review";
import { PassBadge, fmtDate, fmtDuration, fmtPct } from "@/components/ui";
import { addFeedback, regradeAnswer } from "@/app/actions/admin";

export const instant = false;

export default async function StaffAttempt({ params }: PageProps<"/admin/attempts/[id]">) {
  const { id } = await params;
  const staff = await requireRole("ADMIN", "TEACHER");
  const a = await db.assessmentAttempt.findUnique({ where: { id }, include: { answers: { orderBy: { order: "asc" } }, student: { include: { user: true } }, skillScores: true } });
  if (!a) notFound();
  if (!(await canStaffAccessStudent(staff, a.studentId))) forbidden();
  return (
    <div className="space-y-5">
      <Link href={`/admin/students/${a.studentId}`} className="text-sm text-brand">← {a.student.user.fullName} ({a.student.studentCode})</Link>
      <section className="card">
        <h1 className="h1">{a.assessmentTitle} – attempt #{a.attemptNo}</h1>
        <p className="muted">Examination ID {a.id} · {a.assessmentType} · {a.levelName ?? ""} · {fmtDate(a.startedAt, true)} → {fmtDate(a.completedAt, true)} ({fmtDuration(a.timeTakenSec)})</p>
        <p className="mt-2">Score <b>{fmtPct(a.percentage)}</b> ({a.marksAwarded}/{a.totalMarks}) · ✓ {a.correctCount} ✗ {a.incorrectCount} – {a.unansweredCount} <PassBadge passed={a.passed} estimate={a.containsEstimate} /></p>
        <p className="mt-1 text-sm text-slate-600">Skills: {a.skillScores.filter((s) => !s.subskill).map((s) => `${s.skill.toLowerCase()} ${s.percentage}%${s.isEstimate ? " (est.)" : ""}`).join(" · ")}</p>
        <form action={addFeedback.bind(null, a.studentId)} className="mt-3 flex gap-2">
          <input type="hidden" name="targetType" value="ATTEMPT" /><input type="hidden" name="targetId" value={a.id} />
          <input name="comment" className="input" placeholder="Feedback on this examination (visible to the student)" required /><button className="btn">Send</button>
        </form>
      </section>
      <section className="card">
        <h2 className="h2 mb-3">Answers {a.containsEstimate && <span className="text-sm font-normal text-violet-700">– confirm or adjust AI-estimated marks</span>}</h2>
        <AttemptReview answers={a.answers} showRecordings regrade={(ans) => ans.evaluatedBy === "AUTO" ? null : (
          <form action={regradeAnswer.bind(null, ans.id)} className="mt-2 flex flex-wrap items-center gap-2 rounded bg-slate-50 p-2">
            <label className="text-xs">Marks (max {ans.maxMarks})</label>
            <input name="marks" type="number" step="0.5" min={0} max={ans.maxMarks} defaultValue={ans.marksAwarded} className="input w-24" />
            <input name="feedback" className="input flex-1" defaultValue={ans.evaluatedBy === "TEACHER" ? ans.feedback ?? "" : ""} placeholder="Teacher feedback" />
            <button className="btn btn-sm">{ans.evaluatedBy === "TEACHER" ? "Update" : "Confirm marks"}</button>
          </form>
        )} />
      </section>
    </div>
  );
}
