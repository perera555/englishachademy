// Pure grading helpers – no database access, safe to unit test.

export type Rubric = "BEGINNER" | "ELEMENTARY" | "INTERMEDIATE" | "ADVANCED" | "IELTS" | "PTE";

export function normalize(s: unknown): string {
  return String(s ?? "")
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[.,!?;:"]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Objective questions: MCQ, TRUE_FALSE, FILL_BLANK, SHORT_ANSWER, ORDERING */
export function isObjectiveCorrect(type: string, answer: unknown, response: unknown): boolean | null {
  if (response === null || response === undefined || response === "" ||
      (Array.isArray(response) && response.length === 0)) return null; // unanswered
  if (type === "ORDERING") {
    const a = (Array.isArray(answer) ? answer : [answer]).map(normalize).join("|");
    const r = (Array.isArray(response) ? response : String(response).split(/\s+/)).map(normalize).join("|");
    return a === r;
  }
  const accepted = (Array.isArray(answer) ? answer : [answer]).map(normalize);
  const r = normalize(response);
  if (accepted.includes(r)) return true;
  // Typed answers: accept contractions ("don't" = "do not") and one small typo in longer words.
  if (type === "FILL_BLANK" || type === "SHORT_ANSWER") {
    const re = expandContractions(r);
    return accepted.some((a) => {
      const ae = expandContractions(a);
      if (ae === re) return true;
      const aw = ae.split(" "), rw = re.split(" ");
      return aw.length === rw.length && aw.every((w, i) => w === rw[i] || (w.length >= 5 && editDistance(w, rw[i]) <= 1));
    });
  }
  return false;
}

const CONTRACTIONS: Record<string, string> = {
  "don't": "do not", "doesn't": "does not", "didn't": "did not", "isn't": "is not", "aren't": "are not", "wasn't": "was not",
  "weren't": "were not", "can't": "cannot", "can not": "cannot", "won't": "will not", "haven't": "have not", "hasn't": "has not",
  "i'm": "i am", "you're": "you are", "he's": "he is", "she's": "she is", "it's": "it is", "we're": "we are", "they're": "they are",
  "i've": "i have", "i'll": "i will", "i'd": "i would", "let's": "let us", "that's": "that is", "there's": "there is",
};
function expandContractions(s: string): string {
  let out = ` ${s} `;
  for (const [k, v] of Object.entries(CONTRACTIONS)) out = out.split(` ${k} `).join(` ${v} `);
  return out.trim();
}
function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 1) return 2;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

export type WritingEstimate = {
  percentage: number;
  wordCount: number;
  criteria: Record<string, number>; // each 0-100
  feedback: string[];
  errors?: WritingError[];
};

export type WritingError = { found: string; fix: string; rule: string };

const MISSPELLINGS: Record<string, string> = {
  becaus: "because", becuase: "because", beacuse: "because", freind: "friend", frend: "friend", recieve: "receive", beautifull: "beautiful",
  wich: "which", wih: "with", whit: "with", definately: "definitely", untill: "until", tommorow: "tomorrow", tomorow: "tomorrow",
  realy: "really", alot: "a lot", goverment: "government", enviroment: "environment", seperate: "separate", occured: "occurred",
  begining: "beginning", wrting: "writing", writting: "writing", famly: "family", familly: "family", studing: "studying", englsh: "English",
  english: "English", monday: "Monday", tuesday: "Tuesday", wednesday: "Wednesday", thursday: "Thursday", friday: "Friday",
  saturday: "Saturday", sunday: "Sunday", january: "January", sri: "Sri", lanka: "Lanka", colombo: "Colombo", knowlege: "knowledge",
  whith: "with", thier: "their", hapy: "happy", happyly: "happily", grammer: "grammar", sentense: "sentence", libary: "library",
};

/** Finds concrete, explainable errors so students see exactly what to fix (rule-based, not an examiner). */
export function findWritingErrors(text: string): WritingError[] {
  const errors: WritingError[] = [];
  const add = (found: string, fix: string, rule: string) => { if (errors.length < 15 && !errors.some((e) => e.found === found && e.rule === rule)) errors.push({ found, fix, rule }); };
  for (const m of text.matchAll(/(^|[\s(])i(?=[\s',.!?]|$)/g)) add("i", "I", 'The word "I" is always a capital letter.');
  const sentences = text.split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter(Boolean);
  for (const s of sentences) if (/^[a-z]/.test(s)) add(s.split(" ").slice(0, 3).join(" ") + "…", s.charAt(0).toUpperCase() + s.split(" ").slice(0, 3).join(" ").slice(1) + "…", "Start every sentence with a capital letter.");
  if (text.trim() && !/[.!?]$/.test(text.trim())) add(text.trim().split(" ").slice(-3).join(" "), text.trim().split(" ").slice(-3).join(" ") + ".", "End sentences with a full stop (.), question mark (?) or exclamation mark (!).");
  for (const m of text.matchAll(/\b(he|she|it|my (?:mother|father|friend|brother|sister|teacher))\s+(go|do|have|like|want|play|work|live|eat|watch|study|come|read|write)\b/gi)) {
    const v = m[2].toLowerCase();
    const fixed = v === "have" ? "has" : v === "do" ? "does" : v === "go" ? "goes" : v === "study" ? "studies" : v === "watch" ? "watches" : `${v}s`;
    add(m[0], `${m[1]} ${fixed}`, "Present simple: with he / she / it, add -s or -es to the verb.");
  }
  for (const m of text.matchAll(/\b(I|you|we|they)\s+(goes|does|has|likes|wants|plays|works|lives)\b/g)) add(m[0], `${m[1]} ${m[2].replace(/es$|s$/, "").replace(/^ha$/, "have").replace(/^do$/, "do")}`, "With I / you / we / they, do not add -s to the verb.");
  for (const m of text.matchAll(/\b(I|you|we|they) (is)\b/gi)) add(m[0], `${m[1]} ${m[1].toLowerCase() === "i" ? "am" : "are"}`, "Use: I am, you/we/they are, he/she/it is.");
  for (const m of text.matchAll(/\b(he|she|it) (are|am)\b/gi)) add(m[0], `${m[1]} is`, "Use: he / she / it is.");
  for (const m of text.matchAll(/\ba ([aeiou]\w*)/gi)) if (!/^(uni|use|euro|one|u[^n])/i.test(m[1])) add(m[0], `an ${m[1]}`, 'Use "an" before a vowel sound: an apple, an hour.');
  for (const m of text.matchAll(/\b(\w+) \1\b/gi)) if (!/^(had|that)$/i.test(m[1])) add(m[0], m[1], "You wrote the same word twice.");
  for (const m of text.matchAll(/\b[a-z]+\b/gi)) { const w = m[0]; const fix = MISSPELLINGS[w.toLowerCase()]; if (fix && w !== fix) add(w, fix, /^[A-Z]/.test(fix) ? "Days, months, places and languages start with a capital letter." : "Spelling."); }
  for (const m of text.matchAll(/\s+([,.!?])/g)) add(m[0].trim() === m[1] ? `word ${m[1]}` : m[0], `word${m[1]}`, "No space before a comma or full stop.");
  return errors;
}

/**
 * Heuristic writing estimate. This is NOT an examiner score – the UI and reports
 * label it "Estimated". Criteria and expectations scale with the rubric level so a
 * beginner is never judged against IELTS band descriptors.
 */
export function estimateWriting(text: string, rubric: Rubric, minWords = 20): WritingEstimate {
  const clean = text.trim();
  const words = clean ? clean.split(/\s+/) : [];
  const wordCount = words.length;
  const sentences = clean.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  const feedback: string[] = [];

  const lengthScore = Math.min(100, Math.round((wordCount / Math.max(1, minWords)) * 100));
  if (wordCount < minWords) feedback.push(`Try to write at least ${minWords} words (you wrote ${wordCount}).`);

  const capitalised = sentences.filter((s) => /^[A-Z]/.test(s)).length;
  const capScore = sentences.length ? Math.round((capitalised / sentences.length) * 100) : 0;
  if (capScore < 100) feedback.push("Start every sentence with a capital letter.");

  const endsWithPunct = /[.!?]$/.test(clean);
  const punctScore = Math.min(100, (endsWithPunct ? 60 : 20) + (sentences.length > 1 ? 40 : 10));
  if (!endsWithPunct) feedback.push("End your sentences with a full stop, question mark or exclamation mark.");

  const iLower = (clean.match(/\bi\b/g) || []).length;
  const grammarPenalty = Math.min(40, iLower * 10 + (clean.match(/\b(he|she|it) (have|do|go|like|want)\b/gi) || []).length * 10);
  const grammarScore = Math.max(30, 100 - grammarPenalty);
  if (iLower) feedback.push('Write "I" as a capital letter.');
  if (/\b(he|she|it) (have|do|go|like|want)\b/i.test(clean))
    feedback.push('With he/she/it in the present simple, add -s: "she likes", "he has".');

  const unique = new Set(words.map((w) => w.toLowerCase().replace(/[^a-z']/g, ""))).size;
  const vocabScore = wordCount ? Math.min(100, Math.round((unique / wordCount) * 130)) : 0;

  const avgLen = sentences.length ? wordCount / sentences.length : 0;
  const targetAvg = rubric === "BEGINNER" ? 5 : rubric === "ELEMENTARY" ? 8 : 12;
  const sentenceScore = Math.max(30, Math.round(100 - Math.abs(avgLen - targetAvg) * 6));

  const criteria: Record<string, number> = {
    "Task completion": lengthScore,
    Grammar: grammarScore,
    Vocabulary: vocabScore,
    "Spelling & capitals": capScore,
    Punctuation: punctScore,
    "Sentence construction": sentenceScore,
  };
  if (rubric !== "BEGINNER") {
    const linkers = (clean.match(/\b(and|but|because|so|then|however|also|first|finally)\b/gi) || []).length;
    criteria["Organisation & coherence"] = Math.min(100, 40 + linkers * 12);
    if (linkers < 2) feedback.push('Use linking words such as "and", "but", "because" to join ideas.');
  }
  const errors = findWritingErrors(clean);
  const spellingErrs = errors.filter((e) => e.rule === "Spelling." || e.rule.startsWith("Days")).length;
  if (spellingErrs) criteria["Spelling & capitals"] = Math.max(20, criteria["Spelling & capitals"] - spellingErrs * 8);
  const grammarErrs = errors.filter((e) => /verb|Use:|an"/.test(e.rule)).length;
  if (grammarErrs) criteria.Grammar = Math.max(20, criteria.Grammar - grammarErrs * 6);
  const vals = Object.values(criteria);
  const percentage = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  if (!feedback.length && !errors.length) feedback.push("Well done – clear, well-formed writing. Keep practising longer answers.");
  return { percentage, wordCount, criteria, feedback, errors };
}

export type SpeakingEstimate = { percentage: number; criteria: Record<string, number>; feedback: string[] };

/**
 * Speaking estimate from the browser speech-recognition transcript compared with
 * target phrases. Labelled "Estimated" everywhere it is shown.
 */
export function estimateSpeaking(transcript: string, targets: string[], durationSec: number, rubric: Rubric): SpeakingEstimate {
  const t = normalize(transcript);
  const words = t ? t.split(" ") : [];
  const feedback: string[] = [];
  const targetWords = new Set(targets.flatMap((p) => normalize(p).split(" ")).filter(Boolean));
  const hit = [...targetWords].filter((w) => words.includes(w)).length;
  const relevance = targetWords.size ? Math.round((hit / targetWords.size) * 100) : words.length ? 70 : 0;
  const wpm = durationSec > 0 ? (words.length / durationSec) * 60 : 0;
  const targetWpm = rubric === "BEGINNER" ? 60 : rubric === "ELEMENTARY" ? 80 : 110;
  const fluency = words.length ? Math.max(20, Math.round(100 - Math.abs(wpm - targetWpm) * 0.8)) : 0;
  const pronunciation = words.length ? Math.min(100, Math.round(relevance * 0.6 + 40)) : 0;
  const criteria: Record<string, number> = { Pronunciation: pronunciation, Fluency: fluency, "Relevance of response": relevance };
  if (rubric !== "BEGINNER") criteria["Communication effectiveness"] = Math.round((relevance + fluency) / 2);
  if (!words.length) feedback.push("We could not hear any speech. Check your microphone and try again – you can do it!");
  else {
    if (relevance < 60) feedback.push("Try to include the key words from the task in your answer.");
    if (wpm < targetWpm * 0.6) feedback.push("Good effort! Try speaking a little more continuously, without long pauses.");
    if (relevance >= 80) feedback.push("Great – you used the key words clearly.");
  }
  const vals = Object.values(criteria);
  return { percentage: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length), criteria, feedback };
}

/** Estimated IELTS band from a percentage (indicative only – never an official band). */
export function estimatedIeltsBand(percentage: number) {
  const table: [number, number][] = [[95, 9], [89, 8.5], [83, 8], [76, 7.5], [69, 7], [61, 6.5], [53, 6], [45, 5.5], [37, 5], [30, 4.5], [23, 4], [15, 3.5], [0, 3]];
  return table.find(([min]) => percentage >= min)![1];
}

/** Estimated PTE Academic score 10–90 from a percentage (indicative only). */
export function estimatedPteScore(percentage: number) {
  return Math.round(10 + (Math.max(0, Math.min(100, percentage)) / 100) * 80);
}

export function pct(n: number, d: number) {
  return d > 0 ? Math.round((n / d) * 1000) / 10 : 0;
}
