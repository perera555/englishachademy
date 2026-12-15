import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { Badge, fmtDate } from "@/components/ui";
import { adminUpdateUser, adminDeactivateStudent } from "@/app/actions/admin-content";
import { CreateUserForm } from "./create-user-form";

export const instant = false;
export const metadata = { title: "Users" };

export default async function UsersPage({ searchParams }: PageProps<"/admin/users">) {
  const { q, role } = await searchParams;
  const me = await requireRole("ADMIN");
  const term = typeof q === "string" ? q.trim() : "";
  const [users, levels] = await Promise.all([
    db.user.findMany({
      where: {
        ...(role ? { role: role as never } : {}),
        ...(term ? { OR: [{ fullName: { contains: term, mode: "insensitive" } }, { email: { contains: term, mode: "insensitive" } }, { student: { studentCode: { contains: term, mode: "insensitive" } } }] } : {}),
      },
      include: { student: true }, orderBy: { createdAt: "desc" }, take: 200,
    }),
    db.level.findMany({ orderBy: { order: "asc" } }),
  ]);
  return (
    <div className="space-y-5">
      <h1 className="h1">Users</h1>
      <section className="card"><h2 className="h2 mb-3">Create a user</h2><CreateUserForm levels={levels.map((l) => ({ id: l.id, name: `${l.order}. ${l.name}` }))} /></section>
      <form className="flex flex-wrap gap-2">
        <input className="input max-w-sm" name="q" defaultValue={term} placeholder="Name, email or Student ID" />
        <select name="role" defaultValue={typeof role === "string" ? role : ""} className="input w-auto"><option value="">All roles</option><option>STUDENT</option><option>TEACHER</option><option>ADMIN</option></select>
        <button className="btn">Filter</button>
      </form>
      <section className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>User</th><th>Student ID</th><th>Edit (name · email · role · status · new password)</th><th>Joined</th><th /></tr></thead>
          <tbody>{users.map((u) => (
            <tr key={u.id}>
              <td><div className="font-medium">{u.fullName}</div><Badge tone={u.role === "ADMIN" ? "red" : u.role === "TEACHER" ? "violet" : "blue"}>{u.role}</Badge> {u.status !== "ACTIVE" && <Badge tone="amber">{u.status}</Badge>}</td>
              <td className="font-mono text-xs">{u.student ? <Link className="text-brand" href={`/admin/students/${u.student.id}`}>{u.student.studentCode}</Link> : "—"}</td>
              <td>
                <form action={adminUpdateUser.bind(null, u.id)} className="flex flex-wrap gap-1">
                  <input name="fullName" defaultValue={u.fullName} className="input w-36" />
                  <input name="email" defaultValue={u.email} className="input w-48" />
                  <select name="role" defaultValue={u.role} className="input w-28"><option>STUDENT</option><option>TEACHER</option><option>ADMIN</option></select>
                  <select name="status" defaultValue={u.status} className="input w-32"><option>ACTIVE</option><option>SUSPENDED</option><option>DEACTIVATED</option></select>
                  <input name="password" type="password" placeholder="reset password" className="input w-32" />
                  <button className="btn btn-sm">Save</button>
                </form>
              </td>
              <td className="text-xs">{fmtDate(u.createdAt)}</td>
              <td>{u.student && !u.student.deletedAt && u.id !== me.id && <form action={adminDeactivateStudent.bind(null, u.student.id)}><button className="text-xs text-rose-600" title="Records kept; ID never reused">Deactivate</button></form>}</td>
            </tr>
          ))}</tbody>
        </table>
      </section>
    </div>
  );
}
