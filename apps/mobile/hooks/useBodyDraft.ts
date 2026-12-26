import { useCallback, useEffect, useRef, useState } from 'react';

import { saveBodyLog } from '@/db/body/body';
import { atDay, dayKey } from '@/lib/date';
import { dropCached, keepPhotos } from '@/lib/progressPhotos';
import { deleteMediaFiles } from '@/lib/workoutMedia';
import type { BodyLogDraft, MeasureKind, Pose } from '@/types/body';

// What is being entered in Log Measurements. Only entered values are in `values`;
// photos stay in the cache until save, and unsaved ones are deleted with the screen.
export function useBodyDraft(tracked: MeasureKind[]) {
  // null: today, whichever day that is when it is saved.
  const [picked, setDay] = useState<string | null>(null);
  const [entered, setEntered] = useState<BodyLogDraft['values']>({});
  const [photos, setPhotos] = useState<Partial<Record<Pose, string>>>({});
  const [failed, setFailed] = useState(false);
  const saving = useRef(false);
  const gone = useRef(false);
  const cached = useRef(new Set<string>());
  useEffect(() => {
    const files = cached.current;
    gone.current = false;
    return () => {
      gone.current = true;
      files.forEach(dropCached);
    };
  }, []);
  // A measurement turned off meanwhile has no row any more, so it isn't saved either.
  const values: BodyLogDraft['values'] = Object.fromEntries(Object.entries(entered).filter(([kind]) => tracked.includes(kind as MeasureKind)));

  const setValue = useCallback((kind: MeasureKind, value: number | undefined) => {
    setEntered((all) => {
      const next = { ...all, [kind]: value };
      if (value === undefined) delete next[kind];
      return next;
    });
  }, []);

  const setPhoto = useCallback((pose: Pose, uri: string | undefined) => {
    // Ready only after the screen was left.
    if (uri && gone.current) return dropCached(uri);
    if (uri) cached.current.add(uri);
    setPhotos((all) => {
      const next = { ...all, [pose]: uri };
      if (!uri) delete next[pose];
      return next;
    });
  }, []);

  // True once saved; false when it failed (nothing is written) or one is already running.
  async function save(): Promise<boolean> {
    if (saving.current) return false;
    saving.current = true;
    setFailed(false);
    let files: Partial<Record<Pose, string>> = {};
    try {
      files = await keepPhotos(photos);
      await saveBodyLog({ at: atDay(picked, new Date()), values, photos: files });
      return true;
    } catch (e) {
      console.warn('[body] save failed', e);
      deleteMediaFiles(Object.values(files));
      setFailed(true);
      saving.current = false;
      return false;
    }
  }

  const dirty = Object.keys(values).length > 0 || Object.keys(photos).length > 0;
  return { day: picked ?? dayKey(new Date()), setDay, values, setValue, photos, setPhoto, dirty, failed, save };
}
