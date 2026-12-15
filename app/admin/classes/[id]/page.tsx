import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { Badge, fmtDate } from "@/components/ui";
import { createHomework, enrolInClass, recordAttendance, reviewHomework, scheduleMeeting } from "@/app/actions/admin";

export const instant = false;

export default async function ClassPage({ params }: PageProps<"/admin/classes/[id]">) {
  const { id } = await params;
  const staff = await requireRole("ADMIN", "TEACHER");
  const c = await db.class.findUnique({
    where: { id },
    include: {
      teacher: true, course: true,
      enrollments: { include: { student: { include: { user: true } } } },
      meetings: { orderBy: { scheduledAt: "desc" }, include: { attendance: true } },
      homework: { orderBy: { createdAt: "desc" }, include: { submissions: { include: { student: { include: { user: true } } } } } },
    },
  });
  if (!c) notFound();
  if (staff.role !== "ADMIN" && c.teacherId !== staff.id) forbidden();
  return (
    <div className="space-y-5">
      <Link href="/admin/classes" className="text-sm text-brand">← Classes</Link>
      <section className="card">
        <h1 className="h1">{c.name}</h1>
        <p className="muted">{c.course?.title ?? "No course"} · Teacher {c.teacher.fullName}</p>
        <form action={enrolInClass.bind(null, c.id)} className="mt-3 flex gap-2"><input name="studentCode" className="input max-w-xs" placeholder="Enrol by Student ID (EMA-2026-000001)" required /><button className="btn">Enrol</button></form>
        <div className="mt-3 flex flex-wrap gap-2">{c.enrollments.map((e) => <Link key={e.id} href={`/admin/students/${e.studentId}`}><Badge tone="blue">{e.student.user.fullName} · {e.student.studentCode}</Badge></Link>)}</div>
      </section>

      <section className="card">
        <h2 className="h2 mb-2">Schedule a class session</h2>
        <form action={scheduleMeeting.bind(null, c.id)} className="flex flex-wrap gap-2">
          <input name="title" className="input flex-1" placeholder="Title" /><input name="scheduledAt" type="datetime-local" className="input w-auto" required /><input name="durationMin" type="number" defaultValue={60} className="input w-24" /><button className="btn">Schedule</button>
        </form>
      </section>

      {c.meetings.map((m) => (
        <section key={m.id} className="card">
          <h3 className="font-semibold">{m.title} <span className="text-sm font-normal text-slate-500">· {fmtDate(m.scheduledAt, true)} · {m.durationMin} min</span></h3>
          <form action={recordAttendance.bind(null, m.id)} className="mt-2">
            <table className="table"><thead><tr><th>Student</th><th>Attendance</th><th>Participation (1-5)</th></tr></thead>
              <tbody>{c.enrollments.map((e) => {
                const rec = m.attendance.find((a) => a.studentId === e.studentId);
                return <tr key={e.id}><td>{e.student.user.fullName}</td>
                  <td><select name={`status_${e.studentId}`} defaultValue={rec?.status ?? ""} className="input w-36"><option value="">—</option><option>PRESENT</option><option>LATE</option><option>ABSENT</option><option>EXCUSED</option></select></td>
                  <td><input name={`part_${e.studentId}`} type="number" min={1} max={5} defaultValue={rec?.participation ?? ""} className="input w-20" /></td></tr>;
              })}</tbody></table>
            <button className="btn btn-sm mt-2">Save attendance</button>
          </form>
        </section>
      ))}

      <section className="card">
        <h2 className="h2 mb-2">Homework</h2>
        <form action={createHomework} className="mb-4 grid gap-2 sm:grid-cols-3">
          <input type="hidden" name="classId" value={c.id} />
          <input name="title" className="input" placeholder="Title" required /><input name="dueAt" type="date" className="input" />
          <select name="skill" className="input"><option value="">Skill</option>{["LISTENING", "SPEAKING", "READING", "WRITING"].map((s) => <option key={s}>{s}</option>)}</select>
          <textarea name="instructions" className="input sm:col-span-3" placeholder="Instructions" required /><button className="btn sm:col-span-3">Assign to class</button>
        </form>
        {c.homework.map((h) => (
          <div key={h.id} className="mb-4 border-t border-slate-100 pt-3">
            <div className="font-semibold">{h.title} <span className="text-xs text-slate-500">due {fmtDate(h.dueAt)} · {h.submissions.length}/{c.enrollments.length} submitted</span></div>
            {h.submissions.map((s) => (
              <form key={s.id} action={reviewHomework.bind(null, s.id)} className="mt-2 rounded bg-slate-50 p-2 text-sm">
                <b>{s.student.user.fullName}</b> <span className="text-xs text-slate-500">{fmtDate(s.submittedAt, true)}</span>
                <p className="whitespace-pre-line">{s.content}</p>
                <div className="mt-1 flex gap-2"><input name="score" type="number" defaultValue={s.score ?? ""} className="input w-24" placeholder="%" /><input name="feedback" defaultValue={s.feedback ?? ""} className="input flex-1" placeholder="Feedback" /><button className="btn btn-sm">Save</button></div>
              </form>
            ))}
          </div>
        ))}
      </section>
    </div>
  );
}
