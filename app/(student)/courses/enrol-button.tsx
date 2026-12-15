"use client";

import { useState, useTransition } from "react";
import { enrol } from "@/app/actions/student";

export function EnrolButton({ courseId }: { courseId: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <div>
      <button className="btn btn-sm" disabled={pending} onClick={() => start(async () => { const r = await enrol(courseId); if (r?.error) setError(r.error); })}>
        {pending ? "Enrolling…" : "Enrol"}
      </button>
      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
    </div>
  );
}
