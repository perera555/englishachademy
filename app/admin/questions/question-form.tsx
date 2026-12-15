import { createQuestion } from "@/app/actions/admin";

const SKILLS = ["LISTENING", "SPEAKING", "READING", "WRITING", "GRAMMAR", "VOCABULARY", "PRONUNCIATION", "SPELLING", "SENTENCE_CONSTRUCTION"];
const LEVELS = ["PRE_ENGLISH", "BASIC", "ELEMENTARY", "PRE_INTERMEDIATE", "INTERMEDIATE", "UPPER_INTERMEDIATE", "ADVANCED", "EXAM_PREP"];

export function QuestionForm({ addToAssessment, defaultLevel }: { addToAssessment?: string; defaultLevel?: string }) {
  return (
    <form action={createQuestion} className="grid gap-2 sm:grid-cols-3">
      {addToAssessment && <input type="hidden" name="addToAssessment" value={addToAssessment} />}
      <select name="skill" className="input">{SKILLS.map((s) => <option key={s}>{s}</option>)}</select>
      <select name="type" className="input">{["MCQ", "TRUE_FALSE", "FILL_BLANK", "SHORT_ANSWER", "ORDERING", "WRITING", "SPEAKING"].map((s) => <option key={s}>{s}</option>)}</select>
      <select name="levelCode" className="input" defaultValue={defaultLevel ?? ""}><option value="">Any level</option>{LEVELS.map((s) => <option key={s}>{s}</option>)}</select>
      <textarea name="prompt" className="input sm:col-span-3" rows={2} placeholder="Question prompt" required />
      <textarea name="passage" className="input sm:col-span-3" rows={2} placeholder="Reading passage (optional)" />
      <input name="audioText" className="input sm:col-span-3" placeholder="Listening script read aloud (optional)" />
      <textarea name="options" className="input" rows={3} placeholder="Options, one per line (MCQ / ORDERING words)" />
      <textarea name="answer" className="input" rows={3} placeholder="Answer. Several accepted: a|b. ORDERING: words in order. SPEAKING: key words, comma separated. WRITING: min words" />
      <div className="space-y-2">
        <input name="subskill" className="input" placeholder="Subskill e.g. main idea" />
        <input name="marks" type="number" step="0.5" className="input" placeholder="Marks" defaultValue={1} />
        <input name="tags" className="input" placeholder="tags, comma separated" />
      </div>
      <input name="explanation" className="input sm:col-span-3" placeholder="Explanation shown after answering" />
      <input name="explanationSi" className="input sm:col-span-3" placeholder="සිංහල පැහැදිලි කිරීම (optional)" />
      <button className="btn sm:col-span-3">{addToAssessment ? "Create & add to this exam" : "Add to question bank"}</button>
    </form>
  );
}
