"use client";

import { useActionState, useState } from "react";
import { saveContent } from "@/app/actions/admin-content";

const KINDS = ["EXPLANATION", "SINHALA", "EXAMPLES", "VOCABULARY", "AUDIO", "LISTENING", "SPEAKING", "READING", "WRITING", "EXERCISE", "KNOWLEDGE_CHECK", "HOMEWORK"];

/** JSON templates so admins can add any block type without code changes. */
const TEMPLATES: Record<string, unknown> = {
  EXPLANATION: { text: "Explain the rule here. Use **bold** for key words.", textSi: "සිංහල පැහැදිලි කිරීම" },
  SINHALA: { text: "Summary in English", textSi: "සිංහලෙන් සාරාංශය" },
  EXAMPLES: { items: [{ en: "I play cricket.", si: "මම ක්‍රිකට් ගහනවා." }] },
  VOCABULARY: { words: [{ word: "apple", meaning: "a round fruit", meaningSi: "ඇපල්", example: "I eat an apple." }] },
  AUDIO: { text: "Text read aloud by the browser (or set audioUrl).", transcriptVisible: true },
  LISTENING: { audioText: "Hello, my name is Anu.", questions: [{ id: "q1", type: "MCQ", prompt: "What is her name?", options: ["Anu", "Nimal"], answer: "Anu", explanation: "She says 'my name is Anu'." }] },
  SPEAKING: { prompt: "Introduce yourself.", modelAnswer: "Hello, my name is Kamal.", targetPhrases: ["my name is"], tipsSi: "සෙමින් පැහැදිලිව කතා කරන්න." },
  READING: { passage: "Short text…", questions: [{ id: "q1", type: "TRUE_FALSE", prompt: "Statement", answer: "True" }] },
  WRITING: { prompt: "Describe the chart.", minWords: 50, structure: ["Introduction", "Overview", "Details"], chart: { type: "bar", title: "Title", labels: ["A", "B"], series: [{ name: "2024", values: [10, 20] }], unit: "%" }, checklist: ["Capital letters", "Full stops"] },
  EXERCISE: { instructions: "Choose the correct answer.", questions: [{ id: "q1", type: "FILL_BLANK", prompt: "She ___ (play) tennis.", answer: ["plays"] }] },
  KNOWLEDGE_CHECK: { questions: [{ id: "q1", type: "ORDERING", prompt: "Put the words in order", options: ["I", "school", "go", "to"], answer: ["I", "go", "to", "school"] }] },
  HOMEWORK: { text: "Write 5 sentences about your family.", textSi: "ඔබේ පවුල ගැන වාක්‍ය 5ක් ලියන්න." },
};

type C = { id: string; kind: string; title: string; skill: string | null; mandatory: boolean; body: string } | null;

export function ContentEditor({ sessionId, content }: { sessionId: string; content: C }) {
  const [state, action, pending] = useActionState(saveContent.bind(null, sessionId, content?.id ?? null), undefined);
  const [kind, setKind] = useState(content?.kind ?? "EXPLANATION");
  const [body, setBody] = useState(content?.body ?? JSON.stringify(TEMPLATES.EXPLANATION, null, 2));
  return (
    <form action={action} className="grid gap-2 sm:grid-cols-4">
      <select name="kind" value={kind} onChange={(e) => { setKind(e.target.value); if (!content) setBody(JSON.stringify(TEMPLATES[e.target.value], null, 2)); }} className="input">{KINDS.map((k) => <option key={k}>{k}</option>)}</select>
      <input name="title" defaultValue={content?.title} className="input sm:col-span-2" placeholder="Block title" required />
      <select name="skill" defaultValue={content?.skill ?? ""} className="input"><option value="">No skill</option>{["LISTENING", "SPEAKING", "READING", "WRITING", "GRAMMAR", "VOCABULARY", "PRONUNCIATION"].map((k) => <option key={k}>{k}</option>)}</select>
      <textarea name="body" value={body} onChange={(e) => setBody(e.target.value)} rows={10} className="input font-mono text-xs sm:col-span-4" />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="mandatory" defaultChecked={content?.mandatory ?? true} /> Mandatory</label>
      <button className="btn sm:col-span-3" disabled={pending}>{pending ? "Saving…" : content ? "Save block" : "Add block"}</button>
      {state && "error" in state && <p className="text-sm text-rose-600 sm:col-span-4">{state.error}</p>}
      {state && "ok" in state && <p className="text-sm text-emerald-600 sm:col-span-4">{state.ok}</p>}
    </form>
  );
}
