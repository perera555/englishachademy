import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata = { title: "Verify a certificate" };

async function go(formData: FormData) {
  "use server";
  const code = String(formData.get("code") ?? "").trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
  if (code) redirect(`/verify/${code}`);
}

export default function VerifyIndex() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 p-6">
      <Link href="/" className="font-bold text-brand">English Master Academy</Link>
      <div className="card mt-6">
        <h1 className="h1 mb-2">Verify a certificate</h1>
        <p className="muted mb-4">Enter the verification code or certificate number printed on the certificate.</p>
        <form action={go} className="flex gap-2"><input className="input" name="code" placeholder="e.g. 7KQ2M9XHTP4R" required /><button className="btn">Verify</button></form>
      </div>
    </main>
  );
}
