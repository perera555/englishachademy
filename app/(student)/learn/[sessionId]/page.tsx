import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { evaluateSessionCompletion, isSessionUnlocked, ensureProgress, logActivity } from "@/lib/learning";
import { Badge, ProgressBar, fmtPct } from "@/components/ui";
import { ContentBlock } from "./blocks";
import { TYPE_LABELS } from "@/lib/exams";

export const instant = false;

export default async function SessionPage({ params }: PageProps<"/learn/[sessionId]">) {
  const { sessionId } = await params;
  const { student } = await requireStudent();
  const session = await db.learningSession.findUnique({
    where: { id: sessionId },
    include: {
      module: { include: { course: true } },
      contents: { orderBy: { order: "asc" } },
      assessments: { where: { published: true }, orderBy: { code: "asc" } },
    },
  });
  if (!session) notFound();
  const quizzes = session.assessments.filter((a) => a.type === "SESSION");
  const practice = session.assessments.filter((a) => a.type !== "SESSION");
  if (!(await isSessionUnlocked(student.id, sessionId))) {
    return (
      <div className="card mx-auto max-w-lg text-center">
        <h1 className="h2">This session is locked 🔒</h1>
        <p className="muted mt-2">Complete the previous session first. Each step prepares you for the next one.</p>
        <Link className="btn mt-4" href={`/courses/${session.module.course.slug}`}>Back to course</Link>
      </div>
    );
  }
  const before = await ensureProgress(student.id, sessionId);
  if (before.completedContent.length === 0 && !before.completedAt) await logActivity({ studentId: student.id, sessionId, type: "LESSON_OPENED" });
  const status = await evaluateSessionCompletion(student.id, sessionId);
  const progress = await db.sessionProgress.findUniqueOrThrow({ where: { studentId_sessionId: { studentId: student.id, sessionId } } });
  const attempts = await db.assessmentAttempt.findMany({ where: { studentId: student.id, assessmentId: { in: session.assessments.map((a) => a.id) } }, orderBy: { attemptNo: "desc" } });
  const sinhala = student.preferredLanguage !== "en";
  // More practice: module exams for this module + daily tests for this session's skills at this level
  const related = await db.assessment.findMany({
    where: {
      published: true,
      OR: [
        { moduleId: session.moduleId, sessionId: null },
        { type: "DAILY", sessionId: null, levelId: session.module.course.levelId, questions: { some: { bankItem: { skill: { in: session.skills } } } } },
      ],
    },
    take: 6, orderBy: { type: "asc" }, select: { id: true, title: true, type: true },
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div className="space-y-4">
        <div>
          <Link href={`/courses/${session.module.course.slug}`} className="text-sm text-brand">← {session.module.course.title} › Module {session.module.order}: {session.module.title}</Link>
          <h1 className="h1 mt-1">Session {String(session.number).padStart(2, "0")}: {session.title}</h1>
          {session.summary && <p className="muted">{session.summary}</p>}
        </div>
        <section className="card">
          <h2 className="h2 mb-2">🎯 Learning objectives</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">{session.objectives.map((o) => <li key={o}>{o}</li>)}</ul>
        </section>
        {session.contents.map((c) => (
          <ContentBlock key={c.id} content={{ id: c.id, kind: c.kind, title: c.title, skill: c.skill, mandatory: c.mandatory, body: c.body as never }}
            done={progress.completedContent.includes(c.id)} showSinhala={sinhala} />
        ))}

        {/* Lesson covered → examinations */}
        <section id="exams" className={`card ${status.contentPct >= status.needContent ? "border-brand bg-blue-50" : ""}`}>
          {status.contentPct >= status.needContent ? (
            <>
              <h2 className="h2">🎉 Lesson covered! Now show what you learned</h2>
              <p className="muted mt-1">{status.complete ? "Session completed. Keep your skills sharp with the exams below." : `Pass the session exam (${status.passMark}%+) to complete this session and unlock the next one.`}</p>
            </>
          ) : (
            <>
              <h2 className="h2">📝 Exams for this lesson</h2>
              <p className="muted mt-1">Finish the lesson blocks above ({status.contentPct}% done) to unlock the session exam.</p>
            </>
          )}
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {quizzes.map((a) => (
              status.contentPct >= status.needContent
                ? <Link key={a.id} href={`/exams/${a.id}`} className="btn">📝 {attempts.some((t) => t.assessmentId === a.id) ? "Retake" : "Take"}: {a.title}</Link>
                : <span key={a.id} className="btn-outline cursor-not-allowed opacity-60">🔒 {a.title}</span>
            ))}
          </div>
          {practice.length > 0 && (
            <div className="mt-4">
              <h3 className="font-semibold">🏋️ Practice exams for this session ({practice.length}) <span className="muted font-normal">– unlimited retakes, every result goes to your Result Sheet</span></h3>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {practice.map((a, i) => {
                  const best = Math.max(-1, ...attempts.filter((t) => t.assessmentId === a.id && t.status !== "IN_PROGRESS").map((t) => t.percentage ?? 0));
                  return status.contentPct >= status.needContent
                    ? <Link key={a.id} href={`/exams/${a.id}`} className="card-3d rounded-lg border border-slate-200 bg-white p-2 text-sm hover:border-brand">
                        <div className="font-semibold">Practice {i + 1}</div>
                        <div className="truncate text-xs text-slate-500">{a.category}</div>
                        <div className={`text-xs font-semibold ${best < 0 ? "text-slate-400" : best >= a.passMark ? "text-emerald-600" : "text-amber-600"}`}>{best < 0 ? "Not taken" : `Best ${Math.round(best)}%`}</div>
                      </Link>
                    : <span key={a.id} className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-sm opacity-60">🔒 Practice {i + 1}</span>;
                })}
              </div>
            </div>
          )}
          {related.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {related.map((a) => <Link key={a.id} href={`/exams/${a.id}`} className="btn-outline btn-sm">➕ {TYPE_LABELS[a.type]}: {a.title}</Link>)}
            </div>
          )}
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
        <div className="card">
          <h2 className="h2 mb-2">Session status</h2>
          {status.complete ? <Badge tone="green">Completed ✓</Badge> : <Badge tone="blue">In progress</Badge>}
          <div className="mt-3 text-sm">Mandatory content: {status.contentPct}% <span className="text-slate-400">(need {status.needContent}%)</span></div>
          <ProgressBar value={status.contentPct} className="mt-1" />
          {status.hasAssessment && (
            <div className="mt-3 text-sm">Session assessment: {status.best === null ? "not taken" : fmtPct(status.best)} <span className="text-slate-400">(need {status.passMark}%)</span></div>
          )}
        </div>
        {quizzes.map((a) => (
          <div key={a.id} className="card">
            <div className="text-xs font-semibold uppercase text-slate-500">Session assessment</div>
            <div className="font-semibold">{a.title}</div>
            {status.contentPct < status.needContent
              ? <p className="muted mt-2">Finish the lesson content first, then take the assessment.</p>
              : <Link href={`/exams/${a.id}`} className="btn mt-3 w-full">{attempts.some((t) => t.assessmentId === a.id) ? "Retake assessment" : "Take assessment"}</Link>}
            {attempts.some((t) => t.assessmentId === a.id) && (
              <ul className="mt-3 space-y-1 text-xs">
                {attempts.filter((t) => t.assessmentId === a.id).map((t) => (
                  <li key={t.id} className="flex justify-between"><Link className="text-brand" href={`/exams/result/${t.id}`}>Attempt #{t.attemptNo}</Link>
                    <span>{t.status === "IN_PROGRESS" ? "in progress" : `${fmtPct(t.percentage)} ${t.passed ? "✓" : "✗"}`}</span></li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </aside>
    </div>
  );
}
