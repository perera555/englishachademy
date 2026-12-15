import "server-only";
import { db } from "./db";

/** Admin-configurable rules. Stored in the Setting table; these are the defaults. */
export const DEFAULT_SETTINGS = {
  /** % of mandatory session content that must be completed */
  minContentPercent: 100,
  /** minimum session-assessment score to complete a session */
  sessionPassMark: 70,
  /** default retake limit for assessments without their own (null = unlimited) */
  defaultMaxAttempts: null as number | null,
  /** sessions unlock one after another */
  sequentialSessions: true,
  /** next level's courses unlock only after passing the previous level's final exam */
  levelGateEnabled: true,
  /** final-exam score needed to move up a level */
  levelPassMark: 70,
  /** days without activity before a student is flagged as "stopped learning" */
  inactiveDays: 7,
  /** skill average below this is flagged as a weak area */
  weakSkillThreshold: 60,
};

export type Settings = typeof DEFAULT_SETTINGS;

export async function getSettings(): Promise<Settings> {
  const rows = await db.setting.findMany();
  const out: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const r of rows) if (r.key in DEFAULT_SETTINGS) out[r.key] = r.value;
  return out as Settings;
}

export async function saveSettings(patch: Partial<Settings>) {
  for (const [key, value] of Object.entries(patch)) {
    if (!(key in DEFAULT_SETTINGS)) continue;
    await db.setting.upsert({
      where: { key },
      create: { key, value: value as never },
      update: { value: value as never },
    });
  }
}
