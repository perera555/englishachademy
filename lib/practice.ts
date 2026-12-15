import "server-only";
import { db } from "./db";
import { DIALOGUES, MONOLOGUES } from "./practice-data";
import { VOICES } from "./voices-data";
import { WORLD_TALKS, fmtLen } from "./world-talks";
import type { ChartSpec } from "./content-types";

export type PracticeKind = "talk" | "voices" | "world" | "intro" | "essay" | "graph" | "speech" | "passage";

export const PRACTICE_TABS: { kind: PracticeKind; label: string; blurb: string }[] = [
  { kind: "talk", label: "💬 Conversations", blurb: "Role-play karaoke: the other person speaks, your lines light up silently – say them. Swap roles and practise again." },
  { kind: "voices", label: "🎙️ Commentary, airline & movies", blurb: "Cricket and wrestling commentary, pilot and cabin-crew announcements, movie-style scenes and TV news – speak with energy and confidence. Pick a role and shadow it." },
  { kind: "world", label: "🌍 World Talks (TED)", blurb: "Real TED talks from speakers all over the world (3–22 minutes, most 10–15). Watch with English subtitles, shadow short parts, then record a 1-minute summary." },
  { kind: "intro", label: "🙋 Self-introduction", blurb: "Introduce yourself, interviews and presentations – read along, then say it with your own details." },
  { kind: "graph", label: "📊 Graph explanations", blurb: "Read model descriptions of bar, line and pie charts and tables aloud while looking at the graph." },
  { kind: "essay", label: "📝 Essays & paragraphs", blurb: "Model emails, paragraphs and essays from every level – read them aloud karaoke-style." },
  { kind: "speech", label: "🎤 Model talks", blurb: "The model speaking answers from every session." },
  { kind: "passage", label: "📖 Reading passages", blurb: "Every reading passage – read aloud to build fluency and pronunciation." },
];

export const sentences = (text: string) =>
  text.split(/\n+/).flatMap((p) => p.match(/[^.!?]+[.!?]+["”’]?|[^.!?]+$/g) ?? []).map((s) => s.trim()).filter((s) => s.length > 1);

type DbItem = { kind: PracticeKind; id: string; title: string; level: number; levelName: string; course: string; preview: string };

/** Read-along items built from course content (model essays, graph descriptions, model talks, passages). */
export async function contentPracticeItems(): Promise<DbItem[]> {
  const rows = await db.sessionContent.findMany({
    where: { kind: { in: ["WRITING", "SPEAKING", "READING"] }, session: { module: { course: { published: true } } } },
    select: { id: true, kind: true, body: true, session: { select: { number: true, title: true, module: { select: { order: true, course: { select: { title: true, order: true, level: { select: { order: true, name: true } } } } } } } } },
  });
  const out: DbItem[] = [];
  for (const r of rows) {
    const b = r.body as { modelAnswer?: string; passage?: string; chart?: ChartSpec };
    const text = r.kind === "READING" ? b.passage : b.modelAnswer;
    if (!text || text.split(/\s+/).length < 8) continue;
    const kind: PracticeKind = r.kind === "READING" ? "passage" : r.kind === "SPEAKING" ? "speech" : b.chart ? "graph" : "essay";
    const c = r.session.module.course;
    out.push({ kind, id: r.id, title: r.session.title, level: c.level.order, levelName: c.level.name, course: c.title, preview: text.slice(0, 110) });
  }
  return out.sort((a, b) => a.level - b.level || a.course.localeCompare(b.course) || a.title.localeCompare(b.title));
}

export async function practiceCatalog() {
  const content = await contentPracticeItems();
  const items = [
    ...DIALOGUES.map((d) => ({ kind: "talk" as const, id: d.id, title: d.title, level: d.level, preview: d.setting, scene: d.scene })),
    ...VOICES.map((d) => ({ kind: "voices" as const, id: d.id, title: d.title, level: d.level, preview: d.setting, scene: d.scene })),
    ...WORLD_TALKS.map((t) => ({ kind: "world" as const, id: t.slug, title: `${t.title} – ${t.speaker}`, level: t.level, preview: `${t.from} · ${t.topic} · ${fmtLen(t.sec)} min`, scene: "🌍" })),
    ...MONOLOGUES.map((m) => ({ kind: "intro" as const, id: m.id, title: m.title, level: m.level, preview: m.text.slice(0, 110), scene: m.scene })),
    ...content.map((c) => ({ kind: c.kind, id: c.id, title: c.title, level: c.level, preview: c.preview, scene: c.kind === "graph" ? "📊" : c.kind === "essay" ? "📝" : c.kind === "speech" ? "🎤" : "📖" })),
  ];
  return items;
}

/** Everything the player needs for one practice item, or null. */
export async function practiceItem(kind: string, id: string) {
  if (kind === "talk" || kind === "voices") {
    const d = (kind === "talk" ? DIALOGUES : VOICES).find((x) => x.id === id);
    return d ? { kind: kind as PracticeKind, refId: d.id, title: d.title, scene: d.scene, setting: d.setting, settingSi: d.settingSi, roles: d.roles, lines: d.lines, chart: null, tipSi: undefined } : null;
  }
  if (kind === "intro") {
    const m = MONOLOGUES.find((x) => x.id === id);
    return m ? { kind: "intro" as const, refId: m.id, title: m.title, scene: m.scene, setting: "Read along, then say it again with your own details.", settingSi: undefined, roles: null, lines: sentences(m.text).map((text) => ({ who: 0 as const, text })), chart: null, tipSi: m.tipSi } : null;
  }
  if (!["essay", "graph", "speech", "passage"].includes(kind)) return null;
  const c = await db.sessionContent.findUnique({ where: { id }, include: { session: { select: { title: true } } } });
  if (!c) return null;
  const b = c.body as { modelAnswer?: string; passage?: string; chart?: ChartSpec; prompt?: string; tipsSi?: string };
  const text = c.kind === "READING" ? b.passage : b.modelAnswer;
  if (!text) return null;
  const k = c.kind === "READING" ? "passage" : c.kind === "SPEAKING" ? "speech" : b.chart ? "graph" : "essay";
  if (k !== kind) return null;
  const label = { essay: "Model writing", graph: "Graph explanation", speech: "Model talk", passage: "Reading passage" }[k];
  return {
    kind: k as PracticeKind, refId: c.id, title: `${label}: ${c.session.title}`, scene: k === "graph" ? "📊" : k === "essay" ? "📝" : k === "speech" ? "🎤" : "📖",
    setting: b.prompt ? `Task: ${b.prompt.split("\n")[0]}` : undefined, settingSi: undefined, roles: null,
    lines: sentences(text).map((t) => ({ who: 0 as const, text: t })), chart: b.chart ?? null, tipSi: b.tipsSi,
  };
}
