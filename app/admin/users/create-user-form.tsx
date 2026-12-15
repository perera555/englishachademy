"use client";

import { useActionState } from "react";
import { adminCreateUser } from "@/app/actions/admin-content";

export function CreateUserForm({ levels }: { levels: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(adminCreateUser, undefined);
  return (
    <form action={action} className="grid gap-2 sm:grid-cols-4">
      <input name="fullName" className="input" placeholder="Full name" required />
      <input name="email" type="email" className="input" placeholder="Email" required />
      <input name="password" type="password" className="input" placeholder="Password (8+)" minLength={8} required />
      <select name="role" className="input"><option>STUDENT</option><option>TEACHER</option><option>ADMIN</option></select>
      <select name="levelId" className="input"><option value="">Starting level (students)</option>{levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
      <input name="contactNumber" className="input" placeholder="Contact number" />
      <input name="country" className="input" placeholder="Country" defaultValue="Sri Lanka" />
      <button className="btn" disabled={pending}>{pending ? "Creating…" : "Create user"}</button>
      {state && "error" in state && <p className="text-sm text-rose-600 sm:col-span-4">{state.error}</p>}
      {state && "ok" in state && <p className="text-sm text-emerald-600 sm:col-span-4">{state.ok}</p>}
    </form>
  );
}
