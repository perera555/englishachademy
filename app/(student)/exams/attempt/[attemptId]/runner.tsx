"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { finishExam, uploadExamRecording } from "@/app/actions/student";
import { ListenButton, RecorderControls, useRecorder } from "@/components/speech";
import { QuestionInput } from "../../../learn/[sessionId]/blocks";
import { DataChart } from "@/components/data-chart";
import type { ChartSpec } from "@/lib/content-types";

type Q = {
  id: string; section: string | null; skill: string; type: string; prompt: string; passage: string | null;
  audioText: string | null; audioUrl: string | null; options: string[] | null; marks: number; targets?: string[]; chart: ChartSpec | null;
};

export function ExamRunner({ attemptId, title, attemptNo, deadline, questions }: { attemptId: string; title: string; attemptNo: number; deadline: number | null; questions: Q[] }) {
  const storageKey = `exam:${attemptId}`;
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [idx, setIdx] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [pending, start] = useTransition();
  const submitted = useRef(false);

  // restore a draft after refresh / connection loss
  useEffect(() => { try { const d = localStorage.getItem(storageKey); if (d) setAnswers(JSON.parse(d)); } catch {} }, [storageKey]);
  useEffect(() => { try { localStorage.setItem(storageKey, JSON.stringify(answers)); } catch {} }, [answers, storageKey]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  const left = deadline ? Math.max(0, Math.round((deadline - now) / 1000)) : null;
  const submit = () => {
    if (submitted.current) return; submitted.current = true;
    start(async () => { localStorage.removeItem(storageKey); await finishExam(attemptId, answers); });
  };
  useEffect(() => { if (left === 0) submit(); }); // auto-submit when time runs out

  const q = questions[idx];
  const answered = questions.filter((x) => { const v = answers[x.id]; return v !== undefined && v !== "" && !(Array.isArray(v) && !v.length); }).length;
  const set = (v: unknown) => setAnswers((a) => ({ ...a, [q.id]: v }));

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="card sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3">
        <div><div className="font-semibold">{title}</div><div className="text-xs text-slate-500">Attempt #{attemptNo} · {answered}/{questions.length} answered</div></div>
        {left !== null && <div className={`font-mono text-lg font-bold ${left < 60 ? "text-rose-600" : "text-slate-800"}`}>⏱ {String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}</div>}
      </div>

      <div className="flex flex-wrap gap-1">
        {questions.map((x, i) => {
          const v = answers[x.id]; const done = v !== undefined && v !== "" && !(Array.isArray(v) && !v.length);
          return <button key={x.id} onClick={() => setIdx(i)} className={`h-8 w-8 rounded text-xs font-semibold ${i === idx ? "bg-brand text-white" : done ? "bg-emerald-100 text-emerald-800" : "bg-white ring-1 ring-slate-200"}`}>{i + 1}</button>;
        })}
      </div>

      {q && (
        <div className="card space-y-3" key={q.id}>
          <div className="flex gap-2 text-xs text-slate-500">{q.section && <span className="badge bg-slate-100">{q.section}</span>}<span className="badge bg-blue-50 text-blue-700">{q.skill.toLowerCase()}</span><span>{q.marks} mark{q.marks !== 1 ? "s" : ""}</span></div>
          {q.skill === "LISTENING" && (q.audioText || q.audioUrl) && <ListenButton text={q.audioText ?? ""} audioUrl={q.audioUrl} label="▶ Play audio" />}
          {q.chart && <DataChart chart={q.chart} />}
          {q.passage && <div className="max-h-72 overflow-y-auto rounded-lg bg-slate-50 p-4 text-sm leading-7 whitespace-pre-line">{q.passage}</div>}
          <div className="font-medium">{idx + 1}. {q.prompt}</div>
          {q.type === "WRITING" ? (
            <div>
              <textarea className="input" rows={10} value={String(answers[q.id] ?? "")} onChange={(e) => set(e.target.value)} />
              <div className="text-xs text-slate-500">{String(answers[q.id] ?? "").trim().split(/\s+/).filter(Boolean).length} words</div>
            </div>
          ) : q.type === "SPEAKING" ? (
            <SpeakingAnswer q={q} value={answers[q.id] as { transcript: string; durationSec: number; recordingPath?: string } | undefined} onChange={set} />
          ) : (
            <QuestionInput q={q} value={answers[q.id]} onChange={set} />
          )}
        </div>
      )}

      <div className="flex justify-between">
        <button className="btn-outline" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>← Previous</button>
        {idx < questions.length - 1 ? <button className="btn" onClick={() => setIdx(idx + 1)}>Next →</button>
          : <button className="btn bg-emerald-600 hover:bg-emerald-700" disabled={pending} onClick={() => {
              if (answered < questions.length && !confirm(`${questions.length - answered} question(s) unanswered. Submit anyway?`)) return;
              submit();
            }}>{pending ? "Submitting…" : "Submit examination"}</button>}
      </div>
    </div>
  );
}

function SpeakingAnswer({ q, value, onChange }: { q: Q; value?: { transcript: string; durationSec: number; recordingPath?: string }; onChange: (v: unknown) => void }) {
  const r = useRecorder();
  const [saving, start] = useTransition();
  return (
    <div className="space-y-2">
      {q.targets?.length ? <p className="text-sm text-slate-600">Key words to include: {q.targets.join(", ")}</p> : null}
      <RecorderControls r={r} />
      {(r.blob || r.transcript) && !r.recording && (
        <div>
          <label className="label">Transcript (edit if speech recognition is not available)</label>
          <textarea className="input" rows={2} value={r.transcript} onChange={(e) => r.setTranscript(e.target.value)} />
          <button type="button" className="btn btn-sm mt-2" disabled={saving} onClick={() => start(async () => {
            let recordingPath: string | undefined;
            if (r.blob) { const fd = new FormData(); fd.set("audio", new File([r.blob], r.blob.type.startsWith("video") ? "answer-video.webm" : "answer.webm", { type: r.blob.type })); recordingPath = (await uploadExamRecording(fd)).path ?? undefined; }
            onChange({ transcript: r.transcript, durationSec: r.duration, recordingPath });
          })}>{saving ? "Saving…" : "Save this answer"}</button>
        </div>
      )}
      {value && <p className="text-sm text-emerald-700">Answer saved ✓ {value.recordingPath ? "(recording uploaded)" : ""}</p>}
    </div>
  );
}
