import { useSyncExternalStore } from 'react';

import { getUnitSettings, saveAppUnit, saveExerciseUnits, startAppUnit } from '@/db/weightUnits/weightUnits';
import { exerciseUnit, regionUnit, toggledUnits, type UnitSettings, type WeightUnit } from '@/lib/format/weightUnit';
import type { ExerciseType } from '@/types/exercise';

let settings: UnitSettings = { app: 'kg', lb: [], kg: [] };
let ready: Promise<boolean> | null = null;
const listeners = new Set<() => void>();

function changed() {
  for (const l of listeners) l();
}

function load(): Promise<boolean> {
  ready = getUnitSettings().then(
    (s) => {
      settings = s;
      changed();
      return true;
    },
    (e) => {
      console.warn('[weightUnits] load failed', e);
      ready = null;
      return false;
    },
  );
  return ready;
}

function subscribe(l: () => void) {
  listeners.add(l);
  if (!ready) void load();
  return () => {
    listeners.delete(l);
  };
}

// Changes wait for the load, else they would save over the saved lists.
function afterLoad(change: () => Promise<void>) {
  void (ready ?? load()).then((ok) => {
    if (!ok) return;
    change().catch((e) => {
      console.warn('[weightUnits] save failed', e);
      void load();
    });
  });
}

export function useWeightUnit(exerciseId: string): WeightUnit {
  return useSyncExternalStore(subscribe, () => exerciseUnit(exerciseId, settings));
}

export function useUnitSettings(): UnitSettings {
  return useSyncExternalStore(subscribe, () => settings);
}

export function weightUnitOf(exerciseId: string): WeightUnit {
  if (!ready) void load();
  return exerciseUnit(exerciseId, settings);
}

// The unit of totals (volume, body weight) and of every exercise not switched.
export function useAppUnit(): WeightUnit {
  return useSyncExternalStore(subscribe, () => settings.app);
}

export function appUnitNow(): WeightUnit {
  if (!ready) void load();
  return settings.app;
}

export function toggleWeightUnit(exerciseId: string) {
  afterLoad(() => {
    settings = { ...settings, ...toggledUnits(exerciseId, settings) };
    changed();
    return saveExerciseUnits({ lb: settings.lb, kg: settings.kg });
  });
}

export function setAppUnit(unit: WeightUnit) {
  afterLoad(() => {
    settings = { ...settings, app: unit };
    changed();
    return saveAppUnit(unit);
  });
}

// Onboarding on a new install: the phone's region picks the unit, once.
export function startUnitFromRegion() {
  const locale = Intl.DateTimeFormat().resolvedOptions().locale;
  afterLoad(async () => {
    const unit = await startAppUnit(regionUnit(locale));
    if (unit !== settings.app) {
      settings = { ...settings, app: unit };
      changed();
    }
  });
}

export function unitSwitchFor(exercise: { exerciseId: string; type: ExerciseType } | undefined): { exerciseId: string; unit: WeightUnit } | null {
  return exercise?.type === 'weight_reps' ? { exerciseId: exercise.exerciseId, unit: weightUnitOf(exercise.exerciseId) } : null;
}
