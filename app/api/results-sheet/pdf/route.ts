import type { NextRequest } from "next/server";
import { viewerCanSeeStudent, currentStudentId } from "@/lib/api-auth";
import { buildResultSheet } from "@/lib/result-sheet";
import { pdfResponse, resultSheetPdf } from "@/lib/pdf";
import { readPhotoBytes } from "@/lib/storage";

/** /api/results-sheet/pdf (own) or ?student=<studentProfileId> (staff) */
export async function GET(req: NextRequest) {
  const studentId = req.nextUrl.searchParams.get("student") ?? (await currentStudentId());
  if (!studentId) return new Response("Unauthorized", { status: 401 });
  const access = await viewerCanSeeStudent(studentId);
  if (!access.ok) return new Response("Forbidden", { status: access.status });
  const sheet = await buildResultSheet(studentId);
  const photo = await readPhotoBytes(sheet.student.photoUrl);
  return pdfResponse(await resultSheetPdf(sheet, photo), `${sheet.student.code}-result-sheet.pdf`);
}
