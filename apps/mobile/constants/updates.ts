// In-app updates (lib/updates, stores/updateStore.ts): the only network call
// the app makes, and the size of the download's progress line.

// The latest published release (GitHub skips drafts and prereleases).
export const RELEASES_API = 'https://api.github.com/repos/hamzaamry/hevier/releases/latest';

export const CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000; // at most one automatic check a day
export const FETCH_TIMEOUT_MS = 10_000; // GitHub that doesn't answer is as good as down

export const APK_MIME = 'application/vnd.android.package-archive';
export const APK_FILE = 'hevier-update.apk'; // in the cache folder, replaced on every download
