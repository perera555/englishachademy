import Link from "next/link";
import { Logo } from "@/components/logo";
import { InstallApp } from "@/components/install-app";
import { AdminPinButton } from "@/components/admin-pin";

const LADDER = [
  ["Pre-English", "Alphabet, sounds, numbers, greetings – no English needed"],
  ["Basic English", "Present simple, everyday sentences, simple questions"],
  ["Elementary", "Past and future, daily conversations, short paragraphs"],
  ["Pre-Intermediate", "Narratives, opinions, longer listening and reading"],
  ["Intermediate", "Complex sentences, discussions, structured writing"],
  ["Upper-Intermediate", "Academic and professional English"],
  ["Advanced", "Fluency, nuance, persuasive speaking and writing"],
  ["Exam Preparation", "Pre-IELTS, IELTS, Pre-PTE and PTE – timed mocks with estimated scores"],
];

export default function Home() {
  return (
    <main className="flex-1">
      <header className="mx-auto flex max-w-6xl items-center justify-between p-6">
        <Logo size={44} />
        <nav className="flex flex-wrap gap-3">
          <AdminPinButton />
          <InstallApp />
          <Link className="btn-outline" href="/login">Log in</Link>
          <Link className="btn" href="/register">Start free</Link>
        </nav>
      </header>
      <section className="hero-3d mx-auto grid max-w-6xl items-center gap-10 px-6 py-14 lg:grid-cols-[1fr_380px]">
        <div>
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          From zero English to confident communication and IELTS/PTE readiness.
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-600">
          Step-by-step sessions with Sinhala explanations, real listening, speaking, reading and writing practice,
          regular examinations, and a personal improvement plan that helps you overcome every weak area.
        </p>
        <p className="mt-3 inline-block rounded-full bg-emerald-100 px-4 py-1 text-sm font-semibold text-emerald-800">100% free for everyone – every course, exam, report and certificate</p>
        <div className="mt-8 flex gap-3">
          <Link className="btn px-6 py-3 text-base" href="/register">Create my Student ID</Link>
          <Link className="btn-outline px-6 py-3 text-base" href="/verify">Verify a certificate</Link>
        </div>
        </div>
        <div aria-hidden className="relative hidden h-80 lg:block">
          <div className="float-block absolute left-6 top-4 h-28 w-28 bg-gradient-to-br from-blue-400 to-blue-700 text-4xl">A</div>
          <div className="float-block absolute right-4 top-16 h-24 w-36 bg-gradient-to-br from-amber-300 to-amber-500 text-lg [animation-delay:1.2s]">IELTS</div>
          <div className="float-block absolute bottom-6 left-20 h-24 w-40 bg-gradient-to-br from-emerald-400 to-emerald-600 text-lg [animation-delay:2.4s]">Speak 🎙️</div>
          <div className="float-block absolute bottom-16 right-10 h-20 w-20 bg-gradient-to-br from-violet-400 to-violet-600 text-2xl [animation-delay:3.6s]">අ</div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-6 pb-16">
        <h2 className="h2 mb-4">Your learning ladder</h2>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {LADDER.map(([t, d], i) => (
            <li key={t} className="card card-3d">
              <div className="text-xs font-semibold text-brand">Level {i + 1}</div>
              <div className="font-semibold">{t}</div>
              <p className="muted mt-1">{d}</p>
            </li>
          ))}
        </ol>
        <p className="muted mt-4">You move up a level by passing that level&apos;s final examination – so the foundations are always in place.</p>
      </section>
    </main>
  );
}
