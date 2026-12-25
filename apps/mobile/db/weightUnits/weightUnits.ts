import { STORAGE_KEYS } from '@/constants/storage';
import { getString, remove, setJson, setString } from '@/db/appState/appState';
import type { UnitSettings, WeightUnit } from '@/lib/format/weightUnit';

// db errors throw so the store never saves over the lists.
async function idList(key: string): Promise<string[]> {
  const raw = await getString(key);
  if (raw === null) return [];
  try {
    const saved: unknown = JSON.parse(raw);
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

async function saveIdList(key: string, ids: string[]): Promise<void> {
  if (ids.length === 0) await remove(key);
  else await setJson(key, ids);
}

export function getLbExercises(): Promise<string[]> {
  return idList(STORAGE_KEYS.lbExercises);
}

export function saveLbExercises(ids: string[]): Promise<void> {
  return saveIdList(STORAGE_KEYS.lbExercises, ids);
}

async function savedAppUnit(): Promise<WeightUnit | null> {
  const raw = await getString(STORAGE_KEYS.appWeightUnit);
  return raw === 'kg' || raw === 'lb' ? raw : null;
}

// kg until a unit is saved: installs from before the setting keep kg.
export async function getUnitSettings(): Promise<UnitSettings> {
  const [app, lb, kg] = await Promise.all([savedAppUnit(), getLbExercises(), idList(STORAGE_KEYS.kgExercises)]);
  return { app: app ?? 'kg', lb, kg };
}

export async function saveExerciseUnits(units: Pick<UnitSettings, 'lb' | 'kg'>): Promise<void> {
  await saveLbExercises(units.lb);
  await saveIdList(STORAGE_KEYS.kgExercises, units.kg);
}

export function saveAppUnit(unit: WeightUnit): Promise<void> {
  return setString(STORAGE_KEYS.appWeightUnit, unit);
}

// A new install's unit (from the phone's region), saved once; returns the unit in use.
export async function startAppUnit(unit: WeightUnit): Promise<WeightUnit> {
  const saved = await savedAppUnit();
  if (saved) return saved;
  await saveAppUnit(unit);
  return unit;
}
