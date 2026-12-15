"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { logPractice } from "@/app/actions/student";
import { currentRate, saveVoicePrefs, useVoicePrefs, voiceFor } from "./speech";
import { DataChart } from "./data-chart";
import type { ChartSpec } from "@/lib/content-types";

export type KaraokeLine = { who: 0 | 1; text: string; si?: string };
export type KaraokeRole = { name: string; avatar: string; voice: "f" | "m" };
export type PracticeKind = "talk" | "voices" | "world" | "intro" | "essay" | "graph" | "speech" | "passage";

type SR = {
  start: () => void; stop: () => void; abort: () => void; continuous: boolean; interimResults: boolean; lang: string;
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};
const SRCtor = () => typeof window === "undefined" ? undefined :
  ((window as unknown as { SpeechRecognition?: new () => SR }).SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition?: new () => SR }).webkitSpeechRecognition);

// ───────────── text helpers ─────────────

const words = (t: string) => t.split(/\s+/).filter(Boolean);
const norm = (w: string) => w.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9']/g, "");
function wordStarts(t: string) { const out: number[] = []; const re = /\S+/g; let m; while ((m = re.exec(t))) out.push(m.index); return out; }
/** Milliseconds for each word at a speaking rate (≈150 wpm at 1.0); longer words and punctuation take longer. */
function durations(ws: string[], rate: number) {
  const base = 60000 / (150 * rate);
  return ws.map((w) => base * (0.65 + 0.07 * norm(w).length) + (/[.!?]$/.test(w) ? 350 : /[,;:]$/.test(w) ? 180 : 0));
}
function close(a: string, b: string) {
  if (a === b) return true;
  if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  let diff = 0;
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++diff > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return true;
}
/** Which target words appear (in order) in what the student said. */
function matchWords(target: string[], heard: string[]) {
  const out = target.map(() => false); let j = 0;
  target.forEach((t, i) => {
    const tn = norm(t); if (!tn) { out[i] = true; return; }
    for (let k = j; k < Math.min(heard.length, j + 5); k++) if (close(tn, heard[k])) { out[i] = true; j = k + 1; break; }
  });
  return out;
}

// ───────────── local practice stats ─────────────

type Stats = { count: number; best: number | null };
const statsKey = (kind: string, id: string) => `ema_practice_${kind}_${id}`;
export function readStats(kind: string, id: string): Stats {
  try { return { count: 0, best: null, ...JSON.parse(localStorage.getItem(statsKey(kind, id)) ?? "{}") }; } catch { return { count: 0, best: null }; }
}
function writeStats(kind: string, id: string, score: number | null) {
  const s = readStats(kind, id);
  const next = { count: s.count + 1, best: score === null ? s.best : Math.max(s.best ?? 0, score) };
  localStorage.setItem(statsKey(kind, id), JSON.stringify(next));
  return next;
}

/** Small badge for lists: how many times practised and best score (stored on this device). */
export function PracticeBadge({ kind, id }: { kind: string; id: string }) {
  const [s, setS] = useState<Stats | null>(null);
  useEffect(() => setS(readStats(kind, id)), [kind, id]);
  if (!s || s.count === 0) return <span className="badge bg-blue-50 text-blue-700">New</span>;
  return <span className="badge bg-emerald-50 text-emerald-700">×{s.count}{s.best !== null ? ` · best ${s.best}%` : ""}</span>;
}

// ───────────── player ─────────────

type Mode = "shadow" | "karaoke" | "listen" | "memory";

