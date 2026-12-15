import Link from "next/link";
import { requireStudent } from "@/lib/auth";
import { PRACTICE_TABS, practiceCatalog, type PracticeKind } from "@/lib/practice";
import { LEVEL_NAMES } from "@/lib/practice-data";
import { PracticeBadge } from "@/components/karaoke";

export const instant = false;
export const metadata = { title: "Practice Studio" };

export default async function PracticeStudio({ searchParams }: PageProps<"/practice">) {
  await requireStudent();
  const { tab } = await searchParams;
  const all = await practiceCatalog();
  const active = PRACTICE_TABS.find((t) => t.kind === tab) ?? PRACTICE_TABS[0];
  const items = all.filter((i) => i.kind === active.kind);
  const levels = [...new Set(items.map((i) => i.level))].sort((a, b) => a - b);
  const count = (k: PracticeKind) => all.filter((i) => i.kind === k).length;

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-gradient-to-br from-indigo-950 via-blue-900 to-sky-700 p-6 text-white shadow-xl">
        <h1 className="text-2xl font-bold">🎤 Practice Studio</h1>
        <p className="mt-1 max-w-3xl text-sky-100">Karaoke-style speaking practice. In conversations the other person talks and <b>your lines light up with no sound</b> – you say them. Read essays, graph explanations and passages aloud as the words light up. Practise as many times as you like – every try is saved.</p>
        <p className="mt-2 text-sm text-sky-200">කැරෝකේ ක්‍රමයට කතා පුහුණුව – ඔබේ වාක්‍ය ශබ්දයක් නැතිව දිලිසෙයි, ඔබ ඒවා කියන්න. ඕනෑම වාරයක් පුහුණු වන්න.</p>
        <p className="mt-3 text-sm font-semibold">{all.length} practice videos</p>
      </div>
      <nav className="flex flex-wrap gap-2">
        {PRACTICE_TABS.map((t) => (
          <Link key={t.kind} href={`/practice?tab=${t.kind}`} className={`rounded-full px-3 py-1.5 text-sm font-medium ${t.kind === active.kind ? "bg-brand text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}`}>
            {t.label} <span className="opacity-70">({count(t.kind)})</span>
          </Link>
        ))}
      </nav>
      <p className="muted">{active.blurb}</p>
      {levels.map((lv) => (
        <section key={lv}>
          <h2 className="h2 mb-2">{LEVEL_NAMES[lv] ?? `Level ${lv}`}</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {items.filter((i) => i.level === lv).map((i) => (
              <Link key={i.kind + i.id} href={`/practice/${i.kind}/${i.id}`} className="card-3d flex gap-3 rounded-xl border border-slate-200 bg-white p-3 hover:border-brand">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-900 to-sky-600 text-3xl">{i.scene}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2"><div className="font-semibold leading-tight">{i.title}</div><PracticeBadge kind={i.kind} id={i.id} /></div>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500">{i.preview}</p>
                  <div className="mt-1 text-xs font-semibold text-brand">▶ Practise</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
