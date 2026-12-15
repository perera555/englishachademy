"use client";

import { useTransition } from "react";
import { dismissPractice } from "@/app/actions/student";

export function DoneButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return <button className="btn-outline btn-sm" disabled={pending} onClick={() => start(() => dismissPractice(id))}>{pending ? "…" : "✓ Done"}</button>;
}
