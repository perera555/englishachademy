/**
 * English Master Academy – seed.
 *
 * Builds the full zero-to-hero curriculum (8 levels, 11 courses, ~60 sessions). Every session gets
 * 12 lesson blocks and 20 exams (1 gating Session Quiz + 19 practice exams). Every level also gets
 * 20+ level-wide exams (daily, weekly, monthly, module, level test, course finals, IELTS/PTE mocks).
 *
 * Safe to re-run: existing courses (matched by slug) and accounts are left untouched.
 *   npx prisma db seed
 * Optional env: SEED_ADMIN_PASSWORD, SEED_TEACHER_PASSWORD, SEED_DEMO_PASSWORD
 */
import "dotenv/config";
import { randomBytes, randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";
import type { CourseDef, LevelDef, Rubric, Sess, Skill, Chart } from "./seed-data/types";
import { LEVELS_1_2 } from "./seed-data/level1-2";
import { LEVELS_3_5 } from "./seed-data/level3-5";
import { LEVELS_6_8 } from "./seed-data/level6-8";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
const LEVELS: LevelDef[] = [...LEVELS_1_2, ...LEVELS_3_5, ...LEVELS_6_8];

// ───────────── deterministic helpers ─────────────

function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function shuffle<T>(arr: T[], seed: string): T[] {
  const a = [...arr]; let x = hash(seed) || 1;
  for (let i = a.length - 1; i > 0; i--) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; const j = (x >>> 0) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ───────────── question pool ─────────────

type Cat = "vocab" | "vocabSi" | "spelling" | "grammar" | "grammarFill" | "ordering" | "reading" | "listening" | "speaking" | "writing";
type Item = {
  id: string; cat: Cat; skill: Skill; subskill: string; type: "MCQ" | "TRUE_FALSE" | "FILL_BLANK" | "ORDERING" | "WRITING" | "SPEAKING";
  levelCode: string; prompt: string; passage?: string; audioText?: string; chart?: Chart; options?: string[]; answer: unknown;
  explanation?: string; explanationSi?: string; marks: number; tags: string[];
};

function buildPool(s: Sess, key: string, levelCode: string): Item[] {
  const items: Item[] = [];
  const tags = [key, levelCode];
  const add = (it: Omit<Item, "id" | "levelCode" | "tags">) => items.push({ id: randomUUID(), levelCode, tags, ...it });

  s.v.forEach(([word, meaning, si, example], i) => {
    const others = s.v.filter((_, j) => j !== i);
    add({ cat: "vocab", skill: "VOCABULARY", subskill: "word meaning", type: "MCQ", prompt: `What does "${word}" mean?`,
      options: shuffle([meaning, ...others.slice(0, 3).map((o) => o[1])], key + word + "m"), answer: meaning,
      explanation: `"${word}" means ${meaning}. Example: ${example}`, explanationSi: `${word} = ${si}`, marks: 1 });
    add({ cat: "vocabSi", skill: "VOCABULARY", subskill: "translation", type: "MCQ", prompt: `Which English word means "${si}"?`,
      options: shuffle([word, ...shuffle(others, key + word).slice(0, 3).map((o) => o[0])], key + word + "s"), answer: word,
      explanation: `"${si}" in English is "${word}". Example: ${example}`, explanationSi: `${si} = ${word}`, marks: 1 });
    const re = new RegExp(`\\b${escapeRe(word)}\\b`, "i");
    const gapped = re.test(example) ? example.replace(re, "_____") : null;
    add({ cat: "spelling", skill: "SPELLING", subskill: "spelling", type: "FILL_BLANK",
      prompt: gapped ? `Type the missing word: ${gapped}  (hint: ${si})` : `Spell the English word for "${si}" (${meaning}).`,
      answer: [word], explanation: `Correct spelling: ${word}. ${example}`, explanationSi: `${si} = ${word}`, marks: 1 });
  });

  s.d.forEach(([blank, ans, w1, w2], i) => {
    const full = blank.includes("___") ? blank.replace("___", ans) : `${blank} ${ans}`;
    add({ cat: "grammar", skill: "GRAMMAR", subskill: s.t, type: "MCQ", prompt: `Choose the correct answer: ${blank}`,
      options: shuffle([ans, w1, w2], key + "g" + i), answer: ans, explanation: `Correct: ${full}`, explanationSi: `නිවැරදි පිළිතුර: ${ans}`, marks: 1 });
    if (!/which/i.test(blank) && ans.split(" ").length <= 3)
      add({ cat: "grammarFill", skill: "GRAMMAR", subskill: s.t, type: "FILL_BLANK", prompt: `Type the missing word(s): ${blank}`,
        answer: [ans], explanation: `Correct: ${full}`, explanationSi: `නිවැරදි පිළිතුර: ${ans}`, marks: 1 });
  });

  s.ex.forEach(([en, si], i) => {
    if (en.includes("/") || /[A-Z]{3,}/.test(en.replace(/^[A-Z]+\b/, ""))) return;
    const words = en.split(/\s+/);
    if (words.length < 3 || words.length > 12) return;
    let opts = shuffle(words, key + "o" + i);
    if (opts.join(" ") === words.join(" ")) opts = [...opts.slice(1), opts[0]];
    add({ cat: "ordering", skill: "SENTENCE_CONSTRUCTION", subskill: "word order", type: "ORDERING",
      prompt: `Put the words in the correct order to make a sentence. (${si})`, options: opts, answer: words,
      explanation: `Correct order: ${en}`, explanationSi: si, marks: 1 });
  });

  s.r[1].forEach(([st, tf], i) => add({ cat: "reading", skill: "READING", subskill: "true / false", type: "TRUE_FALSE",
    prompt: `Read the passage. True or False? ${st}`, passage: s.r[0], options: ["True", "False"], answer: tf ? "True" : "False",
    explanation: tf ? "The passage says this." : "The passage says something different.", explanationSi: tf ? "ඡේදයේ මෙය සඳහන් වේ." : "ඡේදයේ වෙනස් දෙයක් සඳහන් වේ.", marks: 1 }));

  s.l[1].forEach(([q, ans, w1, w2], i) => add({ cat: "listening", skill: "LISTENING", subskill: "listening for detail", type: "MCQ",
    prompt: `Listen and answer: ${q}`, audioText: s.l[0], options: shuffle([ans, w1, w2], key + "l" + i), answer: ans,
    explanation: `Transcript: ${s.l[0]}`, explanationSi: `පිළිතුර: ${ans}`, marks: 1 }));

  add({ cat: "speaking", skill: "SPEAKING", subskill: "speaking task", type: "SPEAKING", prompt: s.sp[0], answer: s.sp[2],
    explanation: `Model answer: ${s.sp[1]}`, explanationSi: `මෙම වචන භාවිතා කරන්න: ${s.sp[2].join(", ")}`, marks: 5 });

  add({ cat: "writing", skill: "WRITING", subskill: "writing task", type: "WRITING",
    prompt: s.w.prompt + (s.w.structure ? `\nStructure: ${s.w.structure.join(" → ")}` : "") + `\n(Minimum ${s.w.min} words)`,
    chart: s.w.chart, answer: { minWords: s.w.min }, explanation: `Model answer: ${s.w.model}`, marks: 10 });
  return items;
}

// ───────────── lesson blocks ─────────────

function lessonBlocks(s: Sess, key: string) {
  const q = (id: string, type: string, prompt: string, options: string[] | undefined, answer: string | string[], explanation?: string, explanationSi?: string) =>
    ({ id, type, prompt, options, answer, explanation, explanationSi });
  const drills = s.d.map(([b, a, w1, w2], i) => q(`d${i}`, "MCQ", b, shuffle([a, w1, w2], key + "ld" + i), a, `Correct: ${b.includes("___") ? b.replace("___", a) : a}`, `නිවැරදි පිළිතුර: ${a}`));
  const firstEx = s.ex.find(([en]) => !en.includes("/") && en.split(/\s+/).length <= 10);
  const check = [
    ...s.v.slice(0, 2).map(([w, m, si], i) => q(`k${i}`, "MCQ", `What does "${w}" mean?`, shuffle([m, ...s.v.filter((x) => x[0] !== w).slice(0, 2).map((x) => x[1])], key + "k" + i), m, `"${w}" = ${m}`, si)),
    ...s.d.slice(-2).map(([b, a], i) => q(`kf${i}`, /which/i.test(b) ? "MCQ" : "FILL_BLANK", b, /which/i.test(b) ? shuffle([a, s.d[s.d.length - 1 - i][2], s.d[s.d.length - 1 - i][3]], key + "kf" + i) : undefined, /which/i.test(b) ? a : [a], `Correct: ${a}`)),
    ...(firstEx ? [q("ko", "ORDERING", "Put the words in order.", shuffle(firstEx[0].split(/\s+/), key + "ko"), firstEx[0].split(/\s+/), firstEx[0], firstEx[1])] : []),
  ];
  const blocks: { kind: string; title: string; skill?: Skill; mandatory?: boolean; body: unknown }[] = [
    { kind: "EXPLANATION", title: "📘 Explanation", skill: "GRAMMAR", body: { text: s.g } },
    { kind: "SINHALA", title: "🇱🇰 සිංහලෙන් පැහැදිලි කිරීම (Sinhala explanation)", body: { text: s.si } },
    { kind: "EXAMPLES", title: "✏️ Examples", body: { items: s.ex.map(([en, si]) => ({ en, si })) } },
    { kind: "VOCABULARY", title: "📚 New words", skill: "VOCABULARY", body: { words: s.v.map(([word, meaning, meaningSi, example]) => ({ word, meaning, meaningSi, example })) } },
    { kind: "AUDIO", title: "🔊 Listen and repeat", skill: "PRONUNCIATION", body: { text: s.ex.map((e) => e[0]).join(" "), transcriptVisible: true } },
    { kind: "LISTENING", title: "🎧 Listening practice", skill: "LISTENING", body: { audioText: s.l[0], questions: s.l[1].map(([qq, a, w1, w2], i) => q(`l${i}`, "MCQ", qq, shuffle([a, w1, w2], key + "ll" + i), a, `Transcript: ${s.l[0]}`)) } },
    { kind: "READING", title: "📖 Reading practice", skill: "READING", body: { passage: s.r[0], questions: s.r[1].map(([st, tf], i) => q(`r${i}`, "TRUE_FALSE", st, ["True", "False"], tf ? "True" : "False")) } },
    { kind: "EXERCISE", title: "🧩 Grammar exercise", skill: "GRAMMAR", body: { instructions: "Choose the correct answer. Read the explanation after you check.", questions: drills } },
    { kind: "SPEAKING", title: "🎤 Speaking practice", skill: "SPEAKING", body: { prompt: s.sp[0], modelAnswer: s.sp[1], targetPhrases: s.sp[2], tipsSi: "පළමුව ආදර්ශ පිළිතුරට සවන් දී, පසුව ඔබේම වචනවලින් කතා කරන්න. වැරදි ගැන බය නොවන්න!" } },
    { kind: "WRITING", title: "📝 Writing practice", skill: "WRITING", body: { prompt: s.w.prompt, minWords: s.w.min, modelAnswer: s.w.model, structure: s.w.structure, chart: s.w.chart, checklist: ["Capital letters and full stops", "Correct verb forms", `At least ${s.w.min} words`, "Use the new words from this session"] } },
    { kind: "KNOWLEDGE_CHECK", title: "✅ Knowledge check", body: { instructions: "Quick check before your session exam.", questions: check } },
    { kind: "HOMEWORK", title: "🏠 Homework", mandatory: false, body: { text: s.hw } },
  ];
  return blocks;
}

// ───────────── exam composition ─────────────

type Recipe = [Cat, number][];
const PRACTICE: [string, string, Recipe][] = [
  ["Vocabulary Practice", "vocabulary", [["vocab", 6], ["vocabSi", 4]]],
  ["Grammar Practice", "grammar", [["grammar", 6], ["grammarFill", 4]]],
  ["Spelling Practice", "spelling", [["spelling", 6], ["vocabSi", 4]]],
  ["Sentence Building", "sentences", [["ordering", 4], ["grammar", 4]]],
  ["Reading Practice", "reading", [["reading", 3], ["vocab", 3], ["grammar", 2]]],
  ["Listening Practice", "listening", [["listening", 3], ["vocabSi", 3], ["grammar", 3]]],
  ["Mixed Practice A", "mixed", [["vocab", 2], ["grammar", 3], ["spelling", 2], ["ordering", 1], ["reading", 1], ["listening", 1]]],
  ["Writing Task", "writing", [["writing", 1], ["grammar", 3], ["ordering", 2]]],
  ["Speaking Task", "speaking", [["speaking", 1], ["listening", 2], ["vocab", 3]]],
  ["Vocabulary Challenge", "vocabulary", [["vocabSi", 6], ["spelling", 4]]],
  ["Grammar Challenge", "grammar", [["grammarFill", 5], ["grammar", 5]]],
  ["Mixed Practice B", "mixed", [["vocabSi", 2], ["grammarFill", 3], ["ordering", 2], ["reading", 2], ["listening", 1]]],
  ["Listening & Reading", "reading", [["listening", 2], ["reading", 3], ["vocab", 3]]],
  ["Sentence & Grammar Mastery", "sentences", [["ordering", 4], ["grammarFill", 3], ["grammar", 3]]],
  ["Mixed Practice C", "mixed", [["vocab", 3], ["grammar", 3], ["spelling", 2], ["reading", 1], ["listening", 1]]],
  ["Vocabulary & Spelling Test", "vocabulary", [["vocab", 4], ["spelling", 4], ["vocabSi", 2]]],
  ["Writing & Grammar", "writing", [["writing", 1], ["grammarFill", 4], ["spelling", 3]]],
  ["Speaking & Vocabulary", "speaking", [["speaking", 1], ["vocabSi", 4], ["listening", 2]]],
  ["Full Session Review", "mixed", [["vocab", 2], ["vocabSi", 1], ["spelling", 2], ["grammar", 3], ["grammarFill", 2], ["ordering", 2], ["reading", 2], ["listening", 2], ["writing", 1], ["speaking", 1]]],
];
const QUIZ: Recipe = [["vocab", 2], ["vocabSi", 1], ["spelling", 1], ["grammar", 3], ["grammarFill", 1], ["ordering", 1], ["reading", 1], ["listening", 1]];

/** Picks items by recipe from category lists, rotating the start point by `offset` so each exam differs. */
function compose(byCat: Map<Cat, Item[]>, recipe: Recipe, offset: number): Item[] {
  const out: Item[] = []; const used = new Set<string>();
  recipe.forEach(([cat, n], ci) => {
    const list = byCat.get(cat) ?? [];
    for (let i = 0, taken = 0; i < list.length && taken < n; i++) {
      const it = list[(offset * 2 + ci + i) % list.length];
      if (!used.has(it.id)) { used.add(it.id); out.push(it); taken++; }
    }
  });
  return out;
}
function groupByCat(items: Item[]): Map<Cat, Item[]> {
  const m = new Map<Cat, Item[]>();
  for (const it of items) { const l = m.get(it.cat) ?? []; l.push(it); m.set(it.cat, l); }
  return m;
}
/** Interleave items from several sessions so level exams cover every session. */
function interleave(pools: Item[][]): Item[] {
  const out: Item[] = []; const max = Math.max(0, ...pools.map((p) => p.length));
  for (let i = 0; i < max; i++) for (const p of pools) if (p[i]) out.push(p[i]);
  return out;
}

type AssessmentRow = {
  id: string; code: string; title: string; description: string; type: "DAILY" | "SESSION" | "MODULE" | "WEEKLY" | "MONTHLY" | "LEVEL" | "FINAL_COURSE" | "IELTS" | "PTE";
  category: string; rubric: Rubric; levelId?: string; courseId?: string; moduleId?: string; sessionId?: string;
  timeLimitMin: number; passMark: number; isFinalForCourse?: boolean;
};
const examRows: AssessmentRow[] = [];
const questionRows: { id: string; assessmentId: string; bankItemId: string; order: number; section?: string }[] = [];

function addExam(row: Omit<AssessmentRow, "id">, items: Item[]) {
  if (!items.length) return;
  const id = randomUUID();
  examRows.push({ id, ...row });
  items.forEach((it, i) => questionRows.push({ id: randomUUID(), assessmentId: id, bankItemId: it.id, order: i + 1, section: it.skill.charAt(0) + it.skill.slice(1).toLowerCase().replace("_", " ") }));
}

async function flush(bank: Item[]) {
  for (let i = 0; i < bank.length; i += 500) {
    await db.questionBankItem.createMany({
      data: bank.slice(i, i + 500).map((b) => ({
        id: b.id, skill: b.skill, subskill: b.subskill, type: b.type, levelCode: b.levelCode, prompt: b.prompt, passage: b.passage, audioText: b.audioText,
        chart: (b.chart ?? undefined) as never, options: (b.options ?? undefined) as never, answer: b.answer as never,
        explanation: b.explanation, explanationSi: b.explanationSi, marks: b.marks, tags: b.tags,
      })),
    });
  }
  for (let i = 0; i < examRows.length; i += 500) {
    await db.assessment.createMany({ data: examRows.slice(i, i + 500).map((a) => ({ ...a, maxAttempts: null, cooldownHours: 0, published: true, isFinalForCourse: a.isFinalForCourse ?? false })) });
  }
  for (let i = 0; i < questionRows.length; i += 2000) await db.assessmentQuestion.createMany({ data: questionRows.slice(i, i + 2000) });
  examRows.length = 0; questionRows.length = 0;
}

// ───────────── curriculum ─────────────

async function seedCourse(level: { id: string; code: string; rubric: Rubric }, c: CourseDef, order: number) {
  const rubric = c.rubric ?? level.rubric;
  const course = await db.course.create({ data: { slug: c.slug, title: c.title, description: c.desc, levelId: level.id, order, published: true, certRequireAllSessions: true, certMinFinalScore: 70 } });
  const bank: Item[] = [];
  const modulePools: { moduleId: string; title: string; pools: Item[][] }[] = [];
  let sessionCount = 0;

  for (const [mi, m] of c.modules.entries()) {
    const mod = await db.module.create({ data: { courseId: course.id, order: mi + 1, title: m.title, description: m.desc } });
    const pools: Item[][] = [];
    for (const [si, s] of m.sessions.entries()) {
      sessionCount++;
      const key = `${c.slug}-m${mi + 1}-s${String(si + 1).padStart(2, "0")}`;
      const session = await db.learningSession.create({
        data: {
          moduleId: mod.id, number: si + 1, title: s.t, summary: s.sum, objectives: s.obj,
          skills: (s.skills ?? ["LISTENING", "SPEAKING", "READING", "WRITING", "GRAMMAR", "VOCABULARY"]) as never,
          unlockRule: mi === 0 && si === 0 ? "OPEN" : "SEQUENTIAL", estimatedMinutes: 45,
          contents: { createMany: { data: lessonBlocks(s, key).map((b, i) => ({ order: i + 1, kind: b.kind as never, title: b.title, skill: (b.skill ?? null) as never, mandatory: b.mandatory ?? true, body: b.body as never })) } },
        },
      });
      const pool = buildPool(s, key, level.code);
      bank.push(...pool); pools.push(pool);
      const byCat = groupByCat(pool);
      const base = { rubric, levelId: level.id, courseId: course.id, moduleId: mod.id, sessionId: session.id };
      addExam({ ...base, code: `${key}-quiz`, title: `Session ${si + 1} Quiz: ${s.t}`, description: "Pass this quiz (70%+) to complete the session and unlock the next one. Unlimited retakes.", type: "SESSION", category: "mixed", timeLimitMin: 15, passMark: 70 }, compose(byCat, QUIZ, 0));
      PRACTICE.forEach(([title, category, recipe], pi) =>
        addExam({ ...base, code: `${key}-p${String(pi + 1).padStart(2, "0")}`, title: `${s.t} – ${title}`, description: `Practice exam ${pi + 1} of 19 for this session. Unlimited retakes; every result goes to your Result Sheet.`, type: "DAILY", category: `practice-${category}`, timeLimitMin: recipe.some(([k]) => k === "writing") ? 25 : 12, passMark: 70 }, compose(byCat, recipe, pi + 1)));
    }
    modulePools.push({ moduleId: mod.id, title: m.title, pools });
  }

  // Module exams + course final
  for (const mp of modulePools) {
    const byCat = groupByCat(interleave(mp.pools));
    addExam({ code: `${c.slug}-module-${mp.moduleId.slice(-6)}`, title: `Module Exam: ${mp.title}`, description: "Covers every session in this module.", type: "MODULE", category: "mixed", rubric, levelId: level.id, courseId: course.id, moduleId: mp.moduleId, timeLimitMin: 30, passMark: 70 },
      compose(byCat, [["vocab", 2], ["vocabSi", 2], ["spelling", 2], ["grammar", 4], ["grammarFill", 2], ["ordering", 2], ["reading", 2], ["listening", 2], ["writing", 1]], 0));
  }
  const all = groupByCat(interleave(modulePools.flatMap((m) => m.pools)));
  addExam({ code: `${c.slug}-final`, title: `Final Course Assessment: ${c.title}`, description: "Required for your certificate. Pass with 70%+ after completing every session.", type: "FINAL_COURSE", category: "mixed", rubric, levelId: level.id, courseId: course.id, timeLimitMin: 45, passMark: 70, isFinalForCourse: true },
    compose(all, [["vocab", 3], ["vocabSi", 2], ["spelling", 2], ["grammar", 5], ["grammarFill", 3], ["ordering", 2], ["reading", 3], ["listening", 3], ["writing", 1], ["speaking", 1]], 1));
  if (c.examType) {
    for (let k = 1; k <= 3; k++) {
      addExam({ code: `${c.slug}-mock-${k}`, title: `${c.examType} Mock Test ${k}: ${c.title}`, description: `Full ${c.examType}-style mock. Scores for speaking and writing are estimates, not official ${c.examType} results.`, type: c.examType, category: c.examType === "IELTS" ? "ielts-academic" : "pte-academic", rubric, levelId: level.id, courseId: course.id, timeLimitMin: 60, passMark: 65 },
        compose(all, [["listening", 4], ["reading", 4], ["vocab", 3], ["grammar", 4], ["ordering", 2], ["writing", 1], ["speaking", 1]], k + 3));
    }
  }
  await flush(bank);
  return { courseId: course.id, pools: modulePools.flatMap((m) => m.pools), sessionCount, bankCount: bank.length };
}

async function seedLevelExams(level: { id: string; code: string; name: string; rubric: Rubric }, pools: Item[][]) {
  const byCat = groupByCat(interleave(pools));
  const base = { rubric: level.rubric, levelId: level.id };
  const daily: [string, Recipe][] = [
    ["Vocabulary", [["vocab", 6], ["vocabSi", 4]]], ["Grammar", [["grammar", 6], ["grammarFill", 4]]], ["Listening", [["listening", 6], ["vocab", 2]]],
    ["Reading", [["reading", 6], ["vocab", 2]]], ["Sentence Building", [["ordering", 6], ["grammar", 2]]], ["Spelling", [["spelling", 8], ["vocabSi", 2]]],
    ["Pronunciation & Speaking", [["speaking", 1], ["listening", 4], ["vocabSi", 3]]],
  ];
  daily.forEach(([name, recipe], i) => addExam({ ...base, code: `${level.code}-daily-${i + 1}`, title: `Daily Test ${i + 1}: ${name}`, description: `A short daily ${name.toLowerCase()} test for ${level.name}.`, type: "DAILY", category: name.toLowerCase().split(" ")[0], timeLimitMin: 8, passMark: 70 }, compose(byCat, recipe, i)));
  for (let w = 1; w <= 7; w++)
    addExam({ ...base, code: `${level.code}-weekly-${w}`, title: `Weekly Test ${w}`, description: "Mixed weekly review of everything in this level so far.", type: "WEEKLY", category: "mixed", timeLimitMin: 20, passMark: 70 },
      compose(byCat, [["vocab", 2], ["vocabSi", 2], ["spelling", 2], ["grammar", 3], ["grammarFill", 2], ["ordering", 2], ["reading", 1], ["listening", 1]], w * 3));
  for (let mo = 1; mo <= 2; mo++)
    addExam({ ...base, code: `${level.code}-monthly-${mo}`, title: `Monthly Test ${mo}`, description: "Monthly progress exam with a writing task.", type: "MONTHLY", category: "mixed", timeLimitMin: 40, passMark: 70 },
      compose(byCat, [["vocab", 3], ["vocabSi", 2], ["spelling", 2], ["grammar", 4], ["grammarFill", 3], ["ordering", 2], ["reading", 2], ["listening", 2], ["writing", 1]], mo * 7));
  addExam({ ...base, code: `${level.code}-level-test`, title: `Level Test: ${level.name}`, description: "Pass this level test (70%+) to move up to the next level.", type: "LEVEL", category: "mixed", timeLimitMin: 60, passMark: 70 },
    compose(byCat, [["vocab", 3], ["vocabSi", 2], ["spelling", 3], ["grammar", 5], ["grammarFill", 3], ["ordering", 3], ["reading", 3], ["listening", 3], ["writing", 1], ["speaking", 1]], 11));
  await flush([]);
}

// ───────────── accounts ─────────────

const SEQ_SQL = (key: number) => db.$queryRaw<{ lastValue: number }[]>`
  INSERT INTO "StudentSequence" ("year", "lastValue", "updatedAt") VALUES (${key}, 1, now())
  ON CONFLICT ("year") DO UPDATE SET "lastValue" = "StudentSequence"."lastValue" + 1, "updatedAt" = now()
  RETURNING "lastValue"`;

async function ensureUser(email: string, fullName: string, role: "ADMIN" | "TEACHER" | "STUDENT", envPw?: string) {
  const existing = await db.user.findUnique({ where: { email } });
  if (existing && !envPw) return { email, password: null as string | null, created: false };
  const password = envPw || randomBytes(6).toString("base64url");
  const passwordHash = await bcrypt.hash(password, 10);
  if (existing) { await db.user.update({ where: { email }, data: { passwordHash, status: "ACTIVE" } }); return { email, password, created: false }; }
  if (role === "STUDENT") {
    const first = await db.level.findFirst({ orderBy: { order: "asc" } });
    const y = new Date().getFullYear();
    const [{ lastValue }] = await SEQ_SQL(y);
    await db.user.create({ data: { email, fullName, role, passwordHash, student: { create: { studentCode: `EMA-${y}-${String(lastValue).padStart(6, "0")}`, gender: "UNSPECIFIED", country: "Sri Lanka", currentLevelId: first?.id, programme: "Zero to Hero – General English" } } } });
  } else {
    await db.user.create({ data: { email, fullName, role, passwordHash } });
  }
  return { email, password, created: true };
}

// ───────────── main ─────────────

async function main() {
  const t0 = Date.now();
  let sessions = 0, bankItems = 0, newCourses = 0;
  for (const L of LEVELS) {
    const level = await db.level.upsert({ where: { code: L.code }, update: { name: L.name, order: L.order, rubric: L.rubric }, create: { code: L.code, name: L.name, order: L.order, rubric: L.rubric } });
    const levelPools: Item[][] = [];
    let anyNew = false;
    for (const [ci, c] of L.courses.entries()) {
      if (await db.course.findUnique({ where: { slug: c.slug } })) { console.log(`  · ${c.title} already exists – skipped`); continue; }
      const r = await seedCourse({ id: level.id, code: L.code, rubric: L.rubric }, c, ci + 1);
      levelPools.push(...r.pools); sessions += r.sessionCount; bankItems += r.bankCount; newCourses++; anyNew = true;
      console.log(`  ✓ ${c.title}: ${r.sessionCount} sessions, ${r.sessionCount * 20} session exams`);
    }
    if (anyNew && !(await db.assessment.findUnique({ where: { code: `${L.code}-level-test` } }))) {
      await seedLevelExams({ id: level.id, code: L.code, name: L.name, rubric: L.rubric }, levelPools);
      console.log(`  ✓ ${L.name}: level-wide exams (7 daily, 7 weekly, 2 monthly, level test)`);
    }
  }

  const admin = await ensureUser("admin@englishmaster.academy", "Dhanushka Perera", "ADMIN", process.env.SEED_ADMIN_PASSWORD);
  const teacher = await ensureUser("teacher@englishmaster.academy", "Demo Teacher", "TEACHER", process.env.SEED_TEACHER_PASSWORD);
  const demo = await ensureUser("student@englishmaster.academy", "Demo Student", "STUDENT", process.env.SEED_DEMO_PASSWORD);

  const counts = { courses: await db.course.count(), sessions: await db.learningSession.count(), exams: await db.assessment.count(), questions: await db.questionBankItem.count() };
  console.log(`\nDone in ${Math.round((Date.now() - t0) / 1000)}s. New: ${newCourses} courses, ${sessions} sessions, ${bankItems} bank questions.`);
  console.log(`Totals: ${counts.courses} courses · ${counts.sessions} sessions · ${counts.exams} exams · ${counts.questions} questions\n`);
  console.log("Accounts (passwords shown only when set now – save them, they are not stored anywhere else):");
  for (const a of [admin, teacher, demo]) console.log(`  ${a.email.padEnd(32)} ${a.password ? `password: ${a.password}` : "(unchanged)"}`);
}

main().then(() => db.$disconnect()).catch(async (e) => { console.error(e); await db.$disconnect(); process.exit(1); });
