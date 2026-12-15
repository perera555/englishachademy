"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { completeReadBlock, submitQuestions, submitSpeaking, submitWriting } from "@/app/actions/student";
import { ListenButton, RecorderControls, recordingFileName, useRecorder } from "@/components/speech";
import type { ChartSpec, InlineQuestion } from "@/lib/content-types";
import { DataChart } from "@/components/data-chart";

type Content = { id: string; kind: string; title: string; skill: string | null; mandatory: boolean; body: Record<string, unknown> };

const ICON: Record<string, string> = {
  EXPLANATION: "📘", EXAMPLES: "💡", SINHALA: "🇱🇰", VOCABULARY: "🔤", AUDIO: "🎧", LISTENING: "🎧", SPEAKING: "🗣️",
  READING: "📖", WRITING: "✍️", EXERCISE: "🧩", KNOWLEDGE_CHECK: "✅", HOMEWORK: "🏠", OBJECTIVES: "🎯",
};

export function ContentBlock({ content, done, showSinhala }: { content: Content; done: boolean; showSinhala: boolean }) {
  const opened = useRef(Date.now());
  const elapsed = () => Math.round((Date.now() - opened.current) / 1000);
  const b = content.body;
  return (
    <section className={`card ${done ? "border-emerald-200" : ""}`}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="h2">{ICON[content.kind] ?? "•"} {content.title}</h2>
        <span className="flex gap-1 text-xs">
          {!content.mandatory && <span className="badge bg-slate-100 text-slate-500">Optional</span>}
          {done && <span className="badge bg-emerald-50 text-emerald-700">Done ✓</span>}
        </span>
      </div>
      {(() => {
        switch (content.kind) {
          case "EXPLANATION": case "SINHALA": case "HOMEWORK":
            return <>
              <Prose text={String(b.text ?? "")} />
              {showSinhala && typeof b.textSi === "string" && <div className="mt-3 rounded-lg bg-amber-50 p-3 text-sm leading-7"><Prose text={b.textSi} /></div>}
              <MarkRead id={content.id} done={done} elapsed={elapsed} />
            </>;
          case "EXAMPLES": {
            const items = (b.items as { en: string; si?: string; note?: string }[]) ?? [];
            return <>
              <ul className="space-y-2">{items.map((it, i) => (
                <li key={i} className="flex items-start justify-between gap-3 rounded-lg bg-slate-50 p-3">
                  <div><div className="font-medium">{it.en}</div>{showSinhala && it.si && <div className="text-sm text-slate-600">{it.si}</div>}{it.note && <div className="text-xs text-slate-500">{it.note}</div>}</div>
                  <ListenButton text={it.en} label="▶" />
                </li>))}</ul>
              <MarkRead id={content.id} done={done} elapsed={elapsed} />
            </>;
          }
          case "VOCABULARY": {
            const words = (b.words as { word: string; meaning: string; meaningSi?: string; example?: string }[]) ?? [];
            return <>
              <div className="grid gap-2 sm:grid-cols-2">{words.map((w) => (
                <div key={w.word} className="rounded-lg border border-slate-200 p-3">
                  <div className="flex items-center justify-between"><b className="text-lg">{w.word}</b><ListenButton text={w.word} label="▶" /></div>
                  <div className="text-sm">{w.meaning}{showSinhala && w.meaningSi && <span className="text-slate-500"> · {w.meaningSi}</span>}</div>
                  {w.example && <div className="mt-1 text-xs italic text-slate-500">“{w.example}”</div>}
                </div>))}</div>
              <MarkRead id={content.id} done={done} elapsed={elapsed} />
            </>;
          }
          case "AUDIO":
            return <>
              <ListenButton text={String(b.text)} audioUrl={b.audioUrl as string | undefined} />
              {Boolean(b.transcriptVisible) && <p className="mt-3 rounded bg-slate-50 p-3 text-sm">{String(b.text)}</p>}
              <MarkRead id={content.id} done={done} elapsed={elapsed} label="I listened" />
            </>;
          case "LISTENING":
            return <>
              <p className="muted mb-2">Listen carefully (you can replay), then answer.</p>
              <ListenButton text={String(b.audioText)} audioUrl={b.audioUrl as string | undefined} />
              <Questions contentId={content.id} questions={b.questions as InlineQuestion[]} done={done} elapsed={elapsed} showSinhala={showSinhala} />
            </>;
          case "READING":
            return <>
              <div className="rounded-lg bg-slate-50 p-4 leading-7"><Prose text={String(b.passage)} /></div>
              <Questions contentId={content.id} questions={b.questions as InlineQuestion[]} done={done} elapsed={elapsed} showSinhala={showSinhala} />
            </>;
          case "EXERCISE": case "KNOWLEDGE_CHECK":
            return <>
              {typeof b.instructions === "string" && <p className="muted mb-2">{b.instructions}</p>}
              <Questions contentId={content.id} questions={b.questions as InlineQuestion[]} done={done} elapsed={elapsed} showSinhala={showSinhala} />
            </>;
          case "SPEAKING": return <Speaking content={content} done={done} showSinhala={showSinhala} />;
          case "WRITING": return <Writing content={content} done={done} elapsed={elapsed} />;
          default: return <Prose text={JSON.stringify(b)} />;
        }
      })()}
    </section>
  );
}

