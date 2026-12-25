import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  fetchLatest: vi.fn(),
  downloadApk: vi.fn(),
  openInstaller: vi.fn(),
  setLastCheck: vi.fn(async () => {}),
}));

vi.mock('expo-application', () => ({ nativeApplicationVersion: '1.1.0' }));
vi.mock('@/lib/updates/release', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/updates/release')>()),
  fetchLatest: mocks.fetchLatest,
}));
vi.mock('@/lib/updates/apk', () => ({ downloadApk: mocks.downloadApk, openInstaller: mocks.openInstaller }));
vi.mock('@/db/updatePrefs', () => ({ setLastCheck: mocks.setLastCheck }));

type Store = typeof import('./updateStore');
let store: Store;

beforeEach(async () => {
  vi.resetModules();
  for (const m of Object.values(mocks)) m.mockReset();
  mocks.setLastCheck.mockResolvedValue(undefined);
  store = await import('./updateStore');
});

const NEW = { version: '1.2.0', apkUrl: 'https://x/hevier-1.2.0.apk' };

// A check that found 1.2.0, so the store is in `available`.
async function available() {
  mocks.fetchLatest.mockResolvedValue(NEW);
  await store.checkForUpdate();
}

describe('checkForUpdate', () => {
  it('offers a newer version and remembers the check', async () => {
    mocks.fetchLatest.mockResolvedValue(NEW);
    expect(await store.checkForUpdate()).toBe('new');
    expect(store.getUpdateState()).toMatchObject({
      phase: 'available',
      version: '1.2.0',
      apkUrl: NEW.apkUrl,
      promptOpen: true,
    });
    expect(mocks.setLastCheck).toHaveBeenCalledTimes(1);
  });

  it('says current when the installed version is the latest', async () => {
    mocks.fetchLatest.mockResolvedValue({ ...NEW, version: '1.1.0' });
    expect(await store.checkForUpdate()).toBe('current');
    expect(store.getUpdateState().phase).toBe('idle');
    expect(mocks.setLastCheck).toHaveBeenCalledTimes(1);
  });

  it('says current when GitHub has no usable release', async () => {
    mocks.fetchLatest.mockResolvedValue(null);
    expect(await store.checkForUpdate()).toBe('current');
  });

  it('says failed, without throwing or remembering, when GitHub cannot be reached', async () => {
    mocks.fetchLatest.mockRejectedValue(new Error('offline'));
    expect(await store.checkForUpdate()).toBe('failed');
    expect(store.getUpdateState().phase).toBe('idle');
    expect(mocks.setLastCheck).not.toHaveBeenCalled();
  });

  it('does not overwrite a download that began while a slower check was still waiting', async () => {
    let answerSlowCheck: (latest: typeof NEW) => void = () => {};
    mocks.fetchLatest.mockImplementationOnce(() => new Promise((resolve) => (answerSlowCheck = resolve)));
    const slowCheck = store.checkForUpdate();
    mocks.fetchLatest.mockResolvedValueOnce(NEW);
    await store.checkForUpdate();
    mocks.downloadApk.mockReturnValue(new Promise(() => {}));
    void store.startDownload();
    answerSlowCheck(NEW);
    expect(await slowCheck).toBe('current');
    expect(store.getUpdateState().phase).toBe('downloading');
  });

  it('leaves a running download alone', async () => {
    await available();
    mocks.downloadApk.mockReturnValue(new Promise(() => {}));
    void store.startDownload();
    mocks.fetchLatest.mockClear();
    expect(await store.checkForUpdate()).toBe('current');
    expect(mocks.fetchLatest).not.toHaveBeenCalled();
    expect(store.getUpdateState().phase).toBe('downloading');
  });
});

