import { requireUser } from "@/lib/identity";
import { readExamConfig } from "@/lib/exam-config";
import { examFacts, type ExamKind } from "@/lib/mocks/exam-facts";
import { ExamStart } from "@/components/exam/exam-start";

export const metadata = { title: "Instructions" };

export default async function ExamStartPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const kind: ExamKind = sp.kind === "paper1" ? "paper1" : sp.kind === "weekly" ? "weekly" : "paper2";
  const cfg = await readExamConfig();
  const { paperTitle, facts } = examFacts(cfg, kind);
  return <ExamStart kind={kind} examName={cfg.examName} paperTitle={paperTitle} username={user.username} facts={facts} />;
}
