import { notFound, redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { getAttemptForTaking } from "@/lib/exams";
import { ExamRunner } from "./runner";

export const instant = false;

export default async function AttemptPage({ params }: PageProps<"/exams/attempt/[attemptId]">) {
  const { attemptId } = await params;
  const { student } = await requireStudent();
  const data = await getAttemptForTaking(student.id, attemptId);
  if (!data) notFound();
  if (data.attempt.status !== "IN_PROGRESS") redirect(`/exams/result/${attemptId}`);
  const deadline = data.attempt.timeLimitMin ? data.attempt.startedAt.getTime() + data.attempt.timeLimitMin * 60_000 : null;
  return (
    <ExamRunner attemptId={attemptId} title={data.attempt.assessmentTitle} attemptNo={data.attempt.attemptNo}
      deadline={deadline} questions={data.questions} />
  );
}
