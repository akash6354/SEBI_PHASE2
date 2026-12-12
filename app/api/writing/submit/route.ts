import { apiUser } from "@/lib/identity";
import { submitWriting } from "@/lib/writing/service";

export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "no user" }, { status: 401 });
  const b = (await req.json()) as { taskId: string; text: string; wpm: number | null; parentId: number | null; clientId?: string };
  try {
    return Response.json(await submitWriting(user, b));
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 400 });
  }
}
