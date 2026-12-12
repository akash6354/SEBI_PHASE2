/** Per-user settings with defaults (SPEC §6.5, §6.7, §10, §12). Pure: safe on client and server. */
export const LANGS = ["c", "cpp", "java", "python"] as const;
export type Lang = (typeof LANGS)[number];
export const LANG_LABEL: Record<Lang, string> = { c: "C", cpp: "C++", java: "Java", python: "Python" };

export type CompletionRule = {
  requireLesson: boolean;
  minCorrectPerCell: number;
  accuracyWindow: number;
  accuracyThreshold: number;
  requireHardPerType: boolean;
  requireMisconceptionsFixed: boolean;
};

export type WeakRule = {
  rollingWindow: number;
  rollingThreshold: number;
  misconceptionCount: number;
  misconceptionDays: number;
  reviewPassThreshold: number;
  miniGauntletSize: number;
  miniGauntletPass: number;
};

export type UserSettings = {
  preferredLanguages: Lang[];
  dailyMinutes: number;
  examDate: string | null; // YYYY-MM-DD
  showExtended: boolean;
  strictWeakMode: boolean;
  completion: CompletionRule;
  weak: WeakRule;
  pasteGuard: boolean;
  planPhases: { learn: number; strengthen: number; exam: number };
};

export const DEFAULT_SETTINGS: UserSettings = {
  preferredLanguages: [...LANGS],
  dailyMinutes: 120,
  examDate: null,
  showExtended: false,
  strictWeakMode: false,
  completion: {
    requireLesson: true,
    minCorrectPerCell: 2,
    accuracyWindow: 30,
    accuracyThreshold: 0.8,
    requireHardPerType: true,
    requireMisconceptionsFixed: true,
  },
  weak: {
    rollingWindow: 20,
    rollingThreshold: 0.65,
    misconceptionCount: 3,
    misconceptionDays: 14,
    reviewPassThreshold: 0.7,
    miniGauntletSize: 15,
    miniGauntletPass: 0.8,
  },
  pasteGuard: true,
  planPhases: { learn: 0.5, strengthen: 0.25, exam: 0.25 },
};

/** Deep-merge stored (possibly partial / older) settings over the defaults. */
export function resolveSettings(stored: unknown): UserSettings {
  const s = (stored && typeof stored === "object" ? stored : {}) as Partial<UserSettings>;
  const langs = Array.isArray(s.preferredLanguages)
    ? s.preferredLanguages.filter((l): l is Lang => (LANGS as readonly string[]).includes(l))
    : DEFAULT_SETTINGS.preferredLanguages;
  return {
    ...DEFAULT_SETTINGS,
    ...s,
    preferredLanguages: langs.length ? langs : DEFAULT_SETTINGS.preferredLanguages,
    completion: { ...DEFAULT_SETTINGS.completion, ...(s.completion ?? {}) },
    weak: { ...DEFAULT_SETTINGS.weak, ...(s.weak ?? {}) },
    planPhases: { ...DEFAULT_SETTINGS.planPhases, ...(s.planPhases ?? {}) },
  };
}
