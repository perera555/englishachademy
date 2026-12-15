"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const MY_BUILD = process.env.NEXT_PUBLIC_BUILD_ID ?? "";

/** True if a newer version of the app has been deployed than the one running on this screen. */
async function newVersionOut() {
  try {
    const r = await fetch("/api/version", { cache: "no-store" });
    const { build } = (await r.json()) as { build?: string };
    if (!build || !MY_BUILD || build === MY_BUILD) return false;
    // reload only once for each new version, so it can never loop
    if (sessionStorage.getItem("ema_reloaded_for") === build) return false;
    sessionStorage.setItem("ema_reloaded_for", build);
    return true;
  } catch { return false; }
}

/**
 * Keeps the app fresh, including the installed (home-screen) app:
 * - when the student comes back after being away, the screen is refreshed;
 * - if a new version has been published, the whole app reloads to get it
 *   (checked on return, on opening, and every 10 minutes).
 */
export function AutoRefresh({ afterSeconds = 60 }: { afterSeconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    let hiddenAt = 0;
    const check = async () => { if (await newVersionOut()) window.location.reload(); };
    const onChange = async () => {
      if (document.visibilityState === "hidden") { hiddenAt = Date.now(); return; }
      if (await newVersionOut()) { window.location.reload(); return; }
      if (hiddenAt && Date.now() - hiddenAt > afterSeconds * 1000) router.refresh();
    };
    check();
    const timer = setInterval(() => { if (document.visibilityState === "visible") check(); }, 10 * 60 * 1000);
    document.addEventListener("visibilitychange", onChange);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", onChange); };
  }, [router, afterSeconds]);
  return null;
}
