"use client";

import { useTransition } from "react";
import { generateMyReport } from "@/app/actions/student";

export function GenerateReport() {
  const [pending, start] = useTransition();
  return (
    <>
      {(["WEEKLY", "MONTHLY", "COURSE"] as const).map((k) => (
        <button key={k} className="btn" disabled={pending} onClick={() => start(() => generateMyReport(k))}>
          {pending ? "Generating…" : `New ${k.toLowerCase()} report`}
        </button>
      ))}
    </>
  );
}
