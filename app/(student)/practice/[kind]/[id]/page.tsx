import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { practiceItem } from "@/lib/practice";
import { WORLD_TALKS } from "@/lib/world-talks";
import { KaraokePlayer } from "@/components/karaoke";
import { WorldTalkPlayer } from "@/components/world-talk";

export const instant = false;
export const metadata = { title: "Practice Studio" };

export default async function PracticePlayer({ params }: PageProps<"/practice/[kind]/[id]">) {
  const { student } = await requireStudent();
  const { kind, id } = await params;
  const showSinhala = student.preferredLanguage !== "en";
  if (kind === "world") {
    const talk = WORLD_TALKS.find((t) => t.slug === id);
    if (!talk) notFound();
    return (
      <div className="mx-auto max-w-4xl space-y-3">
        <Link href="/practice?tab=world" className="text-sm text-brand">← World Talks</Link>
        <WorldTalkPlayer talk={talk} showSinhala={showSinhala} />
      </div>
    );
  }
  const item = await practiceItem(kind, id);
  if (!item) notFound();
  return (
    <div className="mx-auto max-w-4xl space-y-3">
      <Link href={`/practice?tab=${item.kind}`} className="text-sm text-brand">← Practice Studio</Link>
      <KaraokePlayer {...item} showSinhala={showSinhala} />
    </div>
  );
}
