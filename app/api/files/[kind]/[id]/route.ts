import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { viewerCanSeeStudent } from "@/lib/api-auth";
import { contentTypeFor, readStored } from "@/lib/storage";

/**
 * Serves private files after a permission check.
 *  /api/files/photo/<studentProfileId>
 *  /api/files/activity/<sessionActivityId>   (speaking practice recording)
 *  /api/files/answer/<assessmentAnswerId>    (speaking exam recording)
 */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/files/[kind]/[id]">) {
  const { kind, id } = await ctx.params;
  let studentId: string | null = null, rel: string | null = null;
  if (kind === "photo") {
    const s = await db.studentProfile.findUnique({ where: { id }, select: { id: true, photoUrl: true } });
    studentId = s?.id ?? null; rel = s?.photoUrl ?? null;
  } else if (kind === "activity") {
    const a = await db.sessionActivity.findUnique({ where: { id }, select: { studentId: true, payload: true } });
    studentId = a?.studentId ?? null; rel = (a?.payload as { recordingPath?: string } | null)?.recordingPath ?? null;
  } else if (kind === "answer") {
    const a = await db.assessmentAnswer.findUnique({ where: { id }, select: { response: true, attempt: { select: { studentId: true } } } });
    studentId = a?.attempt.studentId ?? null; rel = (a?.response as { recordingPath?: string } | null)?.recordingPath ?? null;
  }
  if (!studentId || !rel) return new Response("Not found", { status: 404 });
  const access = await viewerCanSeeStudent(studentId);
  if (!access.ok) return new Response("Forbidden", { status: access.status });
  try {
    const file = await readStored(rel);
    return new Response(file.body, { headers: { "Content-Type": file.contentType ?? contentTypeFor(rel), "Cache-Control": "private, max-age=300" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
