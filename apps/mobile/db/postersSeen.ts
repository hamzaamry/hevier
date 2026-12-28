import { STORAGE_KEYS } from '@/constants/storage';
import { getJson, setJson } from '@/db/appState/appState';
import type { PostersSeen } from '@/types/afterWorkout';

// When each after-workout poster was last shown, so they don't repeat.

export async function getPostersSeen(): Promise<PostersSeen> {
  return (await getJson<PostersSeen>(STORAGE_KEYS.postersSeen)) ?? {};
}

export async function savePostersSeen(seen: PostersSeen): Promise<void> {
  await setJson(STORAGE_KEYS.postersSeen, seen);
}
