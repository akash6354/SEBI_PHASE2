import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/identity";

export default async function Home() {
  const user = await getCurrentUser();
  redirect(user ? "/dashboard" : "/start");
}
