import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { attemptEligibility, TYPE_LABELS } from "@/lib/exams";
import { skillLabel } from "@/lib/analytics";
import { getSettings } from "@/lib/settings";
import { Badge, PassBadge, fmtDate, fmtDuration, fmtPct } from "@/components/ui";
import { StartExamButton } from "./start-button";

export const instant = false;

export default async function ExamDetail({ params }: PageProps<"/exams/[id]">) {
  const { id } = await params;
  const { student } = await requireStudent();
  const exam = await db.assessment.findUnique({
    where: { id },
    include: { level: true, session: true, module: true, course: true, questions: { orderBy: { order: "asc" }, include: { bankItem: true } } },
  });
  if (!exam || !exam.published) notFound();
  const [attempts, elig, settings] = await Promise.all([
    db.assessmentAttempt.findMany({ where: { studentId: student.id, assessmentId: id }, orderBy: { attemptNo: "desc" } }),
    attemptEligibility(student.id, id),
    getSettings(),
  ]);
  const skills = [...new Set(exam.questions.map((q) => q.bankItem.skill))];
  const totalMarks = exam.questions.reduce((s, q) => s + (q.marks ?? q.bankItem.marks), 0);
  const maxAttempts = exam.maxAttempts ?? settings.defaultMaxAttempts;
  // Example questions: one per skill, shown without answers so students know what to expect.
  const examples = skills.map((sk) => exam.questions.find((q) => q.bankItem.skill === sk)!).slice(0, 4);
  const hasSubjective = exam.questions.some((q) => ["WRITING", "SPEAKING"].includes(q.bankItem.type));

  return (
    <div className="space-y-5">
      <Link href={`/exams?type=${exam.type}`} className="text-sm text-brand">← {TYPE_LABELS[exam.type]} examinations</Link>
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <section className="card">
            <div className="flex flex-wrap items-center gap-2"><Badge tone="blue">{TYPE_LABELS[exam.type]}</Badge><Badge>{exam.category}</Badge>{exam.level && <Badge tone="violet">{exam.level.name}</Badge>}</div>
            <h1 className="h1 mt-2">{exam.title}</h1>
            {exam.description && <p className="mt-1 text-slate-600">{exam.description}</p>}
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <div><dt className="text-xs text-slate-500">Questions</dt><dd className="font-semibold">{exam.questions.length}</dd></div>
              <div><dt className="text-xs text-slate-500">Total marks</dt><dd className="font-semibold">{totalMarks}</dd></div>
              <div><dt className="text-xs text-slate-500">Time limit</dt><dd className="font-semibold">{exam.timeLimitMin ? `${exam.timeLimitMin} min` : "Untimed"}</dd></div>
              <div><dt className="text-xs text-slate-500">Pass mark</dt><dd className="font-semibold">{exam.passMark}%</dd></div>
            </dl>
            <div className="mt-4 text-sm">Skills assessed: {skills.map((s) => <Badge key={s} tone="slate">{skillLabel(s)}</Badge>)}</div>
            {hasSubjective && <p className="mt-3 rounded-lg bg-violet-50 p-3 text-sm text-violet-800">Speaking and writing are marked with an AI <b>estimate</b>, not an official examiner score. A teacher may review and adjust it. Speaking can be recorded with your microphone or camera.</p>}
            {exam.type === "IELTS" && <p className="mt-3 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">Your result includes an <b>estimated</b> IELTS band. Official band scores come only from an IELTS test centre.</p>}
            {exam.type === "PTE" && <p className="mt-3 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">Your result includes an <b>estimated</b> PTE score (10–90). Official scores come only from Pearson.</p>}
          </section>

          <section className="card">
            <h2 className="h2 mb-1">Example questions</h2>
            <p className="muted mb-3">This is what the questions look like. Answers are hidden.</p>
            <ol className="space-y-3">
              {examples.map((q, i) => (
                <li key={q.id} className="rounded-lg border border-slate-200 p-3">
                  <div className="mb-1 flex gap-2 text-xs"><Badge>{skillLabel(q.bankItem.skill)}</Badge><Badge tone="slate">{q.bankItem.type.replace("_", " ").toLowerCase()}</Badge>{q.section && <Badge tone="slate">{q.section}</Badge>}</div>
                  {q.bankItem.passage && q.bankItem.skill === "READING" && <p className="mb-2 line-clamp-3 rounded bg-slate-50 p-2 text-xs text-slate-600">{q.bankItem.passage}</p>}
                  {q.bankItem.skill === "LISTENING" && <p className="mb-1 text-xs text-slate-500">🎧 You will listen to an audio clip.</p>}
                  <div className="text-sm font-medium">{i + 1}. {q.bankItem.prompt}</div>
                  {Array.isArray(q.bankItem.options) && <ul className="mt-1 grid gap-1 text-sm text-slate-600 sm:grid-cols-2">{(q.bankItem.options as string[]).map((o) => <li key={o}>○ {o}</li>)}</ul>}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-4">
          <div className="card">
            <h2 className="h2 mb-2">Your attempts</h2>
            <p className="text-sm text-slate-600">Used {attempts.filter((a) => a.status !== "IN_PROGRESS").length}{maxAttempts !== null ? ` of ${maxAttempts}` : " (unlimited retakes)"}{exam.cooldownHours ? ` · ${exam.cooldownHours}h revision time between attempts` : ""}</p>
            {elig.ok ? <StartExamButton assessmentId={exam.id} label={"resume" in elig && elig.resume ? "Resume attempt" : attempts.length ? "Retake examination" : "Start examination"} />
              : <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{elig.reason}</p>}
            {exam.session && <Link className="btn-outline mt-2 w-full" href={`/learn/${exam.session.id}`}>Revise the session first</Link>}
          </div>
          {attempts.length > 0 && (
            <div className="card">
              <h3 className="mb-2 font-semibold">History</h3>
              <ul className="space-y-2 text-sm">
                {attempts.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <div><div>Attempt #{a.attemptNo} · {fmtDate(a.startedAt)}</div><div className="text-xs text-slate-500">{a.status === "IN_PROGRESS" ? "In progress" : `${fmtPct(a.percentage)} · ${fmtDuration(a.timeTakenSec)}`}</div></div>
                    {a.status === "IN_PROGRESS" ? <Link className="text-brand" href={`/exams/attempt/${a.id}`}>Continue</Link> : <span className="flex items-center gap-2"><PassBadge passed={a.passed} estimate={a.containsEstimate} /><Link className="text-brand" href={`/exams/result/${a.id}`}>Review</Link></span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
