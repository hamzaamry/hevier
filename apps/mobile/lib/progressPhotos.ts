import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { PROGRESS_PHOTO } from '@/constants/body';
import { changeBody } from '@/db/body/body';
import { shrinkTo } from '@/lib/domain/photoSize';
import { deleteMediaFiles, keepFile } from '@/lib/workoutMedia';
import type { Pose, ProgressPhoto } from '@/types/body';

// Drawn again as a new JPEG: upright, small, and without the location or any other EXIF.
async function scaledPhoto(uri: string): Promise<string> {
  const full = await ImageManipulator.manipulate(uri).renderAsync();
  const size = shrinkTo(PROGRESS_PHOTO.maxSide, full.width, full.height);
  const image = size ? await ImageManipulator.manipulate(full).resize(size).renderAsync() : full;
  return (await image.saveAsync({ format: SaveFormat.JPEG, compress: PROGRESS_PHOTO.quality })).uri;
}

// One photo from the gallery (no permission needed); null when cancelled.
export async function pickProgressPhoto(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  return result.canceled ? null : result.assets[0].uri;
}

// Saves a temporary photo, in the place of `old` if given; gives back its id. When it fails, the old photo and
// the temporary one are both still there to try again.
export async function savePhoto(uri: string, pose: Pose, at: string, old?: ProgressPhoto): Promise<string> {
  const scaled = await scaledPhoto(uri);
  let id: string;
  try {
    const file = await keepFile(scaled, 'jpg');
    try {
      [{ id }] = await changeBody(old ? [{ id: old.id, pose: old.pose, at: old.takenAt, file: old.file }] : [], [{ pose, file, at }]);
    } catch (e) {
      deleteMediaFiles([file]);
      throw e;
    }
  } finally {
    dropCached(scaled);
  }
  if (old) deleteMediaFiles([old.file]);
  dropCached(uri);
  return id;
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
