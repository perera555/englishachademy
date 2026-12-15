"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Refreshes the current screen when the student returns to the app after being away (other app, locked phone). */
export function AutoRefresh({ afterSeconds = 60 }: { afterSeconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    let hiddenAt = 0;
    const onChange = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > afterSeconds * 1000) router.refresh();
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, [router, afterSeconds]);
  return null;
}
