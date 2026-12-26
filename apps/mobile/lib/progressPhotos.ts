import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { POSES, PROGRESS_PHOTO } from '@/constants/body';
import { shrinkTo } from '@/lib/domain/photoSize';
import { deleteMediaFiles, keepFile } from '@/lib/workoutMedia';
import type { Pose } from '@/types/body';

// Until Save a progress photo is a scaled copy in the cache; Save copies it into media/.

// Drawn again as a new JPEG: upright, small, and without the location or any other EXIF.
export async function scaledPhoto(uri: string): Promise<string> {
  const full = await ImageManipulator.manipulate(uri).renderAsync();
  const size = shrinkTo(PROGRESS_PHOTO.maxSide, full.width, full.height);
  const image = size ? await ImageManipulator.manipulate(full).resize(size).renderAsync() : full;
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: PROGRESS_PHOTO.quality });
  dropCached(uri);
  return saved.uri;
}

// One photo from the gallery (no permission needed); null when cancelled.
export async function pickProgressPhoto(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  return result.canceled ? null : scaledPhoto(result.assets[0].uri);
}

// The drafts' file names in media/, ready for the database. All or none are kept.
export async function keepPhotos(drafts: Partial<Record<Pose, string>>): Promise<Partial<Record<Pose, string>>> {
  const kept: Partial<Record<Pose, string>> = {};
  try {
    for (const pose of POSES) {
      const uri = drafts[pose];
      if (uri) kept[pose] = await keepFile(uri, 'jpg');
    }
  } catch (e) {
    deleteMediaFiles(Object.values(kept));
    throw e;
  }
  return kept;
}

// Only ever a temporary copy: a file outside the app's cache is left alone.
export function dropCached(uri: string) {
  if (!uri.startsWith(Paths.cache.uri)) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch (e) {
    console.warn('[progress photo] could not delete', uri, e);
  }
}
