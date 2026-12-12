import { requireUser } from "@/lib/identity";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const user = await requireUser();
  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-semibold">Hello, {user.username}</h1>
      <p className="text-muted-foreground">Your dashboard is being built.</p>
    </div>
  );
}
