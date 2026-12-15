// Compact curriculum format used by prisma/seed.ts.
// Every session expands into 12 lesson blocks and 20 exams (1 gating Session Quiz + 19 practice exams).

export type Skill = "LISTENING" | "SPEAKING" | "READING" | "WRITING" | "GRAMMAR" | "VOCABULARY" | "PRONUNCIATION" | "SENTENCE_CONSTRUCTION" | "FLUENCY" | "SPELLING";
export type Rubric = "BEGINNER" | "ELEMENTARY" | "INTERMEDIATE" | "ADVANCED" | "IELTS" | "PTE";
export type Chart = { type: "bar" | "line" | "pie" | "table"; title: string; labels: string[]; series: { name: string; values: number[] }[]; unit?: string };

export type Sess = {
  t: string;                                   // title
  sum: string;                                 // one-line summary
  obj: string[];                               // learning objectives
  g: string;                                   // explanation in simple English
  si: string;                                  // Sinhala explanation
  v: [word: string, meaning: string, si: string, example: string][];
  ex: [en: string, si: string][];              // model sentences (also used for word-order questions)
  d: [blank: string, answer: string, wrong1: string, wrong2: string][]; // grammar drills, "___" marks the gap
  r: [passage: string, statements: [string, boolean][]];
  l: [audio: string, qs: [q: string, answer: string, wrong1: string, wrong2: string][]];
  sp: [prompt: string, model: string, targets: string[]];
  w: { prompt: string; min: number; model: string; structure?: string[]; chart?: Chart };
  hw: string;
  skills?: Skill[];
};

export type Mod = { title: string; desc: string; sessions: Sess[] };
export type CourseDef = { slug: string; title: string; desc: string; rubric?: Rubric; examType?: "IELTS" | "PTE"; modules: Mod[] };
export type LevelDef = { code: string; name: string; order: number; rubric: Rubric; courses: CourseDef[] };

export const chart = (type: Chart["type"], title: string, labels: string[], series: Chart["series"], unit?: string): Chart => ({ type, title, labels, series, unit });
