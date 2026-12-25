import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchLatest, isNewer, parseLatest } from './release';

const asset = (name: string, url: string) => ({ name, browser_download_url: url });
const release = (over: Record<string, unknown> = {}) => ({
  tag_name: 'v1.2.0',
  draft: false,
  prerelease: false,
  assets: [asset('hevier-1.2.0.aab', 'a'), asset('hevier-1.2.0.apk', 'b'), asset('SHA256SUMS', 'c')],
  ...over,
});

describe('isNewer', () => {
  it('is true only for a higher version', () => {
    expect(isNewer('1.2.0', '1.1.0')).toBe(true);
    expect(isNewer('1.1.1', '1.1.0')).toBe(true);
    expect(isNewer('1.1.0', '1.1.0')).toBe(false);
    expect(isNewer('1.1.0', '1.2.0')).toBe(false);
  });

  it('compares numbers, not text', () => {
    expect(isNewer('1.10.0', '1.9.0')).toBe(true);
  });

  it('is false for a version it cannot read', () => {
    expect(isNewer('abc', '1.0.0')).toBe(false);
    expect(isNewer('1.0.0', 'abc')).toBe(false);
  });
});

describe('parseLatest', () => {
  it('takes the version from the tag and the .apk from the assets', () => {
    expect(parseLatest(release())).toEqual({ version: '1.2.0', apkUrl: 'b' });
  });

  it.each([
    ['a draft', { draft: true }],
    ['a prerelease', { prerelease: true }],
    ['no .apk asset', { assets: [asset('SHA256SUMS', 'c')] }],
    ['a release candidate tag', { tag_name: 'v1.2.0-rc.1' }],
    ['a tag that is not a version', { tag_name: 'latest' }],
  ])('gives null for %s', (_name, over) => {
    expect(parseLatest(release(over))).toBeNull();
  });

  it('gives null for something that is not a release', () => {
    expect(parseLatest(null)).toBeNull();
    expect(parseLatest('x')).toBeNull();
  });
});

describe('fetchLatest', () => {
  afterEach(() => vi.useRealTimers());

  it('reads the latest release', async () => {
    const fake = vi.fn(async () => ({ ok: true, status: 200, json: async () => release() }));
    expect(await fetchLatest(fake as never)).toEqual({ version: '1.2.0', apkUrl: 'b' });
  });

  it('rejects when GitHub answers an error (rate limit)', async () => {
    const fake = vi.fn(async () => ({ ok: false, status: 403, json: async () => ({}) }));
    await expect(fetchLatest(fake as never)).rejects.toThrow();
  });

  it('rejects when there is no network', async () => {
    const fake = vi.fn(async () => {
      throw new TypeError('Network request failed');
    });
    await expect(fetchLatest(fake as never)).rejects.toThrow();
  });

  it('rejects when GitHub never answers', async () => {
    vi.useFakeTimers();
    const hang = vi.fn((_url: string, init: { signal: AbortSignal }) => {
      return new Promise((_resolve, reject) => {
        init.signal.addEventListener('abort', () => reject(new Error('aborted')));
      });
    });
    const result = expect(fetchLatest(hang as never)).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(10_000);
    await result;
  });
});
