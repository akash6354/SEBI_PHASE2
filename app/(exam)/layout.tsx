import { requireUser } from "@/lib/identity";

/** Exam hall: no app header or navigation, a fixed light theme, full height. */
export default async function ExamLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return <div className="exam-hall flex min-h-dvh flex-1 flex-col">{children}</div>;
}
