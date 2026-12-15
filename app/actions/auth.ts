"use server";

import bcrypt from "bcryptjs";
import * as z from "zod";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSession, deleteSession } from "@/lib/session";
import { nextStudentCode } from "@/lib/ids";

export type AuthState = { error?: string; fields?: Record<string, string> } | undefined;

const RegisterSchema = z.object({
  fullName: z.string().trim().min(2, { error: "Please enter your full name." }),
  email: z.email({ error: "Please enter a valid email." }).trim().toLowerCase(),
  password: z.string().min(8, { error: "Password must be at least 8 characters." }),
  contactNumber: z.string().trim().optional(),
  country: z.string().trim().optional(),
  preferredLanguage: z.enum(["si", "en", "ta"]).default("si"),
  gender: z.enum(["MALE", "FEMALE", "UNSPECIFIED"]).default("UNSPECIFIED"),
});

export async function register(_: AuthState, formData: FormData): Promise<AuthState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = RegisterSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields: raw };
  const { fullName, email, password, contactNumber, country, preferredLanguage, gender } = parsed.data;
  if (await db.user.findUnique({ where: { email } })) return { error: "An account with this email already exists. Please log in.", fields: raw };

  const passwordHash = await bcrypt.hash(password, 10);
  const firstLevel = await db.level.findFirst({ orderBy: { order: "asc" } });
  const user = await db.$transaction(async (tx) => {
    const studentCode = await nextStudentCode(tx);
    return tx.user.create({
      data: {
        email, passwordHash, fullName, role: "STUDENT",
        student: {
          create: {
            studentCode, gender, contactNumber: contactNumber || null, country: country || null, preferredLanguage,
            currentLevelId: firstLevel?.id, programme: "Zero to Hero – General English", lastActiveAt: new Date(),
          },
        },
      },
    });
  });
  await createSession(user.id, "STUDENT");
  redirect("/dashboard?welcome=1");
}

const LoginSchema = z.object({ email: z.email().trim().toLowerCase(), password: z.string().min(1) });

export async function login(_: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = LoginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Enter your email and password." };
  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) return { error: "Incorrect email or password." };
  if (user.status !== "ACTIVE") return { error: "This account is not active. Please contact the academy." };
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await createSession(user.id, user.role);
  redirect(user.role === "STUDENT" ? "/dashboard" : "/admin");
}

/**
 * Quick admin entry with a PIN (set ADMIN_PIN in the environment).
 * Signs in as the first active ADMIN account. Disabled when ADMIN_PIN is not set.
 * After 5 wrong PINs in 15 minutes, PIN login is locked for everyone until the window passes.
 */
export async function adminPinLogin(_: AuthState, formData: FormData): Promise<AuthState> {
  const expected = process.env.ADMIN_PIN?.trim();
  if (!expected) return { error: "Admin PIN login is not enabled." };
  const since = new Date(Date.now() - 15 * 60 * 1000);
  const failures = await db.auditLog.count({ where: { action: "admin_pin_failed", createdAt: { gte: since } } });
  if (failures >= 5) return { error: "Too many wrong PINs. Please wait 15 minutes or log in with email and password." };

  const pin = String(formData.get("pin") ?? "").trim();
  if (pin !== expected) {
    await db.auditLog.create({ data: { action: "admin_pin_failed", entity: "auth" } });
    return { error: "Incorrect PIN." };
  }
  let admin = await db.user.findFirst({ where: { role: "ADMIN", status: "ACTIVE" }, orderBy: { createdAt: "asc" } });
  if (!admin) {
    // First run: create the main admin account (random password; set one later from the admin Users page).
    const { randomBytes } = await import("node:crypto");
    admin = await db.user.upsert({
      where: { email: "admin@englishmaster.academy" },
      update: { role: "ADMIN", status: "ACTIVE" },
      create: { email: "admin@englishmaster.academy", fullName: "Dhanushka Perera", role: "ADMIN", passwordHash: await bcrypt.hash(randomBytes(24).toString("hex"), 10) },
    });
  }
  await db.user.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
  await db.auditLog.create({ data: { actorId: admin.id, action: "admin_pin_login", entity: "auth" } });
  await createSession(admin.id, "ADMIN");
  redirect("/admin");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
