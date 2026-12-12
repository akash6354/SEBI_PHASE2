"use server";
import { redirect } from "next/navigation";
import { endSession } from "@/lib/identity";

export async function switchUserAction() {
  await endSession();
  redirect("/start");
}
