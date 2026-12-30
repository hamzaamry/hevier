import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ProgressPhoto } from '@/types/body';

const keepFile = vi.fn();
const deleteMediaFiles = vi.fn();
const changeBody = vi.fn();
const deleted: string[] = [];
vi.mock('@/lib/workoutMedia', () => ({ keepFile, deleteMediaFiles }));
vi.mock('@/db/body/body', () => ({ changeBody }));
vi.mock('expo-file-system', () => ({
  File: class {
    exists = true;
    constructor(readonly uri: string) {}
    delete() {
      deleted.push(this.uri);
    }
  },
  Paths: { cache: { uri: 'file:///cache/' } },
}));
const image = { width: 900, height: 1200, saveAsync: async () => ({ uri: 'file:///cache/scaled.jpg' }) };
vi.mock('expo-image-manipulator', () => ({ ImageManipulator: { manipulate: () => ({ renderAsync: async () => image }) }, SaveFormat: { JPEG: 'jpeg' } }));
vi.mock('expo-image-picker', () => ({}));

const { savePhoto } = await import('./progressPhotos');

const SHOT = 'file:///cache/shot.jpg';
const at = '2026-11-29T08:00:00.000Z';
const old: ProgressPhoto = { id: 'p1', pose: 'front', takenAt: at, file: 'old.jpg' };

beforeEach(() => {
  vi.resetAllMocks();
  deleted.length = 0;
  keepFile.mockResolvedValue('new.jpg');
  changeBody.mockImplementation(async (_remove, add) => add.map((row: object) => ({ ...row, id: 'p2' })));
});

describe('savePhoto', () => {
  it('keeps the scaled copy and leaves nothing in the cache', async () => {
    expect(await savePhoto(SHOT, 'front', at)).toBe('p2');
    expect(keepFile).toHaveBeenCalledWith('file:///cache/scaled.jpg', 'jpg');
    expect(changeBody).toHaveBeenCalledWith([], [{ pose: 'front', file: 'new.jpg', at }]);
    expect(deleted.sort()).toEqual(['file:///cache/scaled.jpg', SHOT]);
    expect(deleteMediaFiles).not.toHaveBeenCalled();
  });

  it('deletes the replaced file once the new one is saved', async () => {
    changeBody.mockImplementation(async () => {
      expect(deleteMediaFiles).not.toHaveBeenCalled();
      return [{ id: 'p2' }];
    });
    await savePhoto(SHOT, 'front', at, old);
    expect(changeBody.mock.calls[0][0]).toEqual([{ id: 'p1', pose: 'front', at, file: 'old.jpg' }]);
    expect(deleteMediaFiles).toHaveBeenCalledWith(['old.jpg']);
  });

  it('keeps the old photo and the new shot when it fails, to try again', async () => {
    changeBody.mockRejectedValue(new Error('disk full'));
    await expect(savePhoto(SHOT, 'front', at, old)).rejects.toThrow('disk full');
    expect(deleteMediaFiles.mock.calls).toEqual([[['new.jpg']]]);
    expect(deleted).toEqual(['file:///cache/scaled.jpg']);
  });
});
