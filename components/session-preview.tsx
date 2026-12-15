import type { ChartSpec, InlineQuestion } from "@/lib/content-types";
import { DataChart } from "./data-chart";
import { Badge } from "./ui";

type Block = { id: string; kind: string; title: string; skill: string | null; mandatory: boolean; body: unknown };

/** Read-only rendering of a session for staff, with all correct answers visible. */
export function SessionPreview({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-4">
      {blocks.map((c) => {
        const b = c.body as Record<string, unknown>;
        return (
          <section key={c.id} className="card">
            <div className="mb-2 flex flex-wrap items-center gap-2"><Badge tone="blue">{c.kind}</Badge><h3 className="font-semibold">{c.title}</h3>{c.skill && <Badge>{c.skill.toLowerCase()}</Badge>}{!c.mandatory && <Badge>optional</Badge>}</div>
            {typeof b.text === "string" && <p className="whitespace-pre-line text-sm leading-7">{b.text}</p>}
            {typeof b.textSi === "string" && <p className="mt-2 whitespace-pre-line rounded bg-amber-50 p-2 text-sm">{b.textSi}</p>}
            {Array.isArray(b.items) && <ul className="space-y-1 text-sm">{(b.items as { en: string; si?: string }[]).map((x, i) => <li key={i}>• <b>{x.en}</b>{x.si && <span className="text-slate-500"> – {x.si}</span>}</li>)}</ul>}
            {Array.isArray(b.words) && <div className="grid gap-1 text-sm sm:grid-cols-2">{(b.words as { word: string; meaning: string; meaningSi?: string }[]).map((w) => <div key={w.word}><b>{w.word}</b> – {w.meaning}{w.meaningSi && ` · ${w.meaningSi}`}</div>)}</div>}
            {typeof b.audioText === "string" && <p className="rounded bg-slate-50 p-2 text-sm">🎧 Audio script: “{b.audioText}”</p>}
            {typeof b.passage === "string" && <p className="whitespace-pre-line rounded bg-slate-50 p-2 text-sm">{b.passage}</p>}
            {Boolean(b.chart) && <div className="max-w-lg"><DataChart chart={b.chart as ChartSpec} /></div>}
            {typeof b.prompt === "string" && <p className="mt-1 text-sm font-medium">Task: {b.prompt}{typeof b.minWords === "number" && ` (min ${b.minWords} words)`}</p>}
            {Array.isArray(b.structure) && <ol className="list-decimal pl-6 text-sm">{(b.structure as string[]).map((x) => <li key={x}>{x}</li>)}</ol>}
            {typeof b.modelAnswer === "string" && <p className="mt-1 rounded bg-emerald-50 p-2 text-sm">Model answer: {b.modelAnswer}</p>}
            {Array.isArray(b.questions) && (
              <ol className="mt-2 space-y-1 text-sm">{(b.questions as InlineQuestion[]).map((q, i) => (
                <li key={q.id}>{i + 1}. {q.prompt} {q.options && <span className="text-slate-500">[{q.options.join(" / ")}]</span>} → <b className="text-emerald-700">{Array.isArray(q.answer) ? q.answer.join(q.type === "ORDERING" ? " " : " | ") : q.answer}</b></li>
              ))}</ol>
            )}
          </section>
        );
      })}
    </div>
  );
}
