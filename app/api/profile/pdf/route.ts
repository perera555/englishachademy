import { db } from "@/lib/db";
import { readSession } from "@/lib/session";
import { getCourseTree } from "@/lib/learning";
import { pdfResponse, profilePdf } from "@/lib/pdf";
import { readPhotoBytes } from "@/lib/storage";

export async function GET() {
  const s = await readSession();
  if (!s) return new Response("Unauthorized", { status: 401 });
  const st = await db.studentProfile.findUnique({ where: { userId: s.userId }, include: { user: true, currentLevel: true, enrollments: true } });
  if (!st) return new Response("Not found", { status: 404 });
  const trees = await Promise.all(st.enrollments.map((e) => getCourseTree(st.id, e.courseId)));
  const bytes = await profilePdf({
    name: st.user.fullName, code: st.studentCode, email: st.user.email, contact: st.contactNumber, country: st.country,
    language: { si: "Sinhala", en: "English", ta: "Tamil" }[st.preferredLanguage] ?? st.preferredLanguage,
    registered: st.registrationDate, level: st.currentLevel?.name ?? "-", programme: st.programme, status: st.accountStatus,
    subscription: "Free - full access", photo: await readPhotoBytes(st.photoUrl), done: trees.reduce((a, t) => a + t.done, 0), total: trees.reduce((a, t) => a + t.total, 0),
  });
  return pdfResponse(bytes, `${st.studentCode}-profile.pdf`);
}
