"use client";

import { useState } from "react";
import { logPractice } from "@/app/actions/student";
import { RecorderControls, useRecorder } from "./speech";
import { PracticeBadge, readStats } from "./karaoke";
import { fmtLen, type WorldTalk } from "@/lib/world-talks";

export function WorldTalkPlayer({ talk, showSinhala }: { talk: WorldTalk; showSinhala: boolean }) {
  const r = useRecorder();
  const [done, setDone] = useState<string>();
  const [started] = useState(() => Date.now());

  function finish() {
    const key = `ema_practice_world_${talk.slug}`;
    const s = readStats("world", talk.slug);
    localStorage.setItem(key, JSON.stringify({ count: s.count + 1, best: s.best }));
    const sec = Math.min(Math.round((Date.now() - started) / 1000), 7200);
    logPractice({ kind: "world", refId: talk.slug, title: `${talk.title} – ${talk.speaker}`, score: null, durationSec: sec, lines: 1 }).catch(() => {});
    setDone(`Saved! You have practised this talk ${s.count + 1} time${s.count ? "s" : ""}.`);
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-blue-900 to-sky-700 p-4 text-white shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-sky-200">🌍 World Talks · TED</div>
            <h1 className="text-lg font-bold sm:text-2xl">{talk.title}</h1>
            <p className="text-sm text-sky-100">{talk.speaker} · {talk.from} · {talk.topic} · {fmtLen(talk.sec)} min</p>
          </div>
          <PracticeBadge kind="world" id={talk.slug} />
        </div>
        <div className="relative mt-4 aspect-video w-full overflow-hidden rounded-2xl bg-black">
          <iframe
            src={`https://embed.ted.com/talks/${talk.slug}?subtitle=en`}
            title={`${talk.title} – ${talk.speaker}`}
            className="absolute inset-0 h-full w-full"
            allow="autoplay; fullscreen; encrypted-media"
            allowFullScreen
          />
        </div>
        <p className="mt-2 text-xs text-sky-200">Turn on English subtitles with the CC button. Video © TED, shown with TED&apos;s embed player. If it doesn&apos;t load, <a className="underline" href={`https://www.ted.com/talks/${talk.slug}`} target="_blank" rel="noreferrer">open it on ted.com</a>.</p>
      </div>

      <div className="card space-y-2">
        <h2 className="h2">🔁 How to practise (shadowing)</h2>
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li><b>Watch</b> the whole talk once with English subtitles. Just enjoy it.</li>
          <li><b>Shadow</b>: choose a 1-minute part. Play 1–2 sentences, pause, and say them exactly the same way – same speed, stress and feeling. Repeat 3 times.</li>
          <li><b>Speak along</b>: play the same part again and speak <i>at the same time</i> as the speaker.</li>
          <li><b>Summarise</b>: record a 1-minute summary below and answer the question.</li>
        </ol>
        {showSinhala && <p className="rounded-lg bg-blue-50 p-2 text-sm text-blue-900">💡 මුලින් උපසිරැසි සමඟ නරඹන්න. ඉන්පසු වාක්‍ය 1–2ක් නවත්වා කථිකයා මෙන්ම නැවත කියන්න (shadowing). අවසානයේ මිනිත්තුවක සාරාංශයක් පටිගත කරන්න.</p>}
      </div>

      <div className="card space-y-3">
        <h2 className="h2">🎤 Your 1-minute summary</h2>
        <p className="rounded-lg bg-amber-50 p-2 text-sm text-amber-900"><b>Question:</b> {talk.ask}</p>
        <p className="muted text-xs">Useful phrases: &quot;In this talk, {talk.speaker} explains that…&quot; · &quot;The main idea is…&quot; · &quot;One example is…&quot; · &quot;I agree because…&quot;</p>
        <RecorderControls r={r} />
        {r.transcript && <p className="text-sm text-slate-600">We heard {r.transcript.split(/\s+/).filter(Boolean).length} words.</p>}
        <button className="btn" onClick={finish}>✅ I practised this talk</button>
        {done && <p className="text-sm font-semibold text-emerald-700">{done}</p>}
      </div>
    </div>
  );
}
