import { STORAGE_KEYS } from '@/constants/storage';
import { getString, remove, setJson } from '@/db/appState/appState';

export async function getLbExercises(): Promise<string[]> {
  const raw = await getString(STORAGE_KEYS.lbExercises); // db errors throw so the store never saves over the list
  if (raw === null) return [];
  try {
    const saved: unknown = JSON.parse(raw);
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export async function saveLbExercises(ids: string[]): Promise<void> {
  if (ids.length === 0) await remove(STORAGE_KEYS.lbExercises);
  else await setJson(STORAGE_KEYS.lbExercises, ids);
}
