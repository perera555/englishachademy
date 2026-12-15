import "server-only";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import QRCode from "qrcode";
import type { ReportData } from "./analytics";
import type { ResultSheet } from "./result-sheet";
import { skillLabel } from "./analytics";
import { TYPE_LABELS } from "./exams";
import { BRAND as B, CREST } from "./brand";

/** Draws the academy crest with its top-left corner at (x, yTop); width = size points. */
function drawCrest(page: PDFPage, x: number, yTop: number, size: number) {
  const scale = size / 120;
  const opt = (color: ReturnType<typeof rgb>) => ({ x, y: yTop, scale, color, borderWidth: 0 });
  const gold = rgb(0.96, 0.62, 0.04), navy = rgb(0.118, 0.227, 0.541), laurel = rgb(0.72, 0.47, 0.12);
  page.drawSvgPath(CREST.laurelLeft, opt(laurel));
  page.drawSvgPath(CREST.laurelRight, opt(laurel));
  page.drawSvgPath(CREST.shield, opt(gold));
  page.drawSvgPath(CREST.inner, opt(navy));
  page.drawSvgPath(CREST.star, opt(gold));
  page.drawSvgPath(CREST.bookLeft, opt(rgb(1, 1, 1)));
  page.drawSvgPath(CREST.bookRight, opt(rgb(0.93, 0.95, 1)));
}

const BRAND = rgb(0.114, 0.306, 0.847);
const INK = rgb(0.09, 0.13, 0.2);
const MUTED = rgb(0.4, 0.45, 0.52);
const LINE = rgb(0.88, 0.9, 0.93);
const A4: [number, number] = [595.28, 841.89];

/** Standard PDF fonts are WinAnsi: drop characters they cannot encode (emoji, Sinhala). */
const clean = (s: unknown) => String(s ?? "").replace(/[–—]/g, "-").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
const d = (iso: string | Date | null | undefined) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "-");
const p = (n: number | null | undefined) => (n === null || n === undefined ? "-" : `${Math.round(n * 10) / 10}%`);

