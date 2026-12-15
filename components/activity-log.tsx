import { Badge, Empty, fmtDate } from "./ui";

const LABEL: Record<string, string> = {
  LESSON_OPENED: "Opened lesson", CONTENT_COMPLETED: "Completed content", EXERCISE_ATTEMPT: "Exercise", ANSWER_SUBMITTED: "Answer",
  LISTENING_ACTIVITY: "Listening", SPEAKING_ACTIVITY: "Speaking", READING_ACTIVITY: "Reading", WRITING_SUBMISSION: "Writing",
  SESSION_COMPLETED: "Session completed", ASSESSMENT_STARTED: "Exam started", ASSESSMENT_SUBMITTED: "Exam submitted",
  CERTIFICATE_ISSUED: "Certificate", PRACTICE_ASSIGNED: "Practice assigned",
};

type Item = { id: string; type: string; createdAt: Date; isCorrect: boolean | null; score: number | null; payload: unknown; session: { title: string; number: number } | null };

export function ActivityLog({ items }: { items: Item[] }) {
  if (!items.length) return <Empty>No activity recorded yet.</Empty>;
  return (
    <ul className="card divide-y divide-slate-100 p-0">
      {items.map((a) => {
        const p = (a.payload ?? {}) as Record<string, unknown>;
        return (
          <li key={a.id} className="p-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400">{fmtDate(a.createdAt, true)}</span>
              <Badge tone={a.type === "SESSION_COMPLETED" || a.type === "CERTIFICATE_ISSUED" ? "green" : "slate"}>{LABEL[a.type] ?? a.type}</Badge>
              {a.session && <span className="text-slate-500">Session {String(a.session.number).padStart(2, "0")}: {a.session.title}</span>}
              {a.isCorrect !== null && <Badge tone={a.isCorrect ? "green" : "red"}>{a.isCorrect ? "Correct" : "Incorrect"}</Badge>}
              {a.score !== null && <Badge tone="violet">{Math.round(a.score)}%</Badge>}
            </div>
            {typeof p.prompt === "string" && <div className="mt-1 text-slate-700">{p.prompt}</div>}
            {p.response !== undefined && p.response !== null && <div className="text-slate-600">Answer: {Array.isArray(p.response) ? p.response.join(" ") : String(p.response)}{a.isCorrect === false && p.answer !== undefined && <> → correct: <b>{Array.isArray(p.answer) ? (p.answer as string[]).join(" / ") : String(p.answer)}</b></>}</div>}
            {typeof p.text === "string" && <div className="mt-1 whitespace-pre-line rounded bg-slate-50 p-2 text-slate-700">{p.text}</div>}
            {typeof p.transcript === "string" && <div className="mt-1 text-slate-600">Transcript: “{p.transcript}”</div>}
            {typeof p.recordingPath === "string" && (p.recordingPath.includes("video")
              ? <video controls src={`/api/files/activity/${a.id}`} className="mt-1 w-full max-w-xs rounded" />
              : <audio controls src={`/api/files/activity/${a.id}`} className="mt-1" />)}
            {typeof p.title === "string" && !p.prompt && <div className="text-slate-500">{p.title}</div>}
          </li>
        );
      })}
    </ul>
  );
}
