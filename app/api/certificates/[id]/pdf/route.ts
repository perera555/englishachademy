import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { viewerCanSeeStudent } from "@/lib/api-auth";
import { certificatePdf, pdfResponse } from "@/lib/pdf";
import { readPhotoBytes } from "@/lib/storage";
import { verifyUrl } from "@/lib/certificates";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/certificates/[id]/pdf">) {
  const { id } = await ctx.params;
  const c = await db.certificate.findUnique({ where: { id }, include: { student: { select: { photoUrl: true } } } });
  if (!c) return new Response("Not found", { status: 404 });
  const access = await viewerCanSeeStudent(c.studentId);
  if (!access.ok) return new Response("Forbidden", { status: access.status });
  const photo = await readPhotoBytes(c.student.photoUrl);
  const bytes = await certificatePdf({ ...c, verifyUrl: verifyUrl(c.verificationCode), revoked: c.status === "REVOKED", photo });
  return pdfResponse(bytes, `${c.certificateNo}.pdf`);
}
