// Shapes of SessionContent.body per ContentKind. Admin-editable JSON.

export type TextBody = { text: string; textSi?: string };
export type ExamplesBody = { items: { en: string; si?: string; note?: string }[] };
export type VocabularyBody = { words: { word: string; meaning: string; meaningSi?: string; example?: string }[] };
export type AudioBody = { text: string; audioUrl?: string; transcriptVisible?: boolean };

/** Interactive question used inside sessions (exercises, knowledge checks, listening/reading tasks) */
export type InlineQuestion = {
  id: string;
  type: "MCQ" | "TRUE_FALSE" | "FILL_BLANK" | "ORDERING";
  prompt: string;
  options?: string[];
  answer: string | string[];
  explanation?: string;
  explanationSi?: string;
};

export type ListeningBody = { audioText: string; audioUrl?: string; questions: InlineQuestion[] };
export type ReadingBody = { passage: string; questions: InlineQuestion[] };
export type ExerciseBody = { instructions?: string; questions: InlineQuestion[] };
export type SpeakingBody = { prompt: string; modelAnswer?: string; targetPhrases?: string[]; tipsSi?: string };

/** Data for graph-description tasks (bar / line / pie charts, tables). Rendered by components/data-chart.tsx */
export type ChartSpec = {
  type: "bar" | "line" | "pie" | "table";
  title: string;
  labels: string[];                              // x-axis categories / pie slices / table rows
  series: { name: string; values: number[] }[];  // one or more data series
  unit?: string;                                 // e.g. "%", "millions"
};

export type WritingBody = { prompt: string; minWords: number; modelAnswer?: string; checklist?: string[]; chart?: ChartSpec; structure?: string[] };
export type HomeworkBody = { text: string; textSi?: string };

/** Content kinds that need an interactive submission to count as complete */
export const INTERACTIVE_KINDS = ["LISTENING", "READING", "EXERCISE", "KNOWLEDGE_CHECK", "SPEAKING", "WRITING"] as const;
