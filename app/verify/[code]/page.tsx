import Link from "next/link";
import { Suspense } from "react";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { fmtDate, fmtPct } from "@/components/ui";

export const metadata = { title: "Certificate verification" };

async function Result({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const c = await db.certificate.findFirst({ where: { OR: [{ verificationCode: code }, { certificateNo: code }] } });
  if (!c) return <div className="card border-rose-200 bg-rose-50"><h1 className="h2 text-rose-800">❌ No certificate found</h1><p className="text-sm text-rose-700">The code “{code}” does not match any certificate issued by English Master Academy.</p></div>;
  const ua = (await headers()).get("user-agent")?.slice(0, 200) ?? null;
  await db.certificateVerification.create({ data: { certificateId: c.id, userAgent: ua } });
  const valid = c.status === "ISSUED";
  return (
    <div className={`card ${valid ? "border-emerald-200" : "border-rose-200"}`}>
      <h1 className={`h2 ${valid ? "text-emerald-700" : "text-rose-700"}`}>{valid ? "✅ Valid certificate" : "⚠️ This certificate has been revoked"}</h1>
      <dl className="mt-4 space-y-2 text-sm">
        {[["Student", c.studentName], ["Student ID", c.studentCode], ["Course", c.courseTitle], ["Level", c.levelName], ["Final assessment", fmtPct(c.finalScore)], ["Completion date", fmtDate(c.completionDate)], ["Certificate no.", c.certificateNo]].map(([k, v]) => (
          <div key={k} className="flex justify-between border-b border-slate-100 pb-1"><dt className="text-slate-500">{k}</dt><dd className="font-semibold">{v}</dd></div>
        ))}
        {!valid && c.revokedReason && <p className="text-rose-700">Reason: {c.revokedReason}</p>}
      </dl>
    </div>
  );
}

export default function VerifyPage({ params }: PageProps<"/verify/[code]">) {
  return (
    <main className="mx-auto w-full max-w-lg flex-1 p-6">
      <Link href="/" className="font-bold text-brand">English Master Academy</Link>
      <div className="mt-6"><Suspense fallback={<div className="card">Checking certificate…</div>}><Result params={params} /></Suspense></div>
    </main>
  );
}
