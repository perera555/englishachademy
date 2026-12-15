import "server-only";
import { randomBytes } from "node:crypto";
import type { Prisma } from "./generated/prisma/client";

type Tx = Prisma.TransactionClient;

/**
 * Atomically reserve the next value of a yearly counter. Uses a single
 * INSERT … ON CONFLICT … RETURNING so concurrent registrations can never get the
 * same number, and the counter only increases (deleted students' IDs are never reused).
 * Counter rows: year (students) and year + 100000 (certificates) and year + 200000 (reports).
 */
async function nextValue(tx: Tx, key: number): Promise<number> {
  const rows = await tx.$queryRaw<{ lastValue: number }[]>`
    INSERT INTO "StudentSequence" ("year", "lastValue", "updatedAt")
    VALUES (${key}, 1, now())
    ON CONFLICT ("year") DO UPDATE SET "lastValue" = "StudentSequence"."lastValue" + 1, "updatedAt" = now()
    RETURNING "lastValue"`;
  return Number(rows[0].lastValue);
}

const pad = (n: number) => String(n).padStart(6, "0");

export async function nextStudentCode(tx: Tx, date = new Date()) {
  const y = date.getFullYear();
  return `EMA-${y}-${pad(await nextValue(tx, y))}`;
}

export async function nextCertificateNo(tx: Tx, date = new Date()) {
  const y = date.getFullYear();
  return `EMA-CERT-${y}-${pad(await nextValue(tx, 100000 + y))}`;
}

export async function nextReportNo(tx: Tx, date = new Date()) {
  const y = date.getFullYear();
  return `EMA-RPT-${y}-${pad(await nextValue(tx, 200000 + y))}`;
}

export function verificationCode() {
  // 12 chars, URL-safe, no ambiguous characters
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(12);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}
