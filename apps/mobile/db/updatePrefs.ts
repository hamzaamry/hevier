import { STORAGE_KEYS } from '@/constants/storage';
import { getString, setString } from '@/db/appState/appState';

// The two saved values of the update check, in app_state: whether the daily check
// is on (on until turned off) and when the last one succeeded.

export async function getAutoCheck(): Promise<boolean> {
  return (await getString(STORAGE_KEYS.updateAuto)) !== '0';
}

export async function setAutoCheck(on: boolean): Promise<void> {
  await setString(STORAGE_KEYS.updateAuto, on ? '1' : '0');
}

export async function getLastCheck(): Promise<number | null> {
  const value = Number(await getString(STORAGE_KEYS.updateLastCheck));
  return Number.isFinite(value) && value > 0 ? value : null;
}

export async function setLastCheck(ms: number): Promise<void> {
  await setString(STORAGE_KEYS.updateLastCheck, String(ms));
}
