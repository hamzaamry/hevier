import * as Application from 'expo-application';
import { useSyncExternalStore } from 'react';

import { setLastCheck } from '@/db/updatePrefs';
import { downloadApk, openInstaller } from '@/lib/updates/apk';
import { fetchLatest, isNewer } from '@/lib/updates/release';

// Where the app is in updating itself: nothing new (idle), a newer version offered
// (available), the APK coming down behind the thin progress line (downloading), or
// downloaded and waiting for the user to install it (ready). `promptOpen` is whether
// the dialog for the current phase is showing.
export type UpdateState = {
  phase: 'idle' | 'available' | 'downloading' | 'ready';
  version: string | null;
  apkUrl: string | null;
  contentUri: string | null;
  progress: number; // 0..1 while downloading
  promptOpen: boolean;
  forced: boolean; // the user asked for the prompt (Settings), so a running workout does not hold it
};

const IDLE: UpdateState = { phase: 'idle', version: null, apkUrl: null, contentUri: null, progress: 0, promptOpen: false, forced: false };

let state: UpdateState = IDLE;
const listeners = new Set<() => void>();

function set(patch: Partial<UpdateState>) {
  state = { ...state, ...patch };
  for (const l of listeners) l();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function getUpdateState(): UpdateState {
  return state;
}

export function useUpdate(): UpdateState {
  return useSyncExternalStore(subscribe, getUpdateState);
}

// A download is running or finished (read fresh, as the phase can change while a check waits).
function downloadBusy(): boolean {
  return state.phase === 'downloading' || state.phase === 'ready';
}

// Asks GitHub whether a newer version is out; a newer one opens the "Update available"
// prompt. Never throws: 'failed' means GitHub could not be reached (the daily timestamp
// is then not saved, so the next launch tries again). While a download runs or waits,
// there is nothing to ask.
export async function checkForUpdate(): Promise<'new' | 'current' | 'failed'> {
  if (downloadBusy()) return 'current';
  let latest;
  try {
    latest = await fetchLatest();
  } catch (e) {
    console.warn('[updates] check failed', e);
    return 'failed';
  }
  // A faster check may have started the download while this one waited for GitHub.
  if (downloadBusy()) return 'current';
  await setLastCheck(Date.now()).catch((e) => console.warn('[updates] saving the check time failed', e));
  if (latest && isNewer(latest.version, Application.nativeApplicationVersion ?? '')) {
    set({ ...IDLE, phase: 'available', version: latest.version, apkUrl: latest.apkUrl, promptOpen: true });
    return 'new';
  }
  return 'current';
}

// The Update button: downloads the offered APK. A second tap while it runs does nothing.
export async function startDownload(): Promise<void> {
  const url = state.apkUrl;
  if (state.phase !== 'available' || !url) return;
  set({ phase: 'downloading', progress: 0, promptOpen: false });
  try {
    const contentUri = await downloadApk(url, (progress) => set({ progress }));
    set({ phase: 'ready', contentUri, progress: 1, promptOpen: true, forced: false });
  } catch (e) {
    console.warn('[updates] download failed', e);
    // Nothing told the user it failed: the next launch offers the update again.
    await setLastCheck(0).catch((err) => console.warn('[updates] forgetting the check time failed', err));
    set({ ...IDLE });
  }
}

// The Install button: hands the downloaded file to Android's installer. The prompt
// stays open underneath: the first time, Android sends the user to allow installs from
// Hevier, and they come back to it; a cancelled install does too. If the installer
// cannot open, the update stays ready.
export async function installUpdate(): Promise<void> {
  const uri = state.contentUri;
  if (state.phase !== 'ready' || !uri) return;
  try {
    await openInstaller(uri);
  } catch (e) {
    console.warn('[updates] the installer did not open', e);
  }
}

// Not now / Later. An unwanted offer is forgotten; a finished download is kept.
export function closePrompt(): void {
  if (state.phase === 'available') set({ ...IDLE });
  else set({ promptOpen: false, forced: false });
}

// The Settings row asks for the install prompt again.
export function reopenPrompt(): void {
  if (state.phase === 'ready') set({ promptOpen: true, forced: true });
}

// The "Ready to install" prompt waits while a workout is running (installing closes the
// app), unless the user asked for it in Settings.
export function readyPromptVisible(s: UpdateState, workoutActive: boolean): boolean {
  return s.phase === 'ready' && s.promptOpen && (!workoutActive || s.forced);
}
