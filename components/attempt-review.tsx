import { skillLabel } from "@/lib/analytics";
import { Badge } from "./ui";
import { DataChart } from "./data-chart";

type Answer = {
  id: string; order: number; skill: string; questionSnapshot: unknown; response: unknown; isCorrect: boolean | null;
  marksAwarded: number; maxMarks: number; evaluatedBy: string; feedback: string | null; analysis?: unknown;
};
type Snap = { chart?: import("@/lib/content-types").ChartSpec | null; prompt: string; type: string; options?: string[] | null; answer?: unknown; passage?: string | null; audioText?: string | null; explanation?: string | null; explanationSi?: string | null };

function show(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (Array.isArray(v)) return v.join(" ");
  if (typeof v === "object") return (v as { transcript?: string }).transcript || "(recording)";
  return String(v);
}

/** Read-only answer review, used by students and staff. Renders the snapshot taken at exam time. */
export function AttemptReview({ answers, showRecordings, regrade }: { answers: Answer[]; showRecordings?: boolean; regrade?: (a: Answer) => React.ReactNode }) {
  return (
    <ol className="space-y-3">
      {answers.map((a) => {
        const q = a.questionSnapshot as Snap;
        const subjective = q.type === "WRITING" || q.type === "SPEAKING";
        const rec = (a.response as { recordingPath?: string } | null)?.recordingPath;
        return (
          <li key={a.id} className={`rounded-lg border p-3 ${a.isCorrect === null ? "border-slate-200" : a.isCorrect ? "border-emerald-200 bg-emerald-50/40" : "border-rose-200 bg-rose-50/40"}`}>
            <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
              <b>Q{a.order}</b><Badge>{skillLabel(a.skill)}</Badge>
              <span className="text-slate-500">{Math.round(a.marksAwarded * 10) / 10}/{a.maxMarks} marks</span>
              {a.evaluatedBy === "AI_ESTIMATE" && <Badge tone="violet">AI estimate</Badge>}
              {a.evaluatedBy === "TEACHER" && <Badge tone="green">Teacher marked</Badge>}
              {a.isCorrect === null && !subjective && <Badge tone="amber">Unanswered</Badge>}
            </div>
            {q.chart && <div className="my-2 max-w-md"><DataChart chart={q.chart} /></div>}
            <div className="text-sm font-medium">{q.prompt}</div>
            <div className="mt-1 text-sm whitespace-pre-line">Your answer: <span className={a.isCorrect ? "text-emerald-700" : "text-rose-700"}>{show(a.response)}</span></div>
            {showRecordings && rec && (rec.endsWith(".webm") && rec.includes("video")
              ? <video controls src={`/api/files/answer/${a.id}`} className="mt-2 w-full max-w-sm rounded" />
              : <audio controls src={`/api/files/answer/${a.id}`} className="mt-2" />)}
            {!subjective && !a.isCorrect && q.answer !== undefined && <div className="text-sm">Correct answer: <b>{show(q.answer)}</b></div>}
            {a.feedback && <div className="mt-1 text-sm text-slate-600">{a.feedback}</div>}
            {q.explanationSi && <div className="text-sm text-slate-500">{q.explanationSi}</div>}
            {regrade?.(a)}
          </li>
        );
      })}
    </ol>
  );
}
