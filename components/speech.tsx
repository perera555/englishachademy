"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

/* ------------------------------------------------------------------ *
 * Voice & audio-device preferences (saved in this browser)
 * Works with built-in, wired, USB and Bluetooth / hands-free headsets.
 * ------------------------------------------------------------------ */

export type VoicePrefs = {
  voiceURI: string;   // chosen English voice for read-aloud ("" = automatic)
  rate: number;       // read-aloud speed
  micId: string;      // microphone deviceId ("" = system default)
  speakerId: string;  // speaker / headset deviceId ("" = system default)
  handsFree: boolean; // auto-stop recording when you stop talking
};

const KEY = "ema_voice_prefs";
const DEFAULTS: VoicePrefs = { voiceURI: "", rate: 0.9, micId: "", speakerId: "", handsFree: false };
let cache: VoicePrefs | null = null;
const listeners = new Set<() => void>();

function readPrefs(): VoicePrefs {
  if (cache) return cache;
  try { cache = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { cache = DEFAULTS; }
  return cache!;
}
export function saveVoicePrefs(p: Partial<VoicePrefs>) {
  cache = { ...readPrefs(), ...p };
  localStorage.setItem(KEY, JSON.stringify(cache));
  listeners.forEach((l) => l());
}
export function useVoicePrefs(): VoicePrefs {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); const s = (e: StorageEvent) => { if (e.key === KEY) { cache = null; cb(); } }; window.addEventListener("storage", s); return () => { listeners.delete(cb); window.removeEventListener("storage", s); }; },
    readPrefs,
    () => DEFAULTS,
  );
}

function pickVoice(uri: string): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis?.getVoices() ?? [];
  return voices.find((v) => v.voiceURI === uri) ?? voices.find((v) => v.lang === "en-GB") ?? voices.find((v) => v.lang.startsWith("en"));
}

const FEMALE = /female|woman|samantha|karen|serena|moira|tessa|fiona|victoria|zira|hazel|susan|sonia|libby|aria|jenny|emma|natasha|kate|google uk english female|google us english/i;
const MALE = /\bmale\b|daniel|oliver|arthur|george|ryan|david|mark|guy|thomas|alex|fred|rishi|google uk english male/i;

/** An English voice for a character (f / m), falling back to the student's chosen voice. Shared by the Practice Studio. */
export function voiceFor(gender: "f" | "m"): SpeechSynthesisVoice | undefined {
  const voices = (window.speechSynthesis?.getVoices() ?? []).filter((v) => v.lang.toLowerCase().startsWith("en"));
  const re = gender === "f" ? FEMALE : MALE;
  return voices.find((v) => re.test(v.name) && v.lang === "en-GB") ?? voices.find((v) => re.test(v.name)) ?? pickVoice(readPrefs().voiceURI);
}
export const currentRate = () => readPrefs().rate;

/** Read text aloud with the student's chosen voice and speed. Plays through the system's current output (e.g. a connected Bluetooth headset). */
export function speak(text: string, opts: { rate?: number; onEnd?: () => void } = {}) {
  const synth = window.speechSynthesis; if (!synth) { opts.onEnd?.(); return; }
  const p = readPrefs();
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const v = pickVoice(p.voiceURI);
  if (v) u.voice = v;
  u.lang = v?.lang ?? "en-GB";
  u.rate = opts.rate ?? p.rate;
  u.onend = () => opts.onEnd?.();
  u.onerror = () => opts.onEnd?.();
  synth.speak(u);
}

/** Route an <audio>/<video> element to the chosen speaker/headset where the browser supports it. */
function useSink(ref: React.RefObject<HTMLMediaElement | null>, speakerId: string) {
  useEffect(() => {
    const el = ref.current as (HTMLMediaElement & { setSinkId?: (id: string) => Promise<void> }) | null;
    if (el?.setSinkId) el.setSinkId(speakerId).catch(() => {});
  }, [ref, speakerId]);
}

export function SinkAudio(props: React.AudioHTMLAttributes<HTMLAudioElement>) {
  const ref = useRef<HTMLAudioElement>(null);
  useSink(ref, useVoicePrefs().speakerId);
  return <audio ref={ref} {...props} />;
}
function SinkVideo(props: React.VideoHTMLAttributes<HTMLVideoElement>) {
  const ref = useRef<HTMLVideoElement>(null);
  useSink(ref, useVoicePrefs().speakerId);
  return <video ref={ref} {...props} />;
}