class Writer {
  doc!: PDFDocument; page!: PDFPage; font!: PDFFont; bold!: PDFFont; y = 0;
  constructor(private title: string, private subtitle: string) {}
  async init() {
    this.doc = await PDFDocument.create();
    this.doc.setTitle(clean(this.title)); this.doc.setAuthor("English Master Academy"); this.doc.setProducer("English Master Academy");
    this.font = await this.doc.embedFont(StandardFonts.Helvetica);
    this.bold = await this.doc.embedFont(StandardFonts.HelveticaBold);
    this.newPage();
    return this;
  }
  newPage() {
    this.page = this.doc.addPage(A4);
    const [w, h] = A4;
    this.page.drawRectangle({ x: 0, y: h - 70, width: w, height: 70, color: rgb(0.118, 0.227, 0.541) });
    this.page.drawRectangle({ x: 0, y: h - 73, width: w, height: 3, color: rgb(0.96, 0.62, 0.04) });
    drawCrest(this.page, 36, h - 8, 46);
    this.page.drawText("ENGLISH MASTER ACADEMY", { x: 92, y: h - 32, size: 16, font: this.bold, color: rgb(1, 1, 1) });
    this.page.drawText(B.mottoAscii, { x: 92, y: h - 45, size: 7, font: this.font, color: rgb(0.99, 0.83, 0.45) });
    this.page.drawText(clean(this.subtitle).toUpperCase(), { x: 92, y: h - 60, size: 9, font: this.bold, color: rgb(0.85, 0.9, 1) });
    this.page.drawLine({ start: { x: 40, y: 32 }, end: { x: w - 40, y: 32 }, color: LINE, thickness: 0.5 });
    this.page.drawText(`(c) ${B.year} ${B.name} - Created by ${B.founder}`, { x: 40, y: 20, size: 7.5, font: this.font, color: MUTED });
    this.page.drawText(`Page ${this.doc.getPageCount()}`, { x: w - 80, y: 20, size: 8, font: this.font, color: MUTED });
    this.y = h - 96;
  }
  ensure(space: number) { if (this.y - space < 40) this.newPage(); }
  text(s: unknown, o: { size?: number; bold?: boolean; color?: ReturnType<typeof rgb>; x?: number; width?: number; gap?: number } = {}) {
    const size = o.size ?? 10, font = o.bold ? this.bold : this.font, x = o.x ?? 40, width = o.width ?? A4[0] - x - 40;
    const words = clean(s).split(/\s+/); let line = "";
    const lines: string[] = [];
    for (const w of words) { const t = line ? `${line} ${w}` : w; if (font.widthOfTextAtSize(t, size) > width && line) { lines.push(line); line = w; } else line = t; }
    if (line) lines.push(line);
    for (const l of lines) { this.ensure(size + 4); this.page.drawText(l, { x, y: this.y, size, font, color: o.color ?? INK }); this.y -= size + 4; }
    this.y -= o.gap ?? 2;
  }
  heading(s: string) { this.ensure(40); this.y -= 8; this.text(s, { size: 13, bold: true, color: BRAND, gap: 2 }); this.page.drawLine({ start: { x: 40, y: this.y + 4 }, end: { x: A4[0] - 40, y: this.y + 4 }, color: LINE, thickness: 1 }); this.y -= 6; }
  kv(pairs: [string, unknown][], cols = 3) {
    const colW = (A4[0] - 80) / cols;
    for (let i = 0; i < pairs.length; i += cols) {
      this.ensure(30);
      pairs.slice(i, i + cols).forEach(([k, v], j) => {
        this.page.drawText(clean(k), { x: 40 + j * colW, y: this.y, size: 7.5, font: this.font, color: MUTED });
        this.page.drawText(clean(v).slice(0, 40), { x: 40 + j * colW, y: this.y - 12, size: 10, font: this.bold, color: INK });
      });
      this.y -= 28;
    }
  }
  table(headers: string[], rows: unknown[][], widths: number[]) {
    const total = widths.reduce((a, b) => a + b, 0), scale = (A4[0] - 80) / total;
    const ws = widths.map((w) => w * scale);
    const drawRow = (cells: unknown[], bold = false) => {
      this.ensure(16);
      let x = 40;
      cells.forEach((c, i) => {
        let t = clean(c); const f = bold ? this.bold : this.font;
        while (t && f.widthOfTextAtSize(t, 8) > ws[i] - 4) t = t.slice(0, -1);
        this.page.drawText(t, { x: x + 2, y: this.y, size: 8, font: f, color: bold ? MUTED : INK }); x += ws[i];
      });
      this.page.drawLine({ start: { x: 40, y: this.y - 4 }, end: { x: A4[0] - 40, y: this.y - 4 }, color: LINE, thickness: 0.5 });
      this.y -= 14;
    };
    drawRow(headers, true);
    for (const r of rows) drawRow(r);
    this.y -= 4;
  }
  bars(rows: { label: string; current: number | null; previous: number | null }[]) {
    for (const r of rows) {
      this.ensure(18);
      const x0 = 150, w = A4[0] - x0 - 90;
      this.page.drawText(clean(r.label), { x: 40, y: this.y, size: 9, font: this.font, color: INK });
      this.page.drawRectangle({ x: x0, y: this.y - 2, width: w, height: 9, color: rgb(0.95, 0.96, 0.97) });
      if (r.previous !== null) this.page.drawRectangle({ x: x0, y: this.y - 2, width: (w * r.previous) / 100, height: 9, color: rgb(0.8, 0.83, 0.87) });
      if (r.current !== null) this.page.drawRectangle({ x: x0, y: this.y, width: (w * r.current) / 100, height: 5, color: BRAND });
      this.page.drawText(`${p(r.current)}${r.previous !== null ? ` (prev ${p(r.previous)})` : ""}`, { x: x0 + w + 6, y: this.y, size: 7.5, font: this.font, color: MUTED });
      this.y -= 16;
    }
  }
  line(points: number[], passMark = 70) {
    const h = 110; this.ensure(h + 20);
    const x0 = 60, w = A4[0] - 100, y0 = this.y - h;
    for (const t of [0, 50, 100]) {
      const yy = y0 + (t / 100) * h;
      this.page.drawLine({ start: { x: x0, y: yy }, end: { x: x0 + w, y: yy }, color: LINE, thickness: 0.5 });
      this.page.drawText(String(t), { x: 40, y: yy - 3, size: 7, font: this.font, color: MUTED });
    }
    this.page.drawLine({ start: { x: x0, y: y0 + (passMark / 100) * h }, end: { x: x0 + w, y: y0 + (passMark / 100) * h }, color: rgb(0.96, 0.62, 0.04), thickness: 0.8, dashArray: [3, 3] });
    if (points.length) {
      const xs = (i: number) => x0 + (points.length === 1 ? w / 2 : (i * w) / (points.length - 1));
      points.forEach((v, i) => {
        const yy = y0 + (v / 100) * h;
        if (i > 0) this.page.drawLine({ start: { x: xs(i - 1), y: y0 + (points[i - 1] / 100) * h }, end: { x: xs(i), y: yy }, color: BRAND, thickness: 1.5 });
        this.page.drawCircle({ x: xs(i), y: yy, size: 2.5, color: BRAND });
      });
    } else this.page.drawText("No examinations in this period", { x: x0 + 10, y: y0 + h / 2, size: 9, font: this.font, color: MUTED });
    this.y = y0 - 14;
  }
  /** Student photo at the top-right of the current page (passport style). */
  async photo(p: { bytes: Uint8Array; kind: "png" | "jpg" } | null, name: string) {
    const x = A4[0] - 40 - 70, yTop = A4[1] - 88;
    if (p) {
      const img = p.kind === "png" ? await this.doc.embedPng(p.bytes) : await this.doc.embedJpg(p.bytes);
      this.page.drawImage(img, { x, y: yTop - 84, width: 70, height: 84 });
    } else {
      this.page.drawRectangle({ x, y: yTop - 84, width: 70, height: 84, color: rgb(0.93, 0.95, 1) });
      const initial = clean(name).charAt(0).toUpperCase() || "?";
      this.page.drawText(initial, { x: x + 35 - this.bold.widthOfTextAtSize(initial, 30) / 2, y: yTop - 52, size: 30, font: this.bold, color: BRAND });
    }
    this.page.drawRectangle({ x, y: yTop - 84, width: 70, height: 84, borderColor: rgb(0.96, 0.62, 0.04), borderWidth: 1.5 });
  }
  async save() { return this.doc.save(); }
}