export function KaraokePlayer(props: {
  kind: PracticeKind; refId: string; title: string; scene: string; setting?: string; settingSi?: string; tipSi?: string;
  roles: [KaraokeRole, KaraokeRole] | null; lines: KaraokeLine[]; chart?: ChartSpec | null; showSinhala: boolean;
}) {
  const { kind, refId, title, scene, roles, lines, chart } = props;
  const isTalk = !!roles;
  const prefs = useVoicePrefs();
  const [myRole, setMyRole] = useState<0 | 1>(0);
  const [mode, setMode] = useState<Mode>("shadow");
  /** In shadowing, each of my lines is first said by the app ("app"), then repeated by me ("you"). */
  const [phase, setPhase] = useState<"app" | "you">("you");
  const [autoNext, setAutoNext] = useState(true);
  const [showSi, setShowSi] = useState(props.showSinhala);
  const [status, setStatus] = useState<"idle" | "playing" | "paused" | "done">("idle");
  const [idx, setIdx] = useState(0);
  const [wordIdx, setWordIdx] = useState(-1);
  const [matched, setMatched] = useState<Record<number, boolean[]>>({});
  const [srNote, setSrNote] = useState<string>();
  const [waitingNext, setWaitingNext] = useState(false);
  const [result, setResult] = useState<{ score: number | null; stats: Stats; seconds: number } | null>(null);
  const [camOn, setCamOn] = useState(false);
  const [camErr, setCamErr] = useState<string>();
  const camRef = useRef<HTMLVideoElement>(null);
  const camStream = useRef<MediaStream | null>(null);
  const run = useRef(0);
  const nextResolver = useRef<(() => void) | null>(null);
  const srRef = useRef<SR | null>(null);
  const started = useRef(0);
  const usedSR = useRef(false);
  const lineRefs = useRef<(HTMLLIElement | null)[]>([]);
  const srAvailable = useMemo(() => !!SRCtor(), []);

  const isMine = (l: KaraokeLine) => mode !== "listen" && l.who === myRole;
  const myWordCount = useMemo(() => lines.filter((l) => l.who === myRole).reduce((n, l) => n + words(l.text).length, 0), [lines, myRole]);

  // camera ("video call" view of yourself)
  useEffect(() => {
    if (!camOn) { camStream.current?.getTracks().forEach((t) => t.stop()); camStream.current = null; return; }
    let cancelled = false;
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: "user" }, audio: false })
      .then((s) => { if (cancelled) { s.getTracks().forEach((t) => t.stop()); return; } camStream.current = s; if (camRef.current) camRef.current.srcObject = s; setCamErr(undefined); })
      .catch(() => { setCamErr("Camera not available – allow camera access to see yourself."); setCamOn(false); });
    return () => { cancelled = true; };
  }, [camOn]);
  useEffect(() => { if (camOn && camRef.current && camStream.current) camRef.current.srcObject = camStream.current; });
  useEffect(() => () => { run.current++; window.speechSynthesis?.cancel(); srRef.current?.abort(); camStream.current?.getTracks().forEach((t) => t.stop()); }, []);
  useEffect(() => { lineRefs.current[idx]?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [idx]);

  const alive = (token: number) => run.current === token;
  const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

  function speakLine(text: string, gender: "f" | "m", token: number) {
    return new Promise<void>((resolve) => {
      const synth = window.speechSynthesis;
      if (!synth) { resolve(); return; }
      synth.cancel();
      const ws = words(text), starts = wordStarts(text), durs = durations(ws, currentRate() * 1.05);
      const u = new SpeechSynthesisUtterance(text);
      const v = voiceFor(gender); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "en-GB";
      u.rate = currentRate();
      let viaBoundary = false, timer: ReturnType<typeof setTimeout> | undefined, k = 0, finished = false;
      u.onboundary = (e) => {
        if (e.name && e.name !== "word") return;
        viaBoundary = true; if (timer) clearTimeout(timer);
        let i = 0; for (let j = 0; j < starts.length; j++) if (starts[j] <= e.charIndex) i = j;
        if (alive(token)) setWordIdx(i);
      };
      const tick = () => { if (viaBoundary || !alive(token) || k >= ws.length) return; setWordIdx(k); timer = setTimeout(() => { k++; tick(); }, durs[k]); };
      const done = () => { if (finished) return; finished = true; if (timer) clearTimeout(timer); resolve(); };
      u.onstart = () => tick();
      u.onend = done; u.onerror = done;
      synth.speak(u);
      // Safety: if the browser never starts speaking (some phones need a tap first), continue after the estimated time.
      setTimeout(() => { if (!finished && !synth.speaking) { tick(); setTimeout(done, durs.reduce((a, b) => a + b, 0)); } }, 1500);
    });
  }

  function listen(lineIndex: number, target: string[]) {
    const Ctor = SRCtor();
    if (!Ctor) return () => {};
    const r = new Ctor(); r.lang = "en-US"; r.continuous = true; r.interimResults = true;
    r.onresult = (e) => {
      const heard = words(Array.from(e.results).map((x) => x[0].transcript).join(" ")).map(norm);
      usedSR.current = true;
      setMatched((m) => ({ ...m, [lineIndex]: matchWords(target, heard) }));
    };
    r.onerror = (e) => {
      if (e.error === "aborted" || e.error === "no-speech") return;
      setSrNote(e.error === "not-allowed" || e.error === "service-not-allowed"
        ? "Microphone / speech recognition is blocked, so we can't check your words. Allow it in your browser settings – you can still practise by speaking along."
        : "Speech recognition stopped working, so we can't check your words right now. Keep speaking along – the karaoke continues.");
    };
    try { r.start(); srRef.current = r; } catch { /* already running */ }
    return () => { try { r.stop(); } catch { /* ignore */ } srRef.current = null; };
  }

  async function myTurn(i: number, token: number) {
    const ws = words(lines[i].text);
    const durs = durations(ws, currentRate());
    const stop = listen(i, ws);
    const allDone = () => (matchedRef.current[i] ?? []).length === ws.length && (matchedRef.current[i] ?? []).every(Boolean);
    for (let k = 0; k < ws.length; k++) {
      if (!alive(token)) { stop(); return; }
      setWordIdx(k);
      await sleep(durs[k]);
      if (allDone()) break;
    }
    setWordIdx(ws.length);
    // give the student a moment to finish the sentence
    for (let t = 0; t < 15 && !allDone() && alive(token); t++) await sleep(100);
    if (!autoNextRef.current && alive(token)) {
      setWaitingNext(true);
      await new Promise<void>((r) => { nextResolver.current = r; });
      setWaitingNext(false);
    }
    await sleep(400);
    stop();
  }

  // refs so the running loop sees fresh values
  const matchedRef = useRef(matched); matchedRef.current = matched;
  const autoNextRef = useRef(autoNext); autoNextRef.current = autoNext;

  async function play(from: number) {
    const token = ++run.current;
    if (from === 0) { setMatched({}); started.current = Date.now(); usedSR.current = false; setResult(null); }
    if (!started.current) started.current = Date.now();
    setStatus("playing");
    for (let i = from; i < lines.length; i++) {
      if (!alive(token)) return;
      setIdx(i); setWordIdx(-1);
      const l = lines[i];
      if (isMine(l)) {
        if (mode === "shadow") {
          setPhase("app");
          await speakLine(l.text, roles ? roles[l.who].voice : "f", token);
          if (!alive(token)) return;
          setWordIdx(-1); await sleep(300);
          if (!alive(token)) return;
        }
        setPhase("you");
        await myTurn(i, token);
      } else await speakLine(l.text, roles ? roles[l.who].voice : "f", token);
      if (!alive(token)) return;
      await sleep(isTalk ? 350 : 150);
    }
    if (!alive(token)) return;
    finish();
  }

  function finish() {
    setStatus("done"); setWordIdx(-1);
    const seconds = Math.round((Date.now() - started.current) / 1000);
    const mineIdx = lines.map((l, i) => (l.who === myRole ? i : -1)).filter((i) => i >= 0);
    const total = mineIdx.reduce((n, i) => n + words(lines[i].text).length, 0);
    const got = mineIdx.reduce((n, i) => n + (matchedRef.current[i] ?? []).filter(Boolean).length, 0);
    const score = mode !== "listen" && usedSR.current && total ? Math.round((got / total) * 100) : null;
    const stats = writeStats(kind, refId, score);
    setResult({ score, stats, seconds });
    started.current = 0;
    logPractice({ kind, refId, title, score, durationSec: Math.min(seconds, 7200), lines: lines.length }).catch(() => {});
  }

  function pause() {
    run.current++; window.speechSynthesis?.cancel(); srRef.current?.abort(); nextResolver.current?.(); setWaitingNext(false); setStatus("paused");
  }
  function jump(i: number) { pause(); setIdx(i); setWordIdx(-1); }
  function restart() { pause(); setIdx(0); setResult(null); setTimeout(() => play(0), 50); }

  const current = lines[idx];
  const curWords = current ? words(current.text) : [];
  const speaking = status === "playing" && current ? current.who : null;
  const listening = mode === "shadow" && phase === "app" && status === "playing" && !!current && isMine(current);
  // live level: of my words so far, how many did we hear?
  const myUpTo = lines.map((l, i) => (l.who === myRole && (i <= idx || status === "done") ? i : -1)).filter((i) => i >= 0);
  const liveTotal = myUpTo.reduce((n, i) => n + words(lines[i].text).length, 0);
  const liveGot = myUpTo.reduce((n, i) => n + (matched[i] ?? []).filter(Boolean).length, 0);
  const livePct = liveTotal ? Math.round((liveGot / liveTotal) * 100) : 0;
  const doneLines = lines.filter((l, i) => l.who === myRole && (i < idx || status === "done")).length;
  const myLines = lines.filter((l) => l.who === myRole).length;
  const levelName = livePct >= 90 ? "🏆 Excellent" : livePct >= 70 ? "🔥 Great" : livePct >= 40 ? "👍 Good" : "🌱 Keep going";
  const stars = result?.score == null ? 0 :result.score >= 90 ? 3 : result.score >= 70 ? 2 : result.score >= 40 ? 1 : 0;

  const renderWord = (w: string, k: number, lineI: number, live: boolean) => {
    const mine = isMine(lines[lineI]);
    const ok = matched[lineI]?.[k];
    const past = live ? k < wordIdx : status === "done" || lineI < idx;
    const now = live && k === wordIdx;
    const hidden = mode === "memory" && mine && !ok && !(lineI < idx || status === "done");
    const text = hidden ? w[0] + w.slice(1).replace(/[A-Za-z]/g, "_") : w;
    const cls = ok ? "text-emerald-300" : now ? "rounded bg-amber-300 px-0.5 text-slate-900" : past ? (mine && live ? "text-white/60" : "text-white") : "text-white/50";
    return <span key={k} className={`transition-colors ${cls}`}>{text} </span>;
  };

  const tile = (who: 0 | 1) => {
    const role = roles?.[who] ?? { name: "You", avatar: "🧑", voice: "f" as const };
    const me = who === myRole;
    const talking = speaking === who;
    return (
      <div key={who} className={`relative flex flex-1 flex-col items-center justify-center rounded-2xl bg-white/10 p-3 ring-2 transition ${talking ? "ring-amber-300 shadow-[0_0_30px_rgba(252,211,77,.45)]" : "ring-white/10"}`}>
        {me && camOn ? (
          <video ref={camRef} autoPlay muted playsInline className="h-24 w-24 rounded-full object-cover sm:h-32 sm:w-32" style={{ transform: "scaleX(-1)" }} />
        ) : (
          <div className={`select-none text-6xl sm:text-7xl ${talking ? "ema-talking" : ""}`}>{role.avatar}</div>
        )}
        <div className="mt-2 text-sm font-semibold">{role.name}{me && isTalk ? " (you)" : ""}</div>
        {talking && <div className="ema-wave mt-1 flex h-3 items-end gap-0.5">{[0, 1, 2, 3, 4].map((b) => <span key={b} style={{ animationDelay: `${b * 0.1}s` }} />)}</div>}
        {talking && me && mode !== "listen" && (listening
          ? <div className="absolute right-2 top-2 rounded-full bg-sky-500 px-2 py-0.5 text-[10px] font-bold uppercase">👂 listen</div>
          : <div className="absolute right-2 top-2 rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold uppercase">🎤 your turn</div>)}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Stage */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-blue-900 to-sky-700 p-4 text-white shadow-2xl sm:p-6">
        <div className="pointer-events-none absolute -right-4 -top-6 select-none text-[9rem] opacity-15">{scene}</div>
        <div className="relative flex items-start justify-between gap-2">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-sky-200">{isTalk ? "Conversation karaoke" : "Read-along karaoke"}</div>
            <h1 className="text-lg font-bold sm:text-2xl">{title}</h1>
            {props.setting && <p className="text-sm text-sky-100">{props.setting}</p>}
            {showSi && props.settingSi && <p className="text-sm text-sky-200">{props.settingSi}</p>}
          </div>
          <div className="rounded-full bg-black/30 px-3 py-1 text-xs">{Math.min(idx + 1, lines.length)} / {lines.length}</div>
        </div>
        <div className="relative mt-4 flex gap-3">{isTalk ? [tile(0), tile(1)] : tile(0)}</div>
        {/* Subtitles */}
        <div className="relative mt-4 min-h-24 rounded-2xl bg-black/40 p-3 text-center text-lg leading-relaxed sm:text-2xl">
          {current ? (
            <>
              {status === "idle" && !result && (
                <div className="mb-2 text-xs text-sky-200">Press <b>▶ Start</b> · {mode === "shadow" ? <>you hear each {isTalk ? "of your lines" : "sentence"} first, <b>then repeat it</b> while the words light up silently</> : mode === "listen" ? "listen and follow the words" : isTalk ? <>your lines light up <b>with no sound</b> – say them</> : <>the words light up <b>with no sound</b> – read them aloud</>}</div>
              )}
              {isTalk && <div className="mb-1 text-xs uppercase tracking-wide text-sky-200">{roles![current.who].avatar} {roles![current.who].name}{isMine(current) && status === "playing" ? (listening ? " – listen first…" : " – your line, say it!") : ""}</div>}
              {!isTalk && isMine(current) && status === "playing" && mode !== "listen" && (
                <div className={`mb-1 text-xs font-bold uppercase tracking-wide ${listening ? "text-sky-300" : "text-rose-300"}`}>{listening ? "👂 Listen…" : "🎤 Your turn – repeat!"}</div>
              )}
              <p>{curWords.map((w, k) => renderWord(w, k, idx, true))}</p>
              {showSi && current.si && <p className="mt-1 text-sm text-sky-200">{current.si}</p>}
            </>
          ) : null}
          {waitingNext && <button className="btn mt-3" onClick={() => nextResolver.current?.()}>Next ▶</button>}
        </div>
        {/* Live level meter */}
        {mode !== "listen" && (
          <div className="relative mt-3 rounded-2xl bg-black/30 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-wide text-sky-200">My level</span>
              <span>{srAvailable && !srNote ? <>{levelName} · <b>{livePct}%</b> words heard</> : "Speak along – word checking not available here"} · line {doneLines}/{myLines}</span>
            </div>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/15">
              <div className={`h-full rounded-full transition-all duration-500 ${livePct >= 70 ? "bg-emerald-400" : livePct >= 40 ? "bg-amber-300" : "bg-rose-400"}`}
                style={{ width: `${srAvailable && !srNote ? livePct : myLines ? (doneLines / myLines) * 100 : 0}%` }} />
            </div>
          </div>
        )}
      </div>

      {chart && <div className="card"><DataChart chart={chart} /></div>}

      {/* Result */}
      {result && (
        <div className="card border-emerald-300 bg-emerald-50 text-center">
          <div className="text-3xl">{result.score === null ? "🎉" : "⭐".repeat(stars) + "☆".repeat(3 - stars)}</div>
          <h2 className="h2 mt-1">{result.score === null ? "Practice complete!" : `You said ${result.score}% of your words`}</h2>
          <p className="muted">Practised {result.stats.count} time{result.stats.count === 1 ? "" : "s"}{result.stats.best !== null ? ` · best ${result.stats.best}%` : ""} · {Math.floor(result.seconds / 60)}m {result.seconds % 60}s · saved to your Learning Record</p>
          {result.score !== null && result.score < 70 && <p className="mt-1 text-sm text-amber-700">Tip: lower the speed, or use 👂 Listen first, then try karaoke again.</p>}
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button className="btn" onClick={restart}>🔁 Practise again</button>
            {isTalk && <button className="btn-outline" onClick={() => { setMyRole(myRole === 0 ? 1 : 0); setTimeout(restart, 50); }}>🔄 Swap roles</button>}
            {mode !== "memory" && <button className="btn-outline" onClick={() => { setMode("memory"); setTimeout(restart, 50); }}>🧠 Try memory mode</button>}
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="card space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {status === "playing"
            ? <button className="btn" onClick={pause}>⏸ Pause</button>
            : <button className="btn" onClick={() => (status === "paused" ? play(idx) : restart())}>{status === "paused" ? "▶ Continue" : "▶ Start"}</button>}
          <button className="btn-outline" onClick={restart}>⟲ Restart</button>
          <button type="button" className={`btn-outline ${camOn ? "border-brand text-brand" : ""}`} onClick={() => setCamOn(!camOn)}>🎥 {camOn ? "Camera on" : "Show my camera"}</button>
          {props.showSinhala !== undefined && <button type="button" className="btn-outline" onClick={() => setShowSi(!showSi)}>සිං {showSi ? "on" : "off"}</button>}
        </div>
        {isTalk && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold">I am:</span>
            {roles!.map((r, i) => (
              <button key={i} disabled={status === "playing"} onClick={() => { setMyRole(i as 0 | 1); setMatched({}); }}
                className={`rounded-full px-3 py-1 ${myRole === i ? "bg-brand text-white" : "bg-slate-100"}`}>{r.avatar} {r.name}</button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold">Mode:</span>
          {([["shadow", "🔁 Shadowing – listen, then repeat"], ["karaoke", isTalk ? "🎤 Karaoke – my lines silent" : "🔇 Silent karaoke – I read"], ["listen", "👂 Listen to everything"], ["memory", "🧠 Memory – hide my words"]] as [Mode, string][]).map(([m, label]) => (
            <button key={m} disabled={status === "playing"} onClick={() => setMode(m)} className={`rounded-full px-3 py-1 ${mode === m ? "bg-brand text-white" : "bg-slate-100"}`}>{label}</button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <label className="flex items-center gap-2">Speed {prefs.rate.toFixed(2)}×
            <input type="range" min={0.5} max={1.3} step={0.05} value={prefs.rate} onChange={(e) => saveVoicePrefs({ rate: Number(e.target.value) })} />
          </label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={autoNext} onChange={(e) => setAutoNext(e.target.checked)} /> Hands-free (go on automatically)</label>
        </div>
        {!srAvailable && mode !== "listen" && <p className="rounded-lg bg-amber-50 p-2 text-sm text-amber-800">🗣️ This browser can&apos;t check your spoken words, so there is no score – but karaoke practice still works. For word checking use Chrome or Edge, or Safari on a recent iPhone.</p>}
        {srNote && <p className="rounded-lg bg-amber-50 p-2 text-sm text-amber-800">🗣️ {srNote}</p>}
        {camErr && <p className="rounded-lg bg-rose-50 p-2 text-sm text-rose-700">❌ {camErr}</p>}
        {props.tipSi && showSi && <p className="rounded-lg bg-blue-50 p-2 text-sm text-blue-900">💡 {props.tipSi}</p>}
        <p className="muted text-xs">Your words: {myWordCount}. Green = we heard it · yellow = say it now. Use a headset for best results.</p>
      </div>

      {/* Script */}
      <div className="card">
        <h2 className="h2 mb-2">📜 Script</h2>
        <ol className="space-y-2">
          {lines.map((l, i) => (
            <li key={i} ref={(el) => { lineRefs.current[i] = el; }} onClick={() => jump(i)}
              className={`cursor-pointer rounded-lg p-2 text-sm ${i === idx && status !== "idle" ? "bg-blue-50 ring-1 ring-brand" : "hover:bg-slate-50"}`}>
              {isTalk && <span className={`mr-2 font-semibold ${l.who === myRole ? "text-brand" : "text-slate-500"}`}>{roles![l.who].avatar} {roles![l.who].name}{l.who === myRole ? " (you)" : ""}:</span>}
              <span className="text-slate-800">
                {mode === "memory" && isMine(l) && status !== "done" && !(matched[i]?.every(Boolean))
                  ? words(l.text).map((w) => w[0] + w.slice(1).replace(/[A-Za-z]/g, "_")).join(" ")
                  : l.text}
              </span>
              {matched[i] && <span className="ml-2 text-xs font-semibold text-emerald-700">{Math.round((matched[i].filter(Boolean).length / matched[i].length) * 100)}%</span>}
              {showSi && l.si && <div className="text-xs text-slate-500">{l.si}</div>}
            </li>
          ))}
        </ol>
        <p className="muted mt-2 text-xs">Tap a line to start from there.</p>
      </div>
    </div>
  );
}
