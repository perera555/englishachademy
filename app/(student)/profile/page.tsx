import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { getCourseTree } from "@/lib/learning";
import { Badge, ProgressBar, fmtDate, genderLabel } from "@/components/ui";
import { ProfileForm } from "./profile-form";
import { VoiceSettings } from "@/components/speech";

export const instant = false;
export const metadata = { title: "My profile" };

export default async function ProfilePage() {
  const { user, student } = await requireStudent();
  const enrollments = await db.enrollment.findMany({ where: { studentId: student.id }, include: { course: true } });
  const trees = await Promise.all(enrollments.map((e) => getCourseTree(student.id, e.courseId)));
  const total = trees.reduce((s, t) => s + t.total, 0), done = trees.reduce((s, t) => s + t.done, 0);
  const rows: [string, React.ReactNode][] = [
    ["Student ID", <span key="id" className="font-mono font-semibold">{student.studentCode}</span>],
    ["Full name", user.fullName], ["Gender", genderLabel(student.gender)], ["Email", user.email], ["Contact number", student.contactNumber ?? "—"],
    ["Country", student.country ?? "—"], ["Explanation language", { si: "Sinhala", en: "English", ta: "Tamil" }[student.preferredLanguage] ?? student.preferredLanguage],
    ["Registration date", fmtDate(student.registrationDate)], ["Current level", student.currentLevel?.name ?? "—"],
    ["Learning programme", student.programme ?? "—"],
    ["Account status", <Badge key="s" tone={student.accountStatus === "ACTIVE" ? "green" : "red"}>{student.accountStatus}</Badge>],
    ["Access", <Badge key="sub" tone="green">Free – full access</Badge>],
  ];
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="h1">My student profile</h1>
        <a className="btn-outline" href="/api/profile/pdf">Download profile (PDF)</a>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <div className="mb-4 flex items-center gap-4">
            {student.photoUrl
              ? <img src={`/api/files/photo/${student.id}`} alt="Profile photo" className="h-20 w-20 rounded-full object-cover" />
              : <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-100 text-2xl font-bold text-brand">{user.fullName[0]}</div>}
            <div><div className="text-lg font-semibold">{user.fullName}</div><div className="font-mono text-sm text-slate-500">{student.studentCode}</div></div>
          </div>
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {rows.map(([k, v]) => (<div key={k} className="border-b border-slate-100 py-1.5"><dt className="text-xs text-slate-500">{k}</dt><dd className="text-sm">{v}</dd></div>))}
          </dl>
          <div className="mt-4">
            <div className="mb-1 text-sm font-semibold">Learning progress: {done}/{total} sessions</div>
            <ProgressBar value={total ? (done / total) * 100 : 0} />
          </div>
        </section>
        <section className="card">
          <h2 className="h2 mb-3">Edit details</h2>
          <ProfileForm defaults={{ fullName: user.fullName, contactNumber: student.contactNumber ?? "", country: student.country ?? "", preferredLanguage: student.preferredLanguage, gender: student.gender ?? "UNSPECIFIED" }} />
        </section>
        <section className="card lg:col-span-2">
          <h2 className="h2 mb-1">🎧 Voice, microphone &amp; Bluetooth headset</h2>
          <p className="muted mb-3">Choose your Bluetooth / hands-free headset, the teacher&apos;s voice and speed, and turn on hands-free recording.</p>
          <VoiceSettings />
        </section>
      </div>
    </div>
  );
}
