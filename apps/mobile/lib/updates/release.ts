import { FETCH_TIMEOUT_MS, RELEASES_API } from '@/constants/updates';

// The newest published release: its version and where its APK is.
export type Latest = { version: string; apkUrl: string };

const VERSION = /^(\d+)\.(\d+)\.(\d+)$/;
const TAG = /^v(\d+\.\d+\.\d+)$/;

// Is `latest` a higher x.y.z than `current`? Numbers, not text (1.10.0 > 1.9.0);
// anything that isn't x.y.z is never newer.
export function isNewer(latest: string, current: string): boolean {
  const a = VERSION.exec(latest);
  const b = VERSION.exec(current);
  if (!a || !b) return false;
  for (let i = 1; i <= 3; i++) {
    const diff = Number(a[i]) - Number(b[i]);
    if (diff !== 0) return diff > 0;
  }
  return false;
}

// A GitHub release as the app can use it, or null: a draft, a prerelease, a tag
// that isn't vX.Y.Z, or no .apk among the files (the .aab and SHA256SUMS are skipped).
export function parseLatest(json: unknown): Latest | null {
  if (typeof json !== 'object' || json === null) return null;
  const r = json as { tag_name?: unknown; draft?: unknown; prerelease?: unknown; assets?: unknown };
  if (r.draft === true || r.prerelease === true) return null;
  const tag = typeof r.tag_name === 'string' ? TAG.exec(r.tag_name) : null;
  if (!tag || !Array.isArray(r.assets)) return null;
  const apk = r.assets.find(
    (a): a is { name: string; browser_download_url: string } =>
      typeof a?.name === 'string' && a.name.endsWith('.apk') && typeof a.browser_download_url === 'string'
  );
  return apk ? { version: tag[1], apkUrl: apk.browser_download_url } : null;
}

// Asks GitHub for the latest release. Throws when it can't: no network, an error
// answer (rate limit), or no answer within FETCH_TIMEOUT_MS. Null means no usable release.
export async function fetchLatest(fetchFn: typeof fetch = fetch): Promise<Latest | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetchFn(RELEASES_API, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
    return parseLatest(await res.json());
  } finally {
    clearTimeout(timer);
  }
}