/** Lists microphones and speakers, refreshing when a Bluetooth / USB headset connects or disconnects. */
function useDevices() {
  const [mics, setMics] = useState<MediaDeviceInfo[]>([]);
  const [speakers, setSpeakers] = useState<MediaDeviceInfo[]>([]);
  const [allowed, setAllowed] = useState(false);
  const refresh = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    const d = await navigator.mediaDevices.enumerateDevices();
    setMics(d.filter((x) => x.kind === "audioinput"));
    setSpeakers(d.filter((x) => x.kind === "audiooutput"));
    setAllowed(d.some((x) => x.label));
  }, []);
  useEffect(() => {
    refresh();
    navigator.mediaDevices?.addEventListener?.("devicechange", refresh);
    return () => navigator.mediaDevices?.removeEventListener?.("devicechange", refresh);
  }, [refresh]);
  const askPermission = async () => {
    try { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); s.getTracks().forEach((t) => t.stop()); } catch { /* denied */ }
    refresh();
  };
  return { mics, speakers, allowed, askPermission };
}

function useVoices() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    const synth = window.speechSynthesis; if (!synth) return;
    const load = () => setVoices(synth.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en")));
    load(); synth.addEventListener("voiceschanged", load);
    return () => synth.removeEventListener("voiceschanged", load);
  }, []);
  return voices;
}

const isBt = (label: string) => /bluetooth|airpods|buds|hands-?free|headset|bt\b|wh-|jabra|jbl|bose|beats/i.test(label);

