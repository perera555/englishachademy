import Link from "next/link";
import { RegisterForm } from "../auth-forms";
import { Logo } from "@/components/logo";

export const metadata = { title: "Register" };

export default function RegisterPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center p-6">
      <Link href="/" className="mb-6 flex justify-center"><Logo size={52} /></Link>
      <div className="card">
        <h1 className="h1 mb-1">Start from zero</h1>
        <p className="muted mb-6">No English needed to begin. You will receive a permanent Student ID.</p>
        <RegisterForm />
      </div>
    </main>
  );
}
