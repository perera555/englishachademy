"use client";

import { useActionState } from "react";
import { updateProfile } from "@/app/actions/student";

export function ProfileForm({ defaults }: { defaults: { fullName: string; contactNumber: string; country: string; preferredLanguage: string; gender: string } }) {
  const [state, action, pending] = useActionState(updateProfile, undefined);
  return (
    <form action={action} className="space-y-3">
      <div><label className="label">Full name</label><input className="input" name="fullName" defaultValue={defaults.fullName} required /></div>
      <div>
        <label className="label">Gender</label>
        <select className="input" name="gender" defaultValue={defaults.gender}><option value="MALE">Male</option><option value="FEMALE">Female</option><option value="UNSPECIFIED">Prefer not to say</option></select>
      </div>
      <div><label className="label">Contact number</label><input className="input" name="contactNumber" defaultValue={defaults.contactNumber} /></div>
      <div><label className="label">Country</label><input className="input" name="country" defaultValue={defaults.country} /></div>
      <div>
        <label className="label">Explanations in</label>
        <select className="input" name="preferredLanguage" defaultValue={defaults.preferredLanguage}>
          <option value="si">Sinhala</option><option value="en">English</option><option value="ta">Tamil</option>
        </select>
      </div>
      <div><label className="label">Profile photo</label><input className="input" name="photo" type="file" accept="image/*" /></div>
      {state && "error" in state && <p className="text-sm text-rose-600">{state.error}</p>}
      {state && "ok" in state && <p className="text-sm text-emerald-600">Saved.</p>}
      <button className="btn w-full" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
    </form>
  );
}
