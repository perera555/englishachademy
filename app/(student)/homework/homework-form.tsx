"use client";

import { useActionState } from "react";
import { submitHomework } from "@/app/actions/student";

export function HomeworkForm({ homeworkId, existing }: { homeworkId: string; existing: string }) {
  const [state, action, pending] = useActionState(submitHomework.bind(null, homeworkId), undefined);
  return (
    <form action={action} className="mt-3 space-y-2">
      <textarea className="input" name="content" rows={4} defaultValue={existing} placeholder="Write your answer here" />
      {state && "error" in state && <p className="text-sm text-rose-600">{state.error}</p>}
      {state && "ok" in state && <p className="text-sm text-emerald-600">Submitted ✓</p>}
      <button className="btn btn-sm" disabled={pending}>{existing ? "Update submission" : "Submit"}</button>
    </form>
  );
}
