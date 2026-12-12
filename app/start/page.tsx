import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/identity";
import { StartForm } from "./start-form";

export const metadata = { title: "Start" };

export default async function StartPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <StartForm />
    </main>
  );
}
