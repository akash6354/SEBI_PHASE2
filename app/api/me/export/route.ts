import { apiUser } from "@/lib/identity";
import { exportUserData } from "@/lib/user-data";

export async function GET() {
  const user = await apiUser();
  if (!user) return Response.json({ error: "no user" }, { status: 401 });
  const bundle = await exportUserData(user.id);
  const date = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(bundle), {
    headers: {
      "content-type": "application/json",
      "content-disposition": `attachment; filename="dryrun-${user.username}-${date}.json"`,
    },
  });
}
