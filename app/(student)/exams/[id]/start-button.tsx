"use client";

import { useState, useTransition } from "react";
import { beginExam } from "@/app/actions/student";

export function StartExamButton({ assessmentId, label }: { assessmentId: string; label: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <div className="mt-3">
      <button className="btn w-full" disabled={pending} onClick={() => start(async () => { const r = await beginExam(assessmentId); if (r?.error) setError(r.error); })}>
        {pending ? "Preparing…" : label}
      </button>
      {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
    </div>
  );
}
