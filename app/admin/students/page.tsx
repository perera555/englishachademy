import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { Badge, Empty, fmtDate } from "@/components/ui";

export const instant = false;
export const metadata = { title: "Students" };

export default async function StudentsPage({ searchParams }: PageProps<"/admin/students">) {
  const { q } = await searchParams;
  const staff = await requireRole("ADMIN", "TEACHER");
  const term = typeof q === "string" ? q.trim() : "";
  const teacherClasses = staff.role === "TEACHER" ? await db.class.count({ where: { teacherId: staff.id } }) : 0;
  const students = await db.studentProfile.findMany({
    where: {
      deletedAt: null,
      ...(term ? { OR: [{ studentCode: { contains: term, mode: "insensitive" } }, { user: { fullName: { contains: term, mode: "insensitive" } } }, { user: { email: { contains: term, mode: "insensitive" } } }] } : {}),
      ...(teacherClasses > 0 ? { classEnrollments: { some: { class: { teacherId: staff.id } } } } : {}),
    },
    include: { user: true, currentLevel: true, _count: { select: { attempts: true } } },
    orderBy: { registrationDate: "desc" }, take: 100,
  });
  return (
    <div className="space-y-4">
      <h1 className="h1">Students</h1>
      <form className="flex gap-2"><input className="input max-w-md" name="q" defaultValue={term} placeholder="Search by Student ID (EMA-2026-000001), name or email" /><button className="btn">Search</button></form>
      <section className="card overflow-x-auto">
        {students.length === 0 ? <Empty>No students found.</Empty> : (
          <table className="table">
            <thead><tr><th>Student ID</th><th>Name</th><th>Level</th><th>Registered</th><th>Last active</th><th>Exams</th><th>Status</th></tr></thead>
            <tbody>{students.map((s) => (
              <tr key={s.id}>
                <td className="font-mono"><Link className="text-brand" href={`/admin/students/${s.id}`}>{s.studentCode}</Link></td>
                <td>{s.user.fullName}<div className="text-xs text-slate-500">{s.user.email}</div></td>
                <td>{s.currentLevel?.name ?? "—"}</td><td>{fmtDate(s.registrationDate)}</td><td>{fmtDate(s.lastActiveAt)}</td><td>{s._count.attempts}</td>
                <td><Badge tone={s.accountStatus === "ACTIVE" ? "green" : "red"}>{s.accountStatus}</Badge></td>
              </tr>))}</tbody>
          </table>
        )}
      </section>
    </div>
  );
}
