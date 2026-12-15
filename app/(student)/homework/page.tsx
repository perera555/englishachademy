import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { Badge, Empty, fmtDate } from "@/components/ui";
import { HomeworkForm } from "./homework-form";

export const instant = false;
export const metadata = { title: "Homework" };

export default async function HomeworkPage() {
  const { student } = await requireStudent();
  const items = await db.homework.findMany({
    where: { OR: [{ studentId: student.id }, { class: { enrollments: { some: { studentId: student.id } } } }] },
    orderBy: { createdAt: "desc" },
    include: { author: { select: { fullName: true } }, class: { select: { name: true } }, submissions: { where: { studentId: student.id } } },
  });
  return (
    <div className="space-y-4">
      <h1 className="h1">Homework</h1>
      {items.length === 0 ? <Empty>No homework assigned. Your teacher&apos;s homework will appear here.</Empty> : items.map((h) => {
        const sub = h.submissions[0];
        return (
          <section key={h.id} className="card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="h2">{h.title}</h2>
              <span className="flex gap-1">{h.class && <Badge>{h.class.name}</Badge>}{h.dueAt && <Badge tone="amber">Due {fmtDate(h.dueAt)}</Badge>}{sub ? <Badge tone="green">Submitted</Badge> : <Badge tone="blue">To do</Badge>}</span>
            </div>
            <p className="muted">From {h.author.fullName}</p>
            <p className="mt-2 whitespace-pre-line text-sm">{h.instructions}</p>
            {sub?.feedback && <p className="mt-2 rounded bg-emerald-50 p-2 text-sm">Teacher feedback{sub.score !== null ? ` (${sub.score}%)` : ""}: {sub.feedback}</p>}
            <HomeworkForm homeworkId={h.id} existing={sub?.content ?? ""} />
          </section>
        );
      })}
    </div>
  );
}
