import { beforeEach, describe, expect, it, vi } from 'vitest';

const keepFile = vi.fn();
const deleteMediaFiles = vi.fn();
vi.mock('@/lib/workoutMedia', () => ({ keepFile, deleteMediaFiles }));
vi.mock('expo-file-system', () => ({ File: class {}, Paths: { cache: { uri: 'file:///cache/' } } }));
vi.mock('expo-image-manipulator', () => ({}));
vi.mock('expo-image-picker', () => ({}));

const { keepPhotos } = await import('./progressPhotos');

beforeEach(() => {
  vi.resetAllMocks();
});

describe('keepPhotos', () => {
  it('returns the kept file of each pose', async () => {
    keepFile.mockImplementation(async (uri: string) => `kept-${uri}`);
    expect(await keepPhotos({ front: 'a', back: 'b' })).toEqual({ front: 'kept-a', back: 'kept-b' });
    expect(deleteMediaFiles).not.toHaveBeenCalled();
  });

  it('deletes the copies already made when one fails', async () => {
    keepFile.mockResolvedValueOnce('front.jpg').mockRejectedValueOnce(new Error('disk full'));
    await expect(keepPhotos({ front: 'a', side: 'b', back: 'c' })).rejects.toThrow('disk full');
    expect(deleteMediaFiles).toHaveBeenCalledWith(['front.jpg']);
    expect(keepFile).toHaveBeenCalledTimes(2);
  });
});
