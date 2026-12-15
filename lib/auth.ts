import "server-only";
import { cache } from "react";
import { redirect, forbidden } from "next/navigation";
import { db } from "./db";
import { readSession, type Role } from "./session";

/** Data Access Layer: every protected read/write goes through these. */

export const getCurrentUser = cache(async () => {
  const session = await readSession();
  if (!session) return null;
  const user = await db.user.findUnique({
    where: { id: session.userId },
    select: { id: true, fullName: true, email: true, role: true, status: true },
  });
  if (!user || user.status !== "ACTIVE") return null;
  return user;
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireRole(...roles: Role[]) {
  const user = await requireUser();
  if (!roles.includes(user.role)) forbidden();
  return user;
}

/** The logged-in student's profile (students only). */
export const requireStudent = cache(async () => {
  const user = await requireUser();
  if (user.role !== "STUDENT") redirect("/admin");
  const student = await db.studentProfile.findUnique({
    where: { userId: user.id },
    include: { currentLevel: true },
  });
  if (!student || student.deletedAt) redirect("/login");
  return { user, student };
});

export const isStaff = (role: Role) => role === "ADMIN" || role === "TEACHER";

/**
 * Can this staff member see this student? Admins see everyone. Teachers see students
 * enrolled in one of their classes, or any student when they have no classes yet
 * (small academies), so access is still limited to staff accounts.
 */
export async function canStaffAccessStudent(staff: { id: string; role: Role }, studentId: string) {
  if (staff.role === "ADMIN") return true;
  if (staff.role !== "TEACHER") return false;
  const classes = await db.class.count({ where: { teacherId: staff.id } });
  if (classes === 0) return true;
  const link = await db.classEnrollment.findFirst({
    where: { studentId, class: { teacherId: staff.id } },
    select: { id: true },
  });
  return !!link;
}

export async function audit(actorId: string | null, action: string, entity: string, entityId?: string, data?: unknown) {
  await db.auditLog.create({ data: { actorId, action, entity, entityId, data: (data ?? undefined) as never } });
}
