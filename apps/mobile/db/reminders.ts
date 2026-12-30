import { DEFAULT_REMINDERS } from '@/constants/defaults';
import { STORAGE_KEYS } from '@/constants/storage';
import { getJson, setJson } from '@/db/appState/appState';
import type { Reminders } from '@/types/body';

export async function getReminders(): Promise<Reminders> {
  const saved = await getJson<Partial<Reminders>>(STORAGE_KEYS.reminders);
  return { weigh: { ...DEFAULT_REMINDERS.weigh, ...saved?.weigh }, measure: { ...DEFAULT_REMINDERS.measure, ...saved?.measure } };
}

export function saveReminders(reminders: Reminders): Promise<void> {
  return setJson(STORAGE_KEYS.reminders, reminders);
}
