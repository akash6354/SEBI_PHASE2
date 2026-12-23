"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { endAdminSession, endSession, requireUser } from "@/lib/identity";
import { db, schema } from "@/lib/db";
import { resolveSettings, LANGS, type UserSettings } from "@/lib/settings";
import { writeExamConfig, resetExamConfig } from "@/lib/exam-config";

export async function switchUserAction() {
  await endSession();
  await endAdminSession();
  redirect("/start");
}

const num = (v: FormDataEntryValue | null, min: number, max: number, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

export async function saveSettingsAction(_prev: { ok?: boolean; error?: string }, form: FormData): Promise<{ ok?: boolean; error?: string }> {
  const user = await requireUser();
  const cur = resolveSettings(user.settings);
  const langs = LANGS.filter((l) => form.getAll("lang").includes(l));
  const examDate = String(form.get("examDate") ?? "").trim();
  if (examDate && !/^\d{4}-\d{2}-\d{2}$/.test(examDate)) return { error: "Exam date must be YYYY-MM-DD" };
  const next: UserSettings & { timeZone: string } = {
    ...cur,
    preferredLanguages: langs.length ? langs : cur.preferredLanguages,
    dailyMinutes: num(form.get("dailyMinutes"), 15, 720, cur.dailyMinutes),
    examDate: examDate || null,
    showExtended: form.get("showExtended") === "on",
    strictWeakMode: form.get("strictWeakMode") === "on",
    pasteGuard: form.get("pasteGuard") === "on",
    completion: {
      requireLesson: form.get("c.requireLesson") === "on",
      minCorrectPerCell: num(form.get("c.minCorrectPerCell"), 1, 10, cur.completion.minCorrectPerCell),
      accuracyWindow: num(form.get("c.accuracyWindow"), 5, 200, cur.completion.accuracyWindow),
      accuracyThreshold: num(form.get("c.accuracyThreshold"), 10, 100, cur.completion.accuracyThreshold * 100) / 100,
      requireHardPerType: form.get("c.requireHardPerType") === "on",
      requireMisconceptionsFixed: form.get("c.requireMisconceptionsFixed") === "on",
    },
    weak: {
      rollingWindow: num(form.get("w.rollingWindow"), 5, 200, cur.weak.rollingWindow),
      rollingThreshold: num(form.get("w.rollingThreshold"), 10, 100, cur.weak.rollingThreshold * 100) / 100,
      misconceptionCount: num(form.get("w.misconceptionCount"), 1, 20, cur.weak.misconceptionCount),
      misconceptionDays: num(form.get("w.misconceptionDays"), 1, 90, cur.weak.misconceptionDays),
      reviewPassThreshold: num(form.get("w.reviewPassThreshold"), 10, 100, cur.weak.reviewPassThreshold * 100) / 100,
      miniGauntletSize: num(form.get("w.miniGauntletSize"), 5, 60, cur.weak.miniGauntletSize),
      miniGauntletPass: num(form.get("w.miniGauntletPass"), 10, 100, cur.weak.miniGauntletPass * 100) / 100,
    },
    planPhases: cur.planPhases,
    timeZone: String(form.get("timeZone") || "Asia/Kolkata"),
  };
  try { new Intl.DateTimeFormat("en", { timeZone: next.timeZone }); } catch { return { error: `Unknown time zone ${next.timeZone}` }; }
  await db.update(schema.users).set({ settings: next }).where(eq(schema.users.id, user.id));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveExamConfigAction(_prev: { ok?: boolean; error?: string }, form: FormData): Promise<{ ok?: boolean; error?: string }> {
  await requireUser();
  if (form.get("reset") === "1") { await resetExamConfig(); revalidatePath("/", "layout"); return { ok: true }; }
  let value: unknown;
  try { value = JSON.parse(String(form.get("json") ?? "")); } catch (e) { return { error: `Invalid JSON: ${e instanceof Error ? e.message : e}` }; }
  const r = await writeExamConfig(value);
  if (!r.ok) return { error: r.error };
  revalidatePath("/", "layout");
  return { ok: true };
}
