import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { viewerCanSeeStudent } from "@/lib/api-auth";
import { pdfResponse, reportPdf } from "@/lib/pdf";
import { readPhotoBytes } from "@/lib/storage";
import type { ReportData } from "@/lib/analytics";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/reports/[id]/pdf">) {
  const { id } = await ctx.params;
  const r = await db.progressReport.findUnique({ where: { id }, include: { student: { select: { photoUrl: true } } } });
  if (!r) return new Response("Not found", { status: 404 });
  const access = await viewerCanSeeStudent(r.studentId);
  if (!access.ok) return new Response("Forbidden", { status: access.status });
  const data = r.data as unknown as ReportData;
  const photo = await readPhotoBytes(r.student.photoUrl);
  return pdfResponse(await reportPdf(data, r.reportNo, photo), `${data.student.code}-${r.reportNo}.pdf`);
}
