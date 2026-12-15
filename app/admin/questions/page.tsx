import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { Badge } from "@/components/ui";
import { archiveQuestion } from "@/app/actions/admin";
import { QuestionForm } from "./question-form";

export const instant = false;
export const metadata = { title: "Question bank" };

export default async function QuestionBank({ searchParams }: PageProps<"/admin/questions">) {
  const { q, skill } = await searchParams;
  await requireRole("ADMIN", "TEACHER");
  const term = typeof q === "string" ? q : "";
  const [items, count] = await Promise.all([
    db.questionBankItem.findMany({
      where: { archived: false, ...(skill ? { skill: skill as never } : {}), ...(term ? { OR: [{ prompt: { contains: term, mode: "insensitive" } }, { tags: { has: term } }] } : {}) },
      orderBy: { createdAt: "desc" }, take: 100, include: { _count: { select: { usages: true } } },
    }),
    db.questionBankItem.count({ where: { archived: false } }),
  ]);
  return (
    <div className="space-y-5">
      <h1 className="h1">Question bank <span className="text-base font-normal text-slate-500">({count} questions)</span></h1>
      <section className="card"><h2 className="h2 mb-3">New question</h2><QuestionForm /></section>
      <form className="flex flex-wrap gap-2">
        <input name="q" defaultValue={term} className="input max-w-sm" placeholder="Search prompt or tag" />
        <select name="skill" defaultValue={typeof skill === "string" ? skill : ""} className="input w-auto"><option value="">All skills</option>{["LISTENING", "SPEAKING", "READING", "WRITING", "GRAMMAR", "VOCABULARY", "PRONUNCIATION", "SPELLING", "SENTENCE_CONSTRUCTION"].map((s) => <option key={s}>{s}</option>)}</select>
        <button className="btn">Filter</button>
      </form>
      <section className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Question</th><th>Skill</th><th>Type</th><th>Level</th><th>Used in</th><th /></tr></thead>
          <tbody>{items.map((i) => (
            <tr key={i.id}><td className="max-w-md">{i.prompt}<div className="text-xs text-emerald-700">{JSON.stringify(i.answer)}</div></td><td><Badge>{i.skill.toLowerCase()}</Badge>{i.subskill && <div className="text-xs">{i.subskill}</div>}</td>
              <td className="text-xs">{i.type}</td><td className="text-xs">{i.levelCode ?? "any"}</td><td>{i._count.usages} exam(s)</td>
              <td><form action={archiveQuestion.bind(null, i.id)}><button className="text-xs text-rose-600">Archive</button></form></td></tr>
          ))}</tbody>
        </table>
      </section>
    </div>
  );
}
