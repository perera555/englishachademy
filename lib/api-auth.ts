import "server-only";
import { db } from "./db";
import { readSession } from "./session";
import { canStaffAccessStudent } from "./auth";

/** For Route Handlers: may the current user read this student's data? */
export async function viewerCanSeeStudent(studentId: string) {
  const s = await readSession();
  if (!s) return { ok: false as const, status: 401 };
  const user = await db.user.findUnique({ where: { id: s.userId }, select: { id: true, role: true, status: true } });
  if (!user || user.status !== "ACTIVE") return { ok: false as const, status: 401 };
  if (user.role === "STUDENT") {
    const own = await db.studentProfile.findFirst({ where: { id: studentId, userId: user.id }, select: { id: true } });
    return own ? { ok: true as const, user } : { ok: false as const, status: 403 };
  }
  return (await canStaffAccessStudent(user, studentId)) ? { ok: true as const, user } : { ok: false as const, status: 403 };
}

export async function currentStudentId() {
  const s = await readSession();
  if (!s) return null;
  const p = await db.studentProfile.findUnique({ where: { userId: s.userId }, select: { id: true } });
  return p?.id ?? null;
}
