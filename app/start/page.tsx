import { redirect } from "next/navigation";
import { getCurrentUser, isAdmin } from "@/lib/identity";
import { StartForm } from "./start-form";

export const metadata = { title: "Start" };

export default async function StartPage({ searchParams }: PageProps<"/start">) {
  // /admin sends anyone without an admin session here with ?admin=1: show the admin password form.
  const admin = (await searchParams).admin === "1";
  if (admin && (await isAdmin())) redirect("/admin");
  if (!admin && (await getCurrentUser())) redirect("/dashboard");
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <StartForm admin={admin} />
    </main>
  );
}
