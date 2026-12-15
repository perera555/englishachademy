"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { audit, requireRole } from "@/lib/auth";
import { nextStudentCode } from "@/lib/ids";
import type { ContentKind, Skill, Role } from "@/lib/generated/prisma/client";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const n = (f: FormData, k: string) => { const v = s(f, k); return v === "" ? null : Number(v); };

// ───────────── Users (admin only) ─────────────

export async function adminCreateUser(_: unknown, formData: FormData) {
  const admin = await requireRole("ADMIN");
  const email = s(formData, "email").toLowerCase(), fullName = s(formData, "fullName"), role = (s(formData, "role") || "STUDENT") as Role;
  const password = s(formData, "password");
  if (!email || !fullName || password.length < 8) return { error: "Name, email and an 8+ character password are required." };
  if (await db.user.findUnique({ where: { email } })) return { error: "Email already registered." };
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await db.$transaction(async (tx) => {
    if (role !== "STUDENT") return tx.user.create({ data: { email, fullName, role, passwordHash } });
    const studentCode = await nextStudentCode(tx);
    return tx.user.create({
      data: { email, fullName, role, passwordHash, student: { create: { studentCode, currentLevelId: s(formData, "levelId") || (await tx.level.findFirst({ orderBy: { order: "asc" } }))?.id, contactNumber: s(formData, "contactNumber") || null, country: s(formData, "country") || null, programme: "Zero to Hero – General English" } } },
    });
  });
  await audit(admin.id, "user.create", "User", user.id, { email, role });
  revalidatePath("/admin/users");
  return { ok: `Created ${fullName}${role === "STUDENT" ? " – Student ID assigned automatically" : ""}.` };
}

export async function adminUpdateUser(userId: string, formData: FormData) {
  const admin = await requireRole("ADMIN");
  const role = s(formData, "role") as Role;
  if (userId === admin.id && role !== "ADMIN") throw new Error("You cannot remove your own admin role.");
  const user = await db.user.update({ where: { id: userId }, data: { fullName: s(formData, "fullName"), email: s(formData, "email").toLowerCase(), role, status: s(formData, "status") as never } });
  // A user promoted to student needs a profile with a permanent ID
  if (role === "STUDENT" && !(await db.studentProfile.findUnique({ where: { userId } }))) {
    await db.$transaction(async (tx) => tx.studentProfile.create({ data: { userId, studentCode: await nextStudentCode(tx), currentLevelId: (await tx.level.findFirst({ orderBy: { order: "asc" } }))?.id } }));
  }
  if (s(formData, "password").length >= 8) await db.user.update({ where: { id: userId }, data: { passwordHash: await bcrypt.hash(s(formData, "password"), 10) } });
  await audit(admin.id, "user.update", "User", user.id, { role, status: s(formData, "status"), passwordReset: s(formData, "password").length >= 8 });
  revalidatePath("/admin/users");
}

/** Soft delete: the Student ID is retired forever and all learning records are preserved. */
export async function adminDeactivateStudent(studentId: string) {
  const admin = await requireRole("ADMIN");
  const st = await db.studentProfile.update({ where: { id: studentId }, data: { deletedAt: new Date(), accountStatus: "DEACTIVATED" } });
  await db.user.update({ where: { id: st.userId }, data: { status: "DEACTIVATED" } });
  await audit(admin.id, "student.deactivate", "StudentProfile", studentId);
  revalidatePath("/admin/users");
}

// ───────────── Courses / modules / sessions / content (admin + teacher) ─────────────

export async function saveCourse(courseId: string | null, formData: FormData) {
  const staff = await requireRole("ADMIN");
  const data = {
    title: s(formData, "title"), slug: s(formData, "slug").toLowerCase().replace(/[^a-z0-9-]/g, "-"), description: s(formData, "description"),
    levelId: s(formData, "levelId"), order: n(formData, "order") ?? 0, published: formData.get("published") === "on",
    certRequireAllSessions: formData.get("certRequireAllSessions") === "on", certMinFinalScore: n(formData, "certMinFinalScore") ?? 70,
  };
  const c = courseId ? await db.course.update({ where: { id: courseId }, data }) : await db.course.create({ data });
  await audit(staff.id, courseId ? "course.update" : "course.create", "Course", c.id);
  revalidatePath("/admin/courses");
  if (!courseId) redirect(`/admin/courses/${c.id}`);
}

