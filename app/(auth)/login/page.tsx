import Link from "next/link";
import { LoginForm } from "../auth-forms";
import { Logo } from "@/components/logo";
import { AdminPinButton } from "@/components/admin-pin";

export const metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center p-6">
      <div className="mb-4 flex justify-end"><AdminPinButton /></div>
      <Link href="/" className="mb-6 flex justify-center"><Logo size={52} /></Link>
      <div className="card">
        <h1 className="h1 mb-1">Welcome back</h1>
        <p className="muted mb-6">ආයුබෝවන්! Continue your English journey.</p>
        <LoginForm />
      </div>
    </main>
  );
}