function Prose({ text }: { text: string }) {
  return <div className="space-y-2 text-sm leading-7">{text.split("\n").filter(Boolean).map((p, i) => <p key={i} dangerouslySetInnerHTML={{ __html: p.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>") }} />)}</div>;
}

function MarkRead({ id, done, elapsed, label = "Mark as learned" }: { id: string; done: boolean; elapsed: () => number; label?: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  if (done) return null;
  return <button className="btn btn-sm mt-4" disabled={pending} onClick={() => start(async () => { await completeReadBlock(id, elapsed()); router.refresh(); })}>{pending ? "Saving…" : `✓ ${label}`}</button>;
}

export function QuestionInput({ q, value, onChange, disabled }: { q: { id: string; type: string; options?: string[] | null }; value: unknown; onChange: (v: unknown) => void; disabled?: boolean }) {
  if (q.type === "MCQ" || q.type === "TRUE_FALSE") {
    const opts = q.type === "TRUE_FALSE" ? ["True", "False"] : q.options ?? [];
    return <div className="mt-2 grid gap-2 sm:grid-cols-2">{opts.map((o) => (
      <label key={o} className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2 text-sm ${value === o ? "border-brand bg-blue-50" : "border-slate-200"}`}>
        <input type="radio" name={q.id} checked={value === o} onChange={() => onChange(o)} disabled={disabled} /> {o}
      </label>))}</div>;
  }
  if (q.type === "ORDERING") {
    const picked = (value as string[] | undefined) ?? [];
    const pool = (q.options ?? []).filter((o, i) => picked.filter((p) => p === o).length < (q.options ?? []).slice(0, i + 1).filter((x) => x === o).length);
    return <div className="mt-2 space-y-2">
      <div className="min-h-10 rounded-lg border border-dashed border-slate-300 p-2 text-sm">{picked.length ? picked.join(" ") : <span className="text-slate-400">Tap the words in the correct order</span>}</div>
      <div className="flex flex-wrap gap-2">{pool.map((o, i) => <button type="button" key={o + i} disabled={disabled} className="btn-outline btn-sm" onClick={() => onChange([...picked, o])}>{o}</button>)}
        {picked.length > 0 && <button type="button" className="btn-sm text-xs text-rose-600" disabled={disabled} onClick={() => onChange(picked.slice(0, -1))}>⌫ Undo</button>}</div>
    </div>;
  }
  return <input className="input mt-2" value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} disabled={disabled} placeholder="Type your answer" />;
}

type QResult = { id: string; correct: boolean; answer: string | string[]; explanation?: string; explanationSi?: string };

function Questions({ contentId, questions, done, elapsed, showSinhala }: { contentId: string; questions: InlineQuestion[]; done: boolean; elapsed: () => number; showSinhala: boolean }) {
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [result, setResult] = useState<{ score: number; passed: boolean; results: QResult[] }>();
  const [pending, start] = useTransition();
  const router = useRouter();
  const byId = new Map(result?.results.map((r) => [r.id, r]));
  return (
    <div className="mt-4 space-y-4">
      {questions.map((q, i) => {
        const r = byId.get(q.id);
        return (
          <div key={q.id} className={`rounded-lg p-3 ${r ? (r.correct ? "bg-emerald-50" : "bg-rose-50") : "bg-white"}`}>
            <div className="text-sm font-medium">{i + 1}. {q.prompt}</div>
            <QuestionInput q={q} value={answers[q.id]} onChange={(v) => setAnswers({ ...answers, [q.id]: v })} disabled={!!result?.passed} />
            {r && !r.correct && (
              <div className="mt-2 text-sm">
                <div>Correct answer: <b>{Array.isArray(r.answer) ? (q.type === "ORDERING" ? r.answer.join(" ") : r.answer[0]) : r.answer}</b></div>
                {r.explanation && <div className="text-slate-600">{r.explanation}</div>}
                {showSinhala && r.explanationSi && <div className="text-slate-600">{r.explanationSi}</div>}
              </div>
            )}
          </div>
        );
      })}
      {result && <p className={`text-sm font-semibold ${result.passed ? "text-emerald-700" : "text-amber-700"}`}>
        {result.passed ? `Great work – ${result.score}%! 🎉` : `${result.score}% – read the corrections and try again. Mistakes help you learn!`}</p>}
      {(!result || !result.passed) && (
        <button className="btn btn-sm" disabled={pending} onClick={() => start(async () => { setResult(await submitQuestions(contentId, answers, elapsed())); router.refresh(); })}>
          {pending ? "Checking…" : result ? "Try again" : done ? "Practise again" : "Check answers"}
        </button>
      )}
    </div>
  );
}

function Speaking({ content, done, showSinhala }: { content: Content; done: boolean; showSinhala: boolean }) {
  const b = content.body as { prompt: string; modelAnswer?: string; targetPhrases?: string[]; tipsSi?: string };
  const r = useRecorder();
  const [res, setRes] = useState<{ percentage: number; criteria: Record<string, number>; feedback: string[] }>();
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <div className="space-y-3">
      <p className="font-medium">{b.prompt}</p>
      {b.targetPhrases?.length ? <p className="text-sm">Try to use: {b.targetPhrases.map((p) => <span key={p} className="badge mr-1 bg-blue-50 text-blue-700">{p}</span>)}</p> : null}
      {b.modelAnswer && <div className="flex items-center gap-2 text-sm text-slate-600">Model: “{b.modelAnswer}” <ListenButton text={b.modelAnswer} label="▶" /></div>}
      {showSinhala && b.tipsSi && <p className="rounded bg-amber-50 p-2 text-sm">{b.tipsSi}</p>}
      <RecorderControls r={r} />
      {(r.blob || r.transcript) && !r.recording && (
        <div>
          <label className="label">What we heard (edit if your browser could not recognise speech)</label>
          <textarea className="input" rows={2} value={r.transcript} onChange={(e) => r.setTranscript(e.target.value)} />
          <button className="btn btn-sm mt-2" disabled={pending} onClick={() => start(async () => {
            const fd = new FormData(); fd.set("contentId", content.id); fd.set("transcript", r.transcript); fd.set("durationSec", String(r.duration));
            if (r.blob) fd.set("audio", new File([r.blob], recordingFileName(r.blob, "speech"), { type: r.blob.type }));
            setRes(await submitSpeaking(fd)); router.refresh();
          })}>{pending ? "Submitting…" : "Submit speaking"}</button>
        </div>
      )}
      {res && <Estimate res={res} />}
      {done && !res && <p className="text-sm text-emerald-700">Submitted ✓ – practise again any time.</p>}
    </div>
  );
}

function Writing({ content, done, elapsed }: { content: Content; done: boolean; elapsed: () => number }) {
  const b = content.body as { prompt: string; minWords: number; modelAnswer?: string; checklist?: string[]; chart?: ChartSpec; structure?: string[] };
  const [text, setText] = useState("");
  const [res, setRes] = useState<{ percentage: number; criteria: Record<string, number>; feedback: string[]; wordCount: number; errors?: { found: string; fix: string; rule: string }[] }>();
  const [pending, start] = useTransition();
  const router = useRouter();
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  return (
    <div className="space-y-3">
      {b.chart && <DataChart chart={b.chart} />}
      <p className="font-medium">{b.prompt}</p>
      {b.structure && <ol className="list-decimal rounded-lg bg-blue-50 p-3 pl-8 text-sm text-blue-900">{b.structure.map((s) => <li key={s}>{s}</li>)}</ol>}
      {b.checklist && <ul className="list-disc pl-5 text-sm text-slate-600">{b.checklist.map((c) => <li key={c}>{c}</li>)}</ul>}
      <textarea className="input" rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write here…" />
      <div className="flex items-center justify-between text-xs text-slate-500"><span>{words} words (aim for {b.minWords}+)</span></div>
      <button className="btn btn-sm" disabled={pending || words === 0} onClick={() => start(async () => { setRes(await submitWriting(content.id, text, elapsed())); router.refresh(); })}>{pending ? "Checking…" : "Submit writing"}</button>
      {res && <><Estimate res={res} />{b.modelAnswer && <details className="text-sm"><summary className="cursor-pointer text-brand">See a model answer</summary><p className="mt-2 rounded bg-slate-50 p-3">{b.modelAnswer}</p></details>}</>}
      {done && !res && <p className="text-sm text-emerald-700">Submitted ✓ – your writing is saved in your Learning Record.</p>}
    </div>
  );
}

function Estimate({ res }: { res: { percentage: number; criteria: Record<string, number>; feedback: string[]; errors?: { found: string; fix: string; rule: string }[] } }) {
  return (
    <div className="rounded-lg border border-violet-200 bg-violet-50 p-3 text-sm">
      <div className="font-semibold text-violet-800">Estimated score: {res.percentage}% <span className="font-normal">(AI estimate – not an official examiner score)</span></div>
      <div className="mt-2 grid grid-cols-2 gap-1 text-xs">{Object.entries(res.criteria).map(([k, v]) => <div key={k}>{k}: <b>{v}%</b></div>)}</div>
      <ul className="mt-2 list-disc pl-5">{res.feedback.map((f) => <li key={f}>{f}</li>)}</ul>
      {res.errors && res.errors.length > 0 && (
        <div className="mt-2"><div className="font-semibold text-violet-800">Mistakes found � fix these:</div>
          <ul className="mt-1 space-y-1">{res.errors.map((e, i) => <li key={i}><span className="text-rose-600 line-through">{e.found}</span> ? <b className="text-emerald-700">{e.fix}</b> <span className="text-xs text-slate-600">({e.rule})</span></li>)}</ul></div>
      )}
    </div>
  );
}