export async function addModule(courseId: string, formData: FormData) {
  const staff = await requireRole("ADMIN", "TEACHER");
  const max = await db.module.aggregate({ where: { courseId }, _max: { order: true } });
  const m = await db.module.create({ data: { courseId, order: (max._max.order ?? 0) + 1, title: s(formData, "title"), description: s(formData, "description") || null } });
  await audit(staff.id, "module.create", "Module", m.id);
  revalidatePath(`/admin/courses/${courseId}`);
}

export async function saveModule(moduleId: string, formData: FormData) {
  const staff = await requireRole("ADMIN", "TEACHER");
  const m = await db.module.update({ where: { id: moduleId }, data: { title: s(formData, "title"), description: s(formData, "description") || null } });
  await audit(staff.id, "module.update", "Module", moduleId);
  revalidatePath(`/admin/courses/${m.courseId}`);
}

export async function addSession(moduleId: string, formData: FormData) {
  const staff = await requireRole("ADMIN", "TEACHER");
  const max = await db.learningSession.aggregate({ where: { moduleId }, _max: { number: true } });
  const ses = await db.learningSession.create({
    data: { moduleId, number: (max._max.number ?? 0) + 1, title: s(formData, "title"), objectives: s(formData, "objectives").split("\n").map((x) => x.trim()).filter(Boolean), skills: formData.getAll("skills").map(String) as Skill[] },
  });
  await audit(staff.id, "session.create", "LearningSession", ses.id);
  redirect(`/admin/sessions/${ses.id}`);
}

export async function saveSession(sessionId: string, formData: FormData) {
  const staff = await requireRole("ADMIN", "TEACHER");
  await db.learningSession.update({
    where: { id: sessionId },
    data: {
      title: s(formData, "title"), summary: s(formData, "summary") || null, objectives: s(formData, "objectives").split("\n").map((x) => x.trim()).filter(Boolean),
      skills: formData.getAll("skills").map(String) as Skill[], estimatedMinutes: n(formData, "estimatedMinutes") ?? 30,
      passMark: n(formData, "passMark"), minContentPercent: n(formData, "minContentPercent"), unlockRule: (s(formData, "unlockRule") || "SEQUENTIAL") as never,
    },
  });
  await audit(staff.id, "session.update", "LearningSession", sessionId);
  revalidatePath(`/admin/sessions/${sessionId}`);
}

export async function saveContent(sessionId: string, contentId: string | null, _: unknown, formData: FormData) {
  const staff = await requireRole("ADMIN", "TEACHER");
  let body: unknown;
  try { body = JSON.parse(s(formData, "body") || "{}"); } catch { return { error: "Body is not valid JSON." }; }
  const data = { kind: s(formData, "kind") as ContentKind, title: s(formData, "title"), skill: (s(formData, "skill") || null) as Skill | null, mandatory: formData.get("mandatory") === "on", body: body as never };
  if (contentId) await db.sessionContent.update({ where: { id: contentId }, data });
  else {
    const max = await db.sessionContent.aggregate({ where: { sessionId }, _max: { order: true } });
    await db.sessionContent.create({ data: { ...data, sessionId, order: (max._max.order ?? 0) + 1 } });
  }
  await audit(staff.id, contentId ? "content.update" : "content.create", "LearningSession", sessionId);
  revalidatePath(`/admin/sessions/${sessionId}`);
  return { ok: "Saved." };
}

export async function deleteContent(sessionId: string, contentId: string) {
  const staff = await requireRole("ADMIN", "TEACHER");
  await db.sessionContent.delete({ where: { id: contentId } });
  await audit(staff.id, "content.delete", "SessionContent", contentId);
  revalidatePath(`/admin/sessions/${sessionId}`);
}

export async function moveContent(sessionId: string, contentId: string, dir: -1 | 1) {
  await requireRole("ADMIN", "TEACHER");
  const items = await db.sessionContent.findMany({ where: { sessionId }, orderBy: { order: "asc" } });
  const i = items.findIndex((x) => x.id === contentId), j = i + dir;
  if (i < 0 || j < 0 || j >= items.length) return;
  const [a, b] = [items[i], items[j]];
  await db.$transaction([
    db.sessionContent.update({ where: { id: a.id }, data: { order: -1 } }),
    db.sessionContent.update({ where: { id: b.id }, data: { order: a.order } }),
    db.sessionContent.update({ where: { id: a.id }, data: { order: b.order } }),
  ]);
  revalidatePath(`/admin/sessions/${sessionId}`);
}