describe('startDownload', () => {
  it('shows progress, then waits to be installed', async () => {
    await available();
    let seen = -1;
    mocks.downloadApk.mockImplementation(async (_url: string, onProgress: (f: number) => void) => {
      onProgress(0.5);
      seen = store.getUpdateState().progress;
      return 'content://apk';
    });
    await store.startDownload();
    expect(mocks.downloadApk).toHaveBeenCalledWith(NEW.apkUrl, expect.any(Function));
    expect(seen).toBe(0.5);
    expect(store.getUpdateState()).toMatchObject({ phase: 'ready', contentUri: 'content://apk', promptOpen: true });
  });

  it('downloads once however many times Update is tapped', async () => {
    await available();
    mocks.downloadApk.mockResolvedValue('content://apk');
    await Promise.all([store.startDownload(), store.startDownload()]);
    expect(mocks.downloadApk).toHaveBeenCalledTimes(1);
  });

  it('does nothing when no update was offered', async () => {
    await store.startDownload();
    expect(mocks.downloadApk).not.toHaveBeenCalled();
  });

  it("forgets the day's check when the download fails, so the next launch offers the update again", async () => {
    await available();
    mocks.setLastCheck.mockClear();
    mocks.downloadApk.mockRejectedValue(new Error('connection lost'));
    await store.startDownload();
    expect(mocks.setLastCheck).toHaveBeenCalledWith(0);
  });

  it('goes back to idle when the download fails', async () => {
    await available();
    mocks.downloadApk.mockRejectedValue(new Error('connection lost'));
    await store.startDownload();
    expect(store.getUpdateState()).toMatchObject({ phase: 'idle', progress: 0 });
  });
});

describe('installUpdate', () => {
  async function ready() {
    await available();
    mocks.downloadApk.mockResolvedValue('content://apk');
    await store.startDownload();
  }

  it('opens the installer with the downloaded file', async () => {
    await ready();
    await store.installUpdate();
    expect(mocks.openInstaller).toHaveBeenCalledWith('content://apk');
  });

  it('keeps the prompt open, so the user lands back on it after allowing installs or cancelling', async () => {
    await ready();
    await store.installUpdate();
    expect(store.getUpdateState()).toMatchObject({ phase: 'ready', promptOpen: true });
  });

  it('does nothing before a download finished', async () => {
    await store.installUpdate();
    expect(mocks.openInstaller).not.toHaveBeenCalled();
  });

  it('stays ready when the installer cannot open', async () => {
    await ready();
    mocks.openInstaller.mockRejectedValue(new Error('no activity'));
    await store.installUpdate();
    expect(store.getUpdateState().phase).toBe('ready');
  });
});

describe('prompts', () => {
  it('Not now forgets the offer', async () => {
    await available();
    store.closePrompt();
    expect(store.getUpdateState()).toMatchObject({ phase: 'idle', promptOpen: false });
  });

  it('Later keeps the download and can be reopened', async () => {
    await available();
    mocks.downloadApk.mockResolvedValue('content://apk');
    await store.startDownload();
    store.closePrompt();
    expect(store.getUpdateState()).toMatchObject({ phase: 'ready', promptOpen: false });
    store.reopenPrompt();
    expect(store.getUpdateState().promptOpen).toBe(true);
  });

  it('shows the install prompt during a workout when the user asks for it in Settings', async () => {
    await available();
    mocks.downloadApk.mockResolvedValue('content://apk');
    await store.startDownload();
    store.closePrompt();
    store.reopenPrompt();
    expect(store.readyPromptVisible(store.getUpdateState(), true)).toBe(true);
    store.closePrompt();
    store.reopenPrompt();
    store.closePrompt();
    expect(store.readyPromptVisible(store.getUpdateState(), false)).toBe(false);
  });

  it('holds the install prompt while a workout is running', () => {
    const base = { version: '1.2.0', apkUrl: 'u', contentUri: 'c', progress: 1, forced: false } as const;
    const ready = { ...base, phase: 'ready', promptOpen: true } as const;
    expect(store.readyPromptVisible(ready, false)).toBe(true);
    expect(store.readyPromptVisible(ready, true)).toBe(false);
    expect(store.readyPromptVisible({ ...ready, promptOpen: false }, false)).toBe(false);
    expect(store.readyPromptVisible({ ...ready, phase: 'available' }, false)).toBe(false);
  });
});
