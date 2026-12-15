"use client";

import { useEffect, useState } from "react";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** "Install app" button: native install on Chrome/Edge (Windows, Mac, Android, ChromeOS); step-by-step help on iPhone/iPad/Safari. */
export function InstallApp({ compact = false }: { compact?: boolean }) {
  const [evt, setEvt] = useState<BIPEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [help, setHelp] = useState(false);
  const [platform, setPlatform] = useState<"ios" | "mac-safari" | "other">("other");

  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone;
    if (standalone) setInstalled(true);
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && "ontouchend" in document)) setPlatform("ios");
    else if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Edg/.test(ua)) setPlatform("mac-safari");
    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e as BIPEvent); };
    const onInstalled = () => { setInstalled(true); setEvt(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  if (installed) return null;
  const click = async () => {
    if (evt) { await evt.prompt(); const r = await evt.userChoice; if (r.outcome === "accepted") setInstalled(true); setEvt(null); }
    else setHelp(true);
  };
  return (
    <>
      <button type="button" onClick={click} className={compact ? "btn btn-sm" : "btn"} title="Install English Master Academy on this device">📲 {compact ? "Install" : "Install app"}</button>
      {help && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onClick={() => setHelp(false)}>
          <div className="card max-w-md" onClick={(e) => e.stopPropagation()}>
            <h2 className="h2 mb-2">Install English Master Academy</h2>
            {platform === "ios" ? (
              <ol className="list-decimal space-y-1 pl-5 text-sm">
                <li>Open this site in <b>Safari</b>.</li>
                <li>Tap the <b>Share</b> button (square with an arrow ⬆️).</li>
                <li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li>
                <li>Open <b>EMA English</b> from your home screen.</li>
              </ol>
            ) : platform === "mac-safari" ? (
              <ol className="list-decimal space-y-1 pl-5 text-sm">
                <li>In Safari choose <b>File → Add to Dock…</b> (or Share → Add to Dock).</li>
                <li>Click <b>Add</b>. The app opens from your Dock / Launchpad.</li>
              </ol>
            ) : (
              <ol className="list-decimal space-y-1 pl-5 text-sm">
                <li><b>Windows / Mac / Android:</b> open this site in <b>Chrome</b> or <b>Microsoft Edge</b>.</li>
                <li>Click the <b>install icon</b> in the address bar (a screen with a ⬇ arrow), or open the browser menu ⋮ → <b>Install English Master Academy</b> / <b>Apps → Install this site as an app</b>.</li>
                <li>On Android choose <b>Add to Home screen</b> / <b>Install app</b>.</li>
              </ol>
            )}
            <p className="muted mt-3">The app is free, uses your normal login, and always shows your latest lessons and results.</p>
            <button className="btn mt-4 w-full" onClick={() => setHelp(false)}>Got it</button>
          </div>
        </div>
      )}
    </>
  );
}
