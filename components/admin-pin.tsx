"use client";

import { useActionState, useEffect, useState } from "react";
import { adminPinLogin } from "@/app/actions/auth";

/** "🔐 Admin" button for the top bar: opens a PIN box that signs in to the admin panel. */
export function AdminPinButton({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Wrong PIN → clear the box (new key remounts the input) ready for another try.
  const [state, action, pending] = useActionState(adminPinLogin, undefined);
  useEffect(() => { if (state?.error) setAttempt((n) => n + 1); }, [state]);
  return (
    <>
      <button type="button" className="btn-outline btn-sm" onClick={() => setOpen(true)} title="Admin login">
        🔐{compact ? "" : " Admin"}
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onClick={() => setOpen(false)}>
          <form action={action} className="card w-full max-w-xs space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="h2">Admin login</h2>
              <button type="button" className="text-slate-400 hover:text-slate-700" onClick={() => setOpen(false)} aria-label="Close">✕</button>
            </div>
            <label className="label" htmlFor="admin-pin">Enter admin PIN</label>
            <input key={attempt} className="input text-center text-2xl tracking-[0.5em]" id="admin-pin" name="pin" type="password" inputMode="numeric" pattern="[0-9]*" maxLength={4} autoComplete="off" required autoFocus disabled={pending}
              onChange={(e) => {
                const v = e.currentTarget.value.replace(/\D/g, "");
                e.currentTarget.value = v;
                if (v.length === 4) e.currentTarget.form?.requestSubmit();
              }} />
            {pending && <p className="text-sm font-semibold text-brand">Connecting…</p>}
            {state?.error && !pending && <p className="text-sm text-rose-600">{state.error}</p>}
            <p className="muted text-xs">Opens automatically when the 4-digit PIN is correct.</p>
          </form>
        </div>
      )}
    </>
  );
}
