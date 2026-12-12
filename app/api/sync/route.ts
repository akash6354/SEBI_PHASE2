import { apiUser } from "@/lib/identity";
import { applySyncItems, type SyncItem } from "@/lib/sync";

/** Offline sync endpoint (SPEC §14). Idempotent: items dedupe on clientId. */
export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "no user" }, { status: 401 });
  const { items } = (await req.json()) as { items: SyncItem[] };
  const accepted = await applySyncItems(user, Array.isArray(items) ? items : []);
  return Response.json({ accepted });
}