/** Voice, speed, microphone, speaker/headset and hands-free settings. */
export function VoiceSettings({ compact = false }: { compact?: boolean }) {
  const p = useVoicePrefs();
  const voices = useVoices();
  const { mics, speakers, allowed, askPermission } = useDevices();
  const canPickSpeaker = typeof HTMLMediaElement !== "undefined" && "setSinkId" in HTMLMediaElement.prototype;
  const devLabel = (d: MediaDeviceInfo, i: number, kind: string) => `${isBt(d.label) ? "🎧 " : ""}${d.label || `${kind} ${i + 1}`}`;
  return (
    <div className={`space-y-3 ${compact ? "text-sm" : ""}`}>
      {!allowed && (
        <button type="button" className="btn-outline btn-sm" onClick={askPermission}>🎙️ Allow microphone &amp; find my headsets</button>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">Microphone</label>
          <select className="input" value={p.micId} onChange={(e) => saveVoicePrefs({ micId: e.target.value })}>
            <option value="">System default</option>
            {mics.filter((d) => d.deviceId && d.deviceId !== "default").map((d, i) => <option key={d.deviceId} value={d.deviceId}>{devLabel(d, i, "Microphone")}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Speaker / headset</label>
          {canPickSpeaker ? (
            <select className="input" value={p.speakerId} onChange={(e) => saveVoicePrefs({ speakerId: e.target.value })}>
              <option value="">System default</option>
              {speakers.filter((d) => d.deviceId && d.deviceId !== "default").map((d, i) => <option key={d.deviceId} value={d.deviceId}>{devLabel(d, i, "Speaker")}</option>)}
            </select>
          ) : <p className="muted text-xs">This browser plays through the device&apos;s current output. Connect your Bluetooth headset in your phone/computer settings and it will be used automatically.</p>}
        </div>
        <div>
          <label className="label">Teacher voice</label>
          <select className="input" value={p.voiceURI} onChange={(e) => saveVoicePrefs({ voiceURI: e.target.value })}>
            <option value="">Automatic (British English)</option>
            {voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}
          </select>
        </div>
        <div>
          <label className="label">Speaking speed: {p.rate.toFixed(2)}×</label>
          <input type="range" min={0.5} max={1.3} step={0.05} value={p.rate} onChange={(e) => saveVoicePrefs({ rate: Number(e.target.value) })} className="w-full" />
        </div>
      </div>
      <label className="flex items-start gap-2">
        <input type="checkbox" className="mt-1" checked={p.handsFree} onChange={(e) => saveVoicePrefs({ handsFree: e.target.checked })} />
        <span><b>Hands-free mode</b> — after you press record once, recording stops by itself when you stop talking. Your headset&apos;s play/pause button also starts and stops recording, where the device supports it.</span>
      </label>
      <button type="button" className="btn-outline btn-sm" onClick={() => speak("Hello! This is your English Master teacher. Can you hear me clearly?")}>🔊 Test voice</button>
      <p className="muted text-xs">Settings are saved on this device. Bluetooth headsets marked 🎧 appear when connected.</p>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Listen button
 * ------------------------------------------------------------------ */

/** Plays an uploaded audio file, or reads text with the chosen voice. */
export function ListenButton({ text, audioUrl, label = "▶ Listen", rate }: { text: string; audioUrl?: string | null; label?: string; rate?: number }) {
  const [playing, setPlaying] = useState(false);
  const p = useVoicePrefs();
  if (audioUrl) return <SinkAudio controls src={audioUrl} className="w-full" />;
  return (
    <span className="inline-flex gap-2">
      <button type="button" className="btn-outline btn-sm" onClick={() => { setPlaying(true); speak(text, { rate: rate ?? p.rate, onEnd: () => setPlaying(false) }); }}>{playing ? "🔊 Playing…" : label}</button>
      <button type="button" className="btn-outline btn-sm" onClick={() => { setPlaying(true); speak(text, { rate: 0.6, onEnd: () => setPlaying(false) }); }}>🐢 Slow</button>
      {playing && <button type="button" className="btn-outline btn-sm" onClick={() => { window.speechSynthesis?.cancel(); setPlaying(false); }}>⏹</button>}
    </span>
  );
}

/* ------------------------------------------------------------------ *
 * Recorder
 * ------------------------------------------------------------------ */

type SR = {
  start: () => void; stop: () => void; continuous: boolean; interimResults: boolean; lang: string;
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

/** iPhone / iPad (including iPadOS that reports itself as a Mac). */
const isIOS = () => typeof navigator !== "undefined" &&
  (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1));

/** Pick a recording format this browser can both record and play back (iPhone needs MP4). */
function pickMime(video: boolean): string | undefined {
  if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) return undefined;
  const list = video ? ["video/mp4", "video/webm;codecs=vp8,opus", "video/webm"] : ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/aac"];
  return list.find((t) => MediaRecorder.isTypeSupported(t));
}

/** File name with the right extension for a recording (iPhone records MP4, most others WebM). */
export function recordingFileName(blob: Blob, base: string) {
  const video = blob.type.startsWith("video");
  const ext = blob.type.includes("mp4") ? (video ? "mp4" : "m4a") : blob.type.includes("aac") ? "aac" : blob.type.includes("ogg") ? "ogg" : "webm";
  return `${base}${video ? "-video" : ""}.${ext}`;
}

const SPEECH_ERRORS: Record<string, string> = {
  "not-allowed": "Speech recognition is blocked. Allow microphone / speech recognition in your browser settings, or type what you said below.",
  "service-not-allowed": "Speech recognition is not available in this browser. Please type what you said below.",
  "no-speech": "We didn't hear any speech. Speak a little louder or closer to the microphone, or type what you said below.",
  "audio-capture": "No microphone was found for speech recognition. Check your headset, or type what you said below.",
  network: "Speech recognition needs an internet connection. Please type what you said below.",
};

export type RecordMode = "audio" | "video";

/**
 * Records microphone audio, or camera + microphone video (MediaRecorder), using the chosen
 * microphone (including Bluetooth / hands-free headsets), with a live transcript where supported.
 * Hands-free mode stops automatically after ~2.5 s of silence once speech is heard.
 */
export function useRecorder() {
  const prefs = useVoicePrefs();
  const [recording, setRecording] = useState(false);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [transcript, setTranscript] = useState("");
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string>();
  const [mode, setMode] = useState<RecordMode>("audio");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [level, setLevel] = useState(0);
  const [speechError, setSpeechError] = useState<string>();
  const rec = useRef<MediaRecorder | null>(null);
  const sr = useRef<SR | null>(null);
  const started = useRef(0);
  const vad = useRef<{ ctx: AudioContext; raf: number } | null>(null);

  const stopVad = () => { if (vad.current) { cancelAnimationFrame(vad.current.raf); vad.current.ctx.close().catch(() => {}); vad.current = null; } setLevel(0); };
  useEffect(() => () => { rec.current?.stream.getTracks().forEach((t) => t.stop()); stopVad(); }, []);

  const stop = useCallback(() => {
    if (rec.current?.state === "recording") rec.current.stop();
    sr.current?.stop(); stopVad();
    setDuration(Math.round((Date.now() - started.current) / 1000)); setRecording(false);
  }, []);

  async function start() {
    setError(undefined); setSpeechError(undefined); setBlob(null); setTranscript("");
    window.speechSynthesis?.cancel();
    const audio: MediaTrackConstraints = { echoCancellation: true, noiseSuppression: true, autoGainControl: true, ...(prefs.micId ? { deviceId: { exact: prefs.micId } } : {}) };
    try {
      let s: MediaStream;
      try {
        s = await navigator.mediaDevices.getUserMedia(mode === "video" ? { audio, video: { width: 640, height: 480 } } : { audio });
      } catch (e) {
        // Chosen headset disconnected? Fall back to the default microphone.
        if (!prefs.micId) throw e;
        saveVoicePrefs({ micId: "" });
        s = await navigator.mediaDevices.getUserMedia(mode === "video" ? { audio: true, video: { width: 640, height: 480 } } : { audio: true });
      }
      setStream(s);
      const chunks: Blob[] = [];
      const mime = pickMime(mode === "video");
      const mr = mime ? new MediaRecorder(s, { mimeType: mime }) : new MediaRecorder(s);
      mr.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };
      mr.onstop = () => {
        s.getTracks().forEach((t) => t.stop()); setStream(null);
        const type = mr.mimeType || chunks[0]?.type || mime || (mode === "video" ? "video/mp4" : "audio/mp4");
        const out = new Blob(chunks, { type });
        if (out.size === 0) { setError("Recording failed – nothing was recorded. Check that the microphone is allowed and not used by another app, then press Record again."); return; }
        setBlob(out);
      };
      mr.start(1000); rec.current = mr; started.current = Date.now(); setRecording(true);

      // Live level meter + hands-free silence detection
      try {
        const ctx = new AudioContext();
        const an = ctx.createAnalyser(); an.fftSize = 512;
        ctx.createMediaStreamSource(s).connect(an);
        const buf = new Uint8Array(an.fftSize);
        let heard = false, quietSince = 0;
        const tick = () => {
          an.getByteTimeDomainData(buf);
          let sum = 0; for (const v of buf) { const x = (v - 128) / 128; sum += x * x; }
          const rms = Math.sqrt(sum / buf.length);
          setLevel(Math.min(1, rms * 6));
          if (readPrefs().handsFree) {
            const now = Date.now();
            if (rms > 0.04) { heard = true; quietSince = 0; }
            else if (heard) { quietSince ||= now; if (now - quietSince > 2500) { stop(); return; } }
            if (now - started.current > 120_000) { stop(); return; } // 2-minute safety limit
          }
          if (vad.current) vad.current.raf = requestAnimationFrame(tick);
        };
        vad.current = { ctx, raf: requestAnimationFrame(tick) };
      } catch { /* meter optional */ }

      const Ctor = (window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR }).SpeechRecognition
        ?? (window as unknown as { webkitSpeechRecognition?: new () => SR }).webkitSpeechRecognition;
      if (isIOS()) {
        // iPhone/iPad cannot record and recognise speech at the same time – recognition would break the recording.
        setSpeechError("On iPhone and iPad, automatic speech recognition can't run while recording. Your recording is saved – please type what you said in the box below.");
      } else if (!Ctor) {
        setSpeechError("This browser can't recognise speech automatically. Your recording is saved – please type what you said in the box below (Chrome or Edge can recognise speech).");
      } else {
        const r = new Ctor(); r.lang = "en-US"; r.continuous = true; r.interimResults = true;
        r.onresult = (e) => { setSpeechError(undefined); setTranscript(Array.from(e.results).map((x) => x[0].transcript).join(" ")); };
        r.onerror = (e) => { if (e.error !== "aborted") setSpeechError(SPEECH_ERRORS[e.error] ?? "Speech recognition failed. Please type what you said in the box below."); };
        try { r.start(); sr.current = r; } catch { setSpeechError("Speech recognition could not start. Please type what you said in the box below."); }
      }
    } catch {
      setError(mode === "video" ? "Camera or microphone not available. Allow access, or switch to audio only." : "Microphone not available. Allow microphone access (or reconnect your headset) and try again.");
    }
  }
  return { recording, blob, transcript, setTranscript, duration, error, speechError, start, stop, mode, setMode, stream, level, handsFree: prefs.handsFree };
}

/** Mode switch, device settings, live level, camera preview and playback. Shared by session speaking tasks and speaking exams. */
export function RecorderControls({ r }: { r: ReturnType<typeof useRecorder> }) {
  const preview = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (preview.current) preview.current.srcObject = r.stream; }, [r.stream]);
  const [url, setUrl] = useState<string | null>(null);
  const [playError, setPlayError] = useState(false);
  useEffect(() => {
    setPlayError(false);
    if (!r.blob) { setUrl(null); return; }
    const u = URL.createObjectURL(r.blob); setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [r.blob]);

  // Headset / keyboard media buttons toggle recording in hands-free mode (where supported).
  const { recording, start, stop, handsFree } = r;
  useEffect(() => {
    const ms = navigator.mediaSession; if (!ms || !handsFree) return;
    const toggle = () => (recording ? stop() : start());
    for (const a of ["play", "pause", "stop"] as MediaSessionAction[]) { try { ms.setActionHandler(a, toggle); } catch { /* unsupported */ } }
    return () => { for (const a of ["play", "pause", "stop"] as MediaSessionAction[]) { try { ms.setActionHandler(a, null); } catch { /* unsupported */ } } };
  }, [recording, start, stop, handsFree]);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex overflow-hidden rounded-lg border border-slate-300 text-xs">
          {(["audio", "video"] as const).map((m) => (
            <button key={m} type="button" disabled={r.recording} onClick={() => r.setMode(m)}
              className={`px-3 py-1.5 font-semibold ${r.mode === m ? "bg-brand text-white" : "bg-white text-slate-600"}`}>
              {m === "audio" ? "🎙️ Mic only" : "🎥 Camera + mic"}
            </button>
          ))}
        </div>
        {!r.recording ? <button type="button" className="btn btn-sm" onClick={r.start}>{r.blob ? "⟳ Record again" : "● Start recording"}</button>
          : <button type="button" className="btn btn-sm bg-rose-600 hover:bg-rose-700" onClick={r.stop}>⏹ Stop</button>}
        {r.recording && (
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-rose-600">
            ● {r.handsFree ? "Listening… stops when you finish" : "Recording…"}
            <span className="h-2 w-20 overflow-hidden rounded bg-slate-200"><span className="block h-full bg-emerald-500 transition-[width]" style={{ width: `${Math.round(r.level * 100)}%` }} /></span>
          </span>
        )}
        {r.handsFree && !r.recording && <span className="text-xs font-semibold text-emerald-700">🎧 Hands-free on</span>}
      </div>
      {r.recording && r.mode === "video" && <video ref={preview} autoPlay muted playsInline className="w-full max-w-sm rounded-lg bg-black" />}
      {url && !r.recording && (r.blob!.type.startsWith("video")
        ? <SinkVideo key={url} controls playsInline src={url} className="w-full max-w-sm rounded-lg bg-black" onError={() => setPlayError(true)} />
        : <SinkAudio key={url} controls src={url} onError={() => setPlayError(true)} />)}
      {playError && r.blob && !r.recording && (
        <p className="rounded-lg bg-amber-50 p-2 text-sm text-amber-800">⚠️ This device can&apos;t play the recording back, but it was recorded ({Math.round(r.blob.size / 1024)} KB) and will be saved when you submit.</p>
      )}
      {r.error && <p className="rounded-lg bg-rose-50 p-2 text-sm text-rose-700">❌ {r.error}</p>}
      {r.speechError && <p className="rounded-lg bg-amber-50 p-2 text-sm text-amber-800">🗣️ {r.speechError}</p>}
      {!r.recording && r.blob && !r.transcript.trim() && !r.speechError && (
        <p className="rounded-lg bg-amber-50 p-2 text-sm text-amber-800">🗣️ We couldn&apos;t recognise any words. Please type what you said in the box below, or record again closer to the microphone.</p>
      )}
      <details className="rounded-lg border border-slate-200 bg-slate-50 p-2">
        <summary className="cursor-pointer text-xs font-semibold text-slate-600">🎧 Microphone, headset, Bluetooth &amp; hands-free settings</summary>
        <div className="pt-3"><VoiceSettings compact /></div>
      </details>
    </div>
  );
}
