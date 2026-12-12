import { apiUser } from "@/lib/identity";
import { importUserData, type ExportBundle } from "@/lib/user-data";

export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "no user" }, { status: 401 });
  try {
    const bundle = (await req.json()) as ExportBundle;
    const counts = await importUserData(user.id, bundle);
    return Response.json({ ok: true, counts });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 400 });
  }
}
