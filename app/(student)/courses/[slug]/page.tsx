import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { getCourseTree } from "@/lib/learning";
import { certificateEligibility } from "@/lib/certificates";
import { TYPE_LABELS } from "@/lib/exams";
import { Badge, ProgressBar, fmtPct } from "@/components/ui";
import { EnrolButton } from "../enrol-button";

export const instant = false;

export default async function CoursePage({ params }: PageProps<"/courses/[slug]">) {
  const { slug } = await params;
  const { student } = await requireStudent();
  const course = await db.course.findUnique({ where: { slug } });
  if (!course) notFound();
  const enrollment = await db.enrollment.findUnique({ where: { studentId_courseId: { studentId: student.id, courseId: course.id } } });
  const tree = await getCourseTree(student.id, course.id);
  const courseExams = await db.assessment.findMany({ where: { courseId: course.id, moduleId: null, sessionId: null, published: true }, orderBy: { type: "asc" } });
  const cert = enrollment ? await certificateEligibility(student.id, course.id) : null;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/courses" className="text-sm text-brand">← All courses</Link>
        <h1 className="h1 mt-1">{course.title}</h1>
        <p className="muted">{tree.course.level.name} · {course.description}</p>
      </div>
      {!enrollment ? (
        <div className="card flex items-center justify-between"><span>Enrol to start Session 01.</span><EnrolButton courseId={course.id} /></div>
      ) : (
        <div className="card">
          <div className="mb-1 flex justify-between text-sm"><b>Course progress</b><span>{tree.done}/{tree.total} sessions completed</span></div>
          <ProgressBar value={tree.percent} />
          {cert && (
            <p className="mt-3 text-sm text-slate-600">
              Certificate: {cert.eligible ? <Badge tone="green">Earned – see Certificates</Badge> : <>
                sessions {cert.sessionsOk ? "✅" : `${cert.completed}/${cert.totalSessions}`} · final examination ≥ {course.certMinFinalScore}% {cert.examOk ? "✅" : "⏳"}
              </>}
            </p>
          )}
        </div>
      )}

      {tree.modules.map((m) => (
        <section key={m.id} className="card">
          <h2 className="h2">Module {m.order}: {m.title}</h2>
          {m.description && <p className="muted">{m.description}</p>}
          <ol className="mt-3 divide-y divide-slate-100">
            {m.sessions.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div className="min-w-0">
                  <div className="text-sm"><span className="font-mono text-slate-400">Session {String(s.number).padStart(2, "0")}</span> · <b>{s.title}</b></div>
                  <div className="mt-0.5 flex flex-wrap gap-1">
                    {s.skills.map((sk) => <Badge key={sk}>{sk.toLowerCase()}</Badge>)}
                    {s.status === "COMPLETED" ? <Badge tone="green">Completed</Badge> : s.status === "IN_PROGRESS" ? <Badge tone="blue">{s.contentPct}% done</Badge> : null}
                    {s.bestScore !== null && <Badge tone="violet">Best {fmtPct(s.bestScore)}</Badge>}
                  </div>
                </div>
                {!enrollment ? null : s.locked ? <span className="text-xs text-slate-400">🔒 Complete the previous session</span>
                  : <span className="flex gap-2">
                      <Link className={s.status === "COMPLETED" ? "btn-outline btn-sm" : "btn btn-sm"} href={`/learn/${s.id}`}>{s.status === "COMPLETED" ? "Review" : s.status === "IN_PROGRESS" ? "Resume" : "Start"}</Link>
                      {s.assessments.filter((a) => a.type === "SESSION").map((a) => s.contentPct >= 100 || s.status === "COMPLETED"
                        ? <Link key={a.id} className="btn-outline btn-sm" href={`/exams/${a.id}`}>📝 Exam</Link>
                        : <span key={a.id} className="btn-outline btn-sm opacity-50" title="Finish the lesson to unlock">🔒 Exam</span>)}
                      {s.assessments.some((a) => a.type !== "SESSION") && (
                        <Link className="btn-outline btn-sm" href={`/learn/${s.id}#exams`} title="Practice exams for this session">🏋️ {s.assessments.filter((a) => a.type !== "SESSION").length}</Link>
                      )}
                    </span>}
              </li>
            ))}
          </ol>
          {m.assessments.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
              {m.assessments.map((a) => <Link key={a.id} href={`/exams/${a.id}`} className="btn-outline btn-sm">📝 {TYPE_LABELS[a.type]}: {a.title}</Link>)}
            </div>
          )}
        </section>
      ))}

      {courseExams.length > 0 && (
        <section className="card">
          <h2 className="h2 mb-2">Course examinations</h2>
          <div className="flex flex-wrap gap-2">{courseExams.map((a) => <Link key={a.id} href={`/exams/${a.id}`} className="btn-outline btn-sm">📝 {TYPE_LABELS[a.type]}: {a.title}</Link>)}</div>
        </section>
      )}
    </div>
  );
}
