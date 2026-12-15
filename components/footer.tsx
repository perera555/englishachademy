import Link from "next/link";
import { Crest } from "./logo";
import { BRAND } from "@/lib/brand";

export function Footer() {
  return (
    <footer className="no-print mt-10 border-t-4 border-amber-400 bg-gradient-to-b from-[#1e3a8a] to-[#172554] text-blue-100">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-6 py-8">
        <div className="flex items-center gap-3">
          <Crest size={44} />
          <div>
            <div className="font-serif text-lg font-bold text-white">English Master Academy</div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.25em] text-amber-300">{BRAND.motto}</div>
            <div className="mt-1 text-xs">Free English education for everyone – from zero to IELTS & PTE.</div>
          </div>
        </div>
        <nav className="flex flex-wrap gap-4 text-sm">
          <Link href="/courses" className="hover:text-white">Courses</Link>
          <Link href="/exams" className="hover:text-white">Examinations</Link>
          <Link href="/verify" className="hover:text-white">Verify a certificate</Link>
          <Link href="/register" className="hover:text-white">Register free</Link>
        </nav>
      </div>
      <div className="border-t border-white/10 py-3 text-center text-xs">
        © {BRAND.year} English Master Academy · Created by <span className="font-semibold text-amber-300">{BRAND.founder}</span>
      </div>
    </footer>
  );
}
