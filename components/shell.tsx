import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { getCurrentUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { Logo } from "./logo";
import { InstallApp } from "./install-app";
import { AdminPinButton } from "./admin-pin";

async function UserMenu() {
  const user = await getCurrentUser();
  if (!user) return <div className="flex items-center gap-2"><AdminPinButton /><Link className="btn btn-sm" href="/login">Log in</Link></div>;
  return (
    <div className="flex items-center gap-3">
      {user.role === "STUDENT" ? <AdminPinButton /> : <Link className="btn-outline btn-sm" href="/admin">⚙ Admin panel</Link>}
      <span className="hidden text-sm text-slate-600 sm:inline">{user.fullName}</span>
      <form action={logout}><button className="btn-outline btn-sm">Log out</button></form>
    </div>
  );
}

export function Shell({ nav, children, area }: { nav: { href: string; label: string }[]; children: ReactNode; area: string }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="no-print border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="flex items-center gap-3"><Logo size={34} /><span className="hidden rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500 sm:inline">{area}</span></Link>
          <div className="flex items-center gap-2">
            <InstallApp compact />
            <Suspense fallback={<span className="muted">…</span>}><UserMenu /></Suspense>
          </div>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-2">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900">
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">{children}</main>
    </div>
  );
}

export function PageLoading() {
  return <div className="animate-pulse space-y-4"><div className="h-8 w-64 rounded bg-slate-200" /><div className="h-40 rounded-xl bg-slate-200" /></div>;
}
