import { aiAvailable } from "@/lib/ai";
import { requireUser } from "@/lib/identity";
import { Player } from "./player";

export const metadata = { title: "Practice" };

export default async function PracticeSession({ params, searchParams }: PageProps<"/practice/[id]">) {
  await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const back = typeof sp.back === "string" && sp.back.startsWith("/") ? sp.back : "/dashboard";
  return <Player sessionId={id} back={back} aiEnabled={aiAvailable()} />;
}
