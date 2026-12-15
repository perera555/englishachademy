"use client";

import { useActionState } from "react";
import Link from "next/link";
import { login, register } from "@/app/actions/auth";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-4">
      <div><label className="label" htmlFor="email">Email</label><input className="input" id="email" name="email" type="email" required autoComplete="email" /></div>
      <div><label className="label" htmlFor="password">Password</label><input className="input" id="password" name="password" type="password" required autoComplete="current-password" /></div>
      {state?.error && <p className="text-sm text-rose-600">{state.error}</p>}
      <button className="btn w-full" disabled={pending}>{pending ? "Signing in…" : "Log in"}</button>
      <p className="muted text-center">New here? <Link className="font-semibold text-brand" href="/register">Create your free account</Link></p>
    </form>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(register, undefined);
  const f = state?.fields ?? {};
  return (
    <form action={action} className="space-y-4">
      <div><label className="label" htmlFor="fullName">Full name</label><input className="input" id="fullName" name="fullName" defaultValue={f.fullName} required /></div>
      <div><label className="label" htmlFor="email">Email</label><input className="input" id="email" name="email" type="email" defaultValue={f.email} required /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="contactNumber">Contact number</label><input className="input" id="contactNumber" name="contactNumber" defaultValue={f.contactNumber} /></div>
        <div><label className="label" htmlFor="country">Country</label><input className="input" id="country" name="country" defaultValue={f.country ?? "Sri Lanka"} /></div>
      </div>
      <div>
        <label className="label" htmlFor="gender">Gender</label>
        <select className="input" id="gender" name="gender" defaultValue={f.gender ?? "UNSPECIFIED"}>
          <option value="MALE">Male</option><option value="FEMALE">Female</option><option value="UNSPECIFIED">Prefer not to say</option>
        </select>
      </div>
      <div>
        <label className="label" htmlFor="preferredLanguage">Explanations in</label>
        <select className="input" id="preferredLanguage" name="preferredLanguage" defaultValue={f.preferredLanguage ?? "si"}>
          <option value="si">සිංහල (Sinhala)</option><option value="en">English</option><option value="ta">தமிழ் (Tamil)</option>
        </select>
      </div>
      <div><label className="label" htmlFor="password">Password</label><input className="input" id="password" name="password" type="password" minLength={8} required autoComplete="new-password" /></div>
      {state?.error && <p className="text-sm text-rose-600">{state.error}</p>}
      <button className="btn w-full" disabled={pending}>{pending ? "Creating account…" : "Create account"}</button>
      <p className="muted text-center">Already registered? <Link className="font-semibold text-brand" href="/login">Log in</Link></p>
    </form>
  );
}
