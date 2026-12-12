import { requireUser } from "@/lib/identity";
import { getEnglish } from "@/lib/writing/content";
import { getSyllabus } from "@/lib/content/syllabus";
import { DrillRunner } from "./drill-runner";

export const metadata = { title: "Writing drills" };

export default async function DrillsPage({ searchParams }: PageProps<"/writing/drills">) {
  await requireUser();
  const sp = await searchParams;
  const node = typeof sp.node === "string" ? sp.node : "";
  const syl = getSyllabus();
  const drills = getEnglish().drills.filter((d) => !node || d.nodeId === node);
  const nodes = [...new Set(getEnglish().drills.map((d) => d.nodeId))].map((id) => ({ id, title: syl.byId.get(id)?.title ?? id }));
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-semibold">Drills</h1>
      <DrillRunner drills={drills} nodes={nodes} node={node} />
    </div>
  );
}
