import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { TYPE_LABELS } from "@/lib/exams";
import { skillLabel } from "@/lib/analytics";
import { estimatedIeltsBand, estimatedPteScore } from "@/lib/grading";
import { Badge, PassBadge, Stat, fmtDate, fmtDuration, fmtPct } from "@/components/ui";
import { AttemptReview } from "@/components/attempt-review";
import { MistakeAnalysis } from "@/components/mistake-analysis";

export const instant = false;

export default async function ResultPage({ params }: PageProps<"/exams/result/[attemptId]">) {
  const { attemptId } = await params;
  const { student } = await requireStudent();
  const a = await db.assessmentAttempt.findFirst({
    where: { id: attemptId, studentId: student.id },
    include: { answers: { orderBy: { order: "asc" } }, skillScores: true, assessment: { select: { id: true, sessionId: true } } },
  });
  if (!a) notFound();
  if (a.status === "IN_PROGRESS") redirect(`/exams/attempt/${a.id}`);
  const practice = await db.assignedPractice.findMany({ where: { studentId: student.id, status: "ASSIGNED", createdAt: { gte: a.completedAt ?? a.startedAt } } });
  const feedback = await db.teacherFeedback.findMany({ where: { studentId: student.id, targetType: "ATTEMPT", targetId: a.id }, include: { author: { select: { fullName: true } } } });

  return (
    <div className="space-y-5">
      <Link href={`/exams/${a.assessment.id}`} className="text-sm text-brand">← Back to examination</Link>
      <section className="card">
        <div className="flex flex-wrap items-center gap-2"><Badge tone="blue">{TYPE_LABELS[a.assessmentType]}</Badge>{a.levelName && <Badge tone="violet">{a.levelName}</Badge>}<PassBadge passed={a.passed} estimate={a.containsEstimate} /></div>
        <h1 className="h1 mt-2">{a.assessmentTitle}</h1>
        <p className="muted">Student ID {student.studentCode} · Attempt #{a.attemptNo} · Examination ID {a.id}</p>
        <p className="mt-3 text-slate-700">{a.feedback}</p>
      </section>

      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Score" value={fmtPct(a.percentage)} hint={`pass mark ${a.passMark}%`} />
        <Stat label="Marks" value={`${Math.round(a.marksAwarded * 10) / 10}/${a.totalMarks}`} />
        <Stat label="Correct" value={a.correctCount} />
        <Stat label="Incorrect" value={a.incorrectCount} />
        <Stat label="Unanswered" value={a.unansweredCount} />
        <Stat label="Time taken" value={fmtDuration(a.timeTakenSec)} hint={`${fmtDate(a.startedAt, true)} → ${fmtDate(a.completedAt, true)}`} />
      </div>

      {a.assessmentType === "IELTS" && <div className="card border-blue-200 bg-blue-50 text-blue-900">Estimated IELTS band: <b className="text-2xl">{estimatedIeltsBand(a.percentage ?? 0)}</b> <span className="text-sm">(indicative estimate – not an official IELTS result)</span></div>}
      {a.assessmentType === "PTE" && <div className="card border-blue-200 bg-blue-50 text-blue-900">Estimated PTE score: <b className="text-2xl">{estimatedPteScore(a.percentage ?? 0)}</b>/90 <span className="text-sm">(indicative estimate – not an official Pearson score)</span></div>}

      <section className="card">
        <h2 className="h2 mb-3">Skill-wise scores</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {a.skillScores.filter((s) => !s.subskill).map((s) => (
            <div key={s.id} className="rounded-lg border border-slate-200 p-3">
              <div className="text-xs text-slate-500">{skillLabel(s.skill)}{s.isEstimate && " (estimate)"}</div>
              <div className="text-xl font-bold">{fmtPct(s.percentage)}</div>
            </div>
          ))}
        </div>
        {a.skillScores.some((s) => s.subskill) && (
          <p className="mt-3 text-sm text-slate-600">Detail: {a.skillScores.filter((s) => s.subskill).map((s) => `${skillLabel(s.skill)} – ${s.subskill}: ${s.percentage}%`).join(" · ")}</p>
        )}
      </section>

      {feedback.length > 0 && (
        <section className="card"><h2 className="h2 mb-2">Teacher feedback</h2>{feedback.map((f) => <p key={f.id} className="text-sm"><b>{f.author.fullName}:</b> {f.comment}</p>)}</section>
      )}
      {practice.length > 0 && (
        <section className="card border-amber-200 bg-amber-50">
          <h2 className="h2 mb-2">Your next steps 💪</h2>
          <ul className="space-y-1 text-sm">{practice.map((p) => <li key={p.id}>• <b>{p.title}</b> – {p.reason}</li>)}</ul>
          <Link className="btn mt-3" href="/plan">Open my improvement plan</Link>
        </section>
      )}

      <MistakeAnalysis answers={a.answers} practiceLinks={[
        ...(a.assessment.sessionId ? [{ href: `/learn/${a.assessment.sessionId}`, label: "?? Revise the lesson" }] : []),
        { href: `/exams/${a.assessment.id}`, label: "?? Retake this exam" },
        { href: "/plan", label: "?? My improvement plan" },
      ]} />

      <section className="card">
        <h2 className="h2 mb-3">Answer review</h2>
        <AttemptReview answers={a.answers} showRecordings />
      </section>
    </div>
  );
}