type Photo = { bytes: Uint8Array; kind: "png" | "jpg" } | null;

export function pdfResponse(bytes: Uint8Array, filename: string) {
  return new Response(Buffer.from(bytes), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${filename}"`, "Cache-Control": "private, no-store" } });
}

export async function profilePdf(s: { name: string; code: string; email: string; contact: string | null; country: string | null; language: string; registered: Date; level: string; programme: string | null; status: string; subscription: string; done: number; total: number; photo?: Photo }) {
  const w = await new Writer(`Student profile ${s.code}`, "Student profile").init();
  await w.photo(s.photo ?? null, s.name);
  w.text(s.name, { size: 20, bold: true }); w.text(`Student ID: ${s.code}`, { size: 12, color: BRAND, gap: 10 });
  w.heading("Personal details");
  w.kv([["Full name", s.name], ["Email", s.email], ["Contact number", s.contact ?? "-"], ["Country", s.country ?? "-"], ["Explanation language", s.language], ["Registration date", d(s.registered)]]);
  w.heading("Learning");
  w.kv([["Current level", s.level], ["Programme", s.programme ?? "-"], ["Learning progress", `${s.done}/${s.total} sessions`], ["Account status", s.status], ["Access", s.subscription], ["Generated", d(new Date())]]);
  return w.save();
}

export async function reportPdf(data: ReportData, reportNo: string, photo: Photo = null) {
  const w = await new Writer(`Progress report ${reportNo}`, `${data.kind} progress report - ${reportNo}`).init();
  await w.photo(photo, data.student.name);
  w.text(data.student.name, { size: 18, bold: true });
  w.kv([["Student ID", data.student.code], ["Registration date", d(data.student.registrationDate)], ["Current level", data.student.level], ["Course(s)", data.student.courses.join(", ") || "-"], ["Report period", `${d(data.period.from)} - ${d(data.period.to)}`], ["Generated", d(data.generatedAt)]]);
  const a = data.academic;
  w.heading("Performance summary");
  w.kv([["Total lessons", a.totalLessons], ["Completed lessons", a.completedLessons], ["Pending lessons", a.pendingLessons], ["Exercises", a.totalExercises], ["Examinations", a.totalExams], ["Average score", p(a.averageScore)], ["Highest score", p(a.highestScore)], ["Latest score", p(a.latestScore)], ["Pass rate", a.passRate === null ? "-" : `${a.passRate}%`], ["Not yet passed", a.failedAssessments], ["Improvement", a.improvement === null ? "-" : `${a.improvement > 0 ? "+" : ""}${a.improvement}`], ["Learning time", `${data.additional.learningMinutes} min`]], 4);
  w.heading("Four-skills analysis");
  w.bars(data.skills.map((s) => ({ label: skillLabel(s.skill), current: s.current, previous: s.previous })));
  w.table(["Skill", "Current", "Previous", "Change", "Weak areas"], data.skills.map((s) => [skillLabel(s.skill), p(s.current), p(s.previous), s.improvement ?? "-", s.weakAreas.join(", ") || "-"]), [2, 1, 1, 1, 4]);
  w.heading("Additional performance");
  w.bars(data.additional.skills.map((s) => ({ label: skillLabel(s.skill), current: s.current, previous: s.previous })));
  w.text(`Consistency: ${data.additional.consistency}% (${data.additional.activeDays} of ${data.additional.periodDays} days active).  Attendance: ${data.additional.attendance ? `${data.additional.attendance.present}/${data.additional.attendance.total} classes` : "self-paced"}.`);
  w.heading("Progress chart");
  w.line(data.examTrend.map((e) => e.percentage));
  w.heading("Examination history");
  w.table(["Date", "Examination", "Type", "Attempt", "Score", "Result"], data.examHistory.map((e) => [d(e.date), e.title, TYPE_LABELS[e.type], `#${e.attemptNo}`, p(e.percentage), e.passed ? "Pass" : "Not yet" + (e.estimate ? " (est.)" : "")]), [1.4, 4, 1.4, 0.8, 1, 1.3]);
  w.heading("Recommendations");
  if (!data.recommendations.length) w.text("Balanced progress across skills. Continue daily practice.");
  for (const r of data.recommendations) w.text(`${skillLabel(r.skill)} (${p(r.average)}): ${r.steps.join("; ")}.`);
  if (data.nextSessions.length) { w.text("Next sessions:", { bold: true }); data.nextSessions.forEach((n) => w.text(`- ${n}`)); }
  if (data.revision.length) { w.text("Revision:", { bold: true }); data.revision.forEach((n) => w.text(`- ${n}`)); }
  w.heading("Teacher comments");
  if (!data.teacherComments.length) w.text("No teacher comments in this period.", { color: MUTED });
  for (const c of data.teacherComments) w.text(`${d(c.date)} - ${c.author}: ${c.comment}`);
  w.text("Speaking and writing results marked (est.) are AI estimates, not official examiner scores.", { size: 8, color: MUTED });
  return w.save();
}

export async function resultSheetPdf(sheet: ResultSheet, photo: Photo = null) {
  const w = await new Writer(`Result sheet ${sheet.student.code}`, "Zero-to-Hero academic result sheet").init();
  await w.photo(photo, sheet.student.name);
  w.text(sheet.student.name, { size: 18, bold: true });
  const s = sheet.summary;
  w.kv([["Student ID", sheet.student.code], ["Current level", sheet.student.level], ["Registered", d(sheet.student.registrationDate)], ["Exam attempts", s.totalAttempts], ["Exams passed", `${s.passed}/${s.distinctExams}`], ["Average score", p(s.average)], ["Sessions completed", s.sessionsCompleted], ["Certificates", s.certificates], ["Generated", d(sheet.generatedAt)]]);
  for (const l of sheet.levels) {
    w.heading(`Level ${l.order}: ${l.level} - ${l.status}`);
    w.text(`Sessions ${l.sessionsDone}/${l.sessionsTotal} - ${l.totalAttempts} attempt(s)${l.average !== null ? ` - average best ${p(l.average)}` : ""}`, { size: 9, color: MUTED });
    if (l.skills.length) w.text(`Skills: ${l.skills.map((x) => `${skillLabel(x.skill)} ${x.average}%`).join(", ")}`, { size: 9 });
    l.certificates.forEach((c) => w.text(`Certificate ${c.no} - ${c.course} (${c.score}%)`, { size: 9, color: BRAND }));
    if (!l.exams.length) { w.text("No examinations taken at this level yet.", { size: 9, color: MUTED }); continue; }
    w.table(["Examination", "Type", "Att.", "Date", "C/W/-", "Score", "Result"],
      l.exams.flatMap((e) => e.attempts.map((a, i) => [i === 0 ? e.title : "", i === 0 ? TYPE_LABELS[e.type] : "", `#${a.attemptNo}`, d(a.date), `${a.correct}/${a.incorrect}/${a.unanswered}`,
        p(a.percentage) + (a.band !== null ? ` (B${a.band})` : a.pte !== null ? ` (PTE ${a.pte})` : ""), a.passed ? "Pass" : "Not yet"])), [4, 1.4, 0.6, 1.4, 1, 1.4, 1]);
  }
  w.text("Marks marked as estimates and IELTS/PTE bands are AI estimates, not official examiner scores.", { size: 8, color: MUTED });
  return w.save();
}

export async function certificatePdf(c: { certificateNo: string; studentName: string; studentCode: string; courseTitle: string; levelName: string; finalScore: number; completionDate: Date; verifyUrl: string; revoked: boolean; photo?: Photo }) {
  const doc = await PDFDocument.create();
  doc.setTitle(`Certificate ${c.certificateNo}`);
  const page = doc.addPage([A4[1], A4[0]]); // landscape
  const [W, H] = [A4[1], A4[0]];
  const font = await doc.embedFont(StandardFonts.TimesRoman), bold = await doc.embedFont(StandardFonts.TimesRomanBold), sans = await doc.embedFont(StandardFonts.Helvetica);
  page.drawRectangle({ x: 20, y: 20, width: W - 40, height: H - 40, borderColor: BRAND, borderWidth: 3 });
  page.drawRectangle({ x: 30, y: 30, width: W - 60, height: H - 60, borderColor: rgb(0.96, 0.62, 0.04), borderWidth: 1 });
  const center = (t: string, y: number, size: number, f = font, color = INK) => page.drawText(clean(t), { x: (W - f.widthOfTextAtSize(clean(t), size)) / 2, y, size, font: f, color });
  drawCrest(page, W / 2 - 32, H - 44, 64);
  center("ENGLISH MASTER ACADEMY", H - 140, 26, bold, rgb(0.118, 0.227, 0.541));
  center(B.mottoAscii, H - 154, 8, sans, rgb(0.72, 0.47, 0.12));
  center("Certificate of Course Completion", H - 180, 18, font, MUTED);
  center("This is to certify that", H - 212, 13);
  center(c.studentName, H - 246, 30, bold);
  center(`Student ID: ${c.studentCode}`, H - 266, 11, sans, MUTED);
  center("has successfully completed the course", H - 294, 13);
  center(c.courseTitle, H - 322, 22, bold, BRAND);
  center(`${c.levelName}  -  Final assessment result: ${Math.round(c.finalScore * 10) / 10}%`, H - 346, 12);
  center(`Completion date: ${d(c.completionDate)}`, H - 364, 11);
  page.drawText(clean(`Certificate No. ${c.certificateNo}`), { x: 60, y: 80, size: 10, font: sans, color: INK });
  page.drawText(clean(`Verify: ${c.verifyUrl}`), { x: 60, y: 64, size: 9, font: sans, color: MUTED });
  page.drawLine({ start: { x: W / 2 - 90, y: 115 }, end: { x: W / 2 + 90, y: 115 }, color: INK, thickness: 0.8 });
  center(B.founder, 100, 11, bold, INK);
  center("Founder, English Master Academy", 84, 9, sans, MUTED);
  const qr = await QRCode.toBuffer(c.verifyUrl, { margin: 1, width: 240 });
  const img = await doc.embedPng(qr);
  page.drawImage(img, { x: W - 160, y: 55, width: 100, height: 100 });
  if (c.photo) {
    const ph = c.photo.kind === "png" ? await doc.embedPng(c.photo.bytes) : await doc.embedJpg(c.photo.bytes);
    page.drawImage(ph, { x: 60, y: H - 170, width: 80, height: 96 });
    page.drawRectangle({ x: 60, y: H - 170, width: 80, height: 96, borderColor: rgb(0.96, 0.62, 0.04), borderWidth: 2 });
  }
  // faint crest watermark
  page.drawSvgPath(CREST.shield, { x: W / 2 - 120, y: H / 2 + 140, scale: 2, color: rgb(0.118, 0.227, 0.541), opacity: 0.05, borderWidth: 0 });
  if (c.revoked) center("REVOKED", H / 2, 80, bold, rgb(0.86, 0.15, 0.15));
  return doc.save();
}
