import Link from "next/link";
import { skillLabel } from "@/lib/analytics";
import { Badge } from "./ui";

type Answer = { id: string; order: number; skill: string; questionSnapshot: unknown; response: unknown; isCorrect: boolean | null; analysis: unknown; marksAwarded: number; maxMarks: number };
type Snap = { prompt: string; type: string; answer?: unknown; explanation?: string | null; explanationSi?: string | null; subskill?: string | null };
type Analysis = { errors?: { found: string; fix: string; rule: string }[]; criteria?: Record<string, number> };

const TIPS: Record<string, string> = {
  LISTENING: "Replay the audio at slow speed, read the transcript, then listen again without it.",
  READING: "Underline key words in the question, then find the same idea (often with different words) in the text.",
  GRAMMAR: "Re-read the grammar explanation, then write 3 new sentences using the same rule.",
  VOCABULARY: "Add these words to your vocabulary list and use each one in a sentence today.",
  WRITING: "Rewrite your answer fixing each mistake below, then compare with the model answer.",
  SPEAKING: "Listen to the model, repeat it 3 times, then record yourself again.",
  SPELLING: "Write each word 3 times and say the letters aloud.",
  PRONUNCIATION: "Listen and repeat slowly; record and compare with the model.",
  SENTENCE_CONSTRUCTION: "Use the pattern Subject + Verb + Object, then add time or place at the end.",
  FLUENCY: "Practise speaking for 30 seconds without stopping.",
};

const show = (v: unknown) => v === null || v === undefined || v === "" ? "(no answer)" : Array.isArray(v) ? v.join(" ") : typeof v === "object" ? ((v as { transcript?: string }).transcript || "(recording)") : String(v);

/** Automatic error report: every mistake grouped by skill, with the correct answer, the reason and how to improve. */
export function MistakeAnalysis({ answers, practiceLinks }: { answers: Answer[]; practiceLinks?: { href: string; label: string }[] }) {
  const wrong = answers.filter((a) => a.isCorrect === false || (a.isCorrect === null && (a.questionSnapshot as Snap).type !== "WRITING" && (a.questionSnapshot as Snap).type !== "SPEAKING"));
  const writingIssues = answers.filter((a) => ((a.analysis as Analysis | null)?.errors?.length ?? 0) > 0);
  const weakCriteria = answers.flatMap((a) => Object.entries((a.analysis as Analysis | null)?.criteria ?? {}).filter(([, v]) => v < 60).map(([k, v]) => ({ k, v, skill: a.skill })));
  if (!wrong.length && !writingIssues.length && !weakCriteria.length) {
    return <div className="card border-emerald-200 bg-emerald-50 text-emerald-800">✅ No mistakes found – excellent! Try the next level of challenge.</div>;
  }
  const groups = new Map<string, Answer[]>();
  for (const a of wrong) { const sub = (a.questionSnapshot as Snap).subskill; const k = sub ? `${a.skill}::${sub}` : a.skill; groups.set(k, [...(groups.get(k) ?? []), a]); }

  return (
    <section className="card border-amber-200">
      <h2 className="h2">🔍 Mistakes & how to improve</h2>
      <p className="muted mb-3">Checked automatically. Every mistake is a step to getting better – fix these and retake the exam.</p>
      <div className="mb-4 flex flex-wrap gap-2">
        {[...groups.entries()].sort((a, b) => b[1].length - a[1].length).map(([k, xs]) => {
          const [skill, sub] = k.split("::");
          return <Badge key={k} tone="amber">{skillLabel(skill)}{sub ? ` – ${sub}` : ""}: {xs.length} mistake{xs.length > 1 ? "s" : ""}</Badge>;
        })}
        {writingIssues.length > 0 && <Badge tone="violet">Writing: {writingIssues.reduce((s, a) => s + ((a.analysis as Analysis).errors?.length ?? 0), 0)} error(s) found</Badge>}
      </div>

      <div className="space-y-4">
        {[...groups.entries()].map(([k, xs]) => {
          const [skill, sub] = k.split("::");
          return (
            <div key={k} className="rounded-xl bg-amber-50/60 p-3">
              <div className="font-semibold">{skillLabel(skill)}{sub ? ` – ${sub}` : ""}</div>
              <p className="text-sm text-slate-700">💡 How to improve: {TIPS[skill] ?? "Review the lesson and try similar questions again."}</p>
              <ul className="mt-2 space-y-2 text-sm">
                {xs.map((a) => {
                  const q = a.questionSnapshot as Snap;
                  return (
                    <li key={a.id} className="rounded-lg bg-white p-2">
                      <div className="font-medium">Q{a.order}. {q.prompt}</div>
                      <div>Your answer: <span className="text-rose-600">{show(a.response)}</span> → Correct: <b className="text-emerald-700">{show(q.answer)}</b></div>
                      {q.explanation && <div className="text-slate-600">Why: {q.explanation}</div>}
                      {q.explanationSi && <div className="text-slate-500">{q.explanationSi}</div>}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}

        {writingIssues.map((a) => (
          <div key={a.id} className="rounded-xl bg-violet-50/60 p-3">
            <div className="font-semibold">Writing – Q{a.order}: errors found in your text</div>
            <ul className="mt-1 space-y-1 text-sm">{(a.analysis as Analysis).errors!.map((e, i) => (
              <li key={i}><span className="text-rose-600 line-through">{e.found}</span> → <b className="text-emerald-700">{e.fix}</b> <span className="text-xs text-slate-600">– {e.rule}</span></li>
            ))}</ul>
          </div>
        ))}

        {weakCriteria.length > 0 && (
          <div className="rounded-xl bg-slate-50 p-3 text-sm">
            <div className="font-semibold">Areas to strengthen (speaking/writing estimate)</div>
            <ul className="mt-1 list-disc pl-5">{weakCriteria.map((c, i) => <li key={i}>{skillLabel(c.skill)} – {c.k}: {c.v}%</li>)}</ul>
          </div>
        )}
      </div>
      {practiceLinks && practiceLinks.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{practiceLinks.map((l) => <Link key={l.href} className="btn btn-sm" href={l.href}>{l.label}</Link>)}</div>}
    </section>
  );
}
