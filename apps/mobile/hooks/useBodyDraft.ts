import { useCallback, useEffect, useRef, useState } from 'react';

import { deleteBodyLog, replaceBodyLog, saveBodyLog } from '@/db/body/body';
import { atDay, dayKey } from '@/lib/date';
import { dropCached, keepPhotos } from '@/lib/progressPhotos';
import { deleteMediaFiles, mediaUri } from '@/lib/workoutMedia';
import type { BodyLogDraft, LoggedTogether, MeasureKind, Pose } from '@/types/body';

type Photos = Partial<Record<Pose, string>>;

// What is being entered in Log Measurements, or changed in a saved log (`editing`).
// Only ticked values are in `values`; new photos stay in the cache until save.
export function useBodyDraft(shown: MeasureKind[], editing?: LoggedTogether) {
  // null: the log's own day; for a new one today, whichever day that is when it is saved.
  const [picked, setPicked] = useState<string | null>(null);
  const [before] = useState(() => startOf(editing));
  const [entered, setEntered] = useState(before.values);
  const [photos, setPhotos] = useState(before.photos);
  const [failed, setFailed] = useState<'save' | 'delete' | null>(null);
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
  const values: BodyLogDraft['values'] = Object.fromEntries(Object.entries(entered).filter(([kind]) => shown.includes(kind as MeasureKind)));
  const startDay = dayKey(editing ? new Date(editing.at) : new Date());

  const setDay = (day: string) => setPicked(day === startDay ? null : day);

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

  // When it is logged. An evening log moved to today must not land later than now.
  function time(): Date {
    const now = new Date();
    if (!editing) return atDay(picked, now);
    const moved = atDay(picked, new Date(editing.at));
    return picked && moved > now ? now : moved;
  }

  // True once done; false when it failed (nothing is written) or one is already running.
  async function run(what: 'save' | 'delete', task: () => Promise<void>): Promise<boolean> {
    if (saving.current) return false;
    saving.current = true;
    setFailed(null);
    try {
      await task();
      return true;
    } catch (e) {
      console.warn(`[body] ${what} failed`, e);
      setFailed(what);
      saving.current = false;
      return false;
    }
  }

  const save = () =>
    run('save', async () => {
      const isNew = ([pose, uri]: [string, string]) => uri !== before.photos[pose as Pose];
      const added = await keepPhotos(Object.fromEntries(Object.entries(photos).filter(isNew)));
      const files: Photos = { ...added };
      const unused: string[] = [];
      for (const photo of Object.values(editing?.photos ?? {})) {
        if (photos[photo.pose] === before.photos[photo.pose]) files[photo.pose] = photo.file;
        else unused.push(photo.file);
      }
      try {
        const draft = { at: time(), values, photos: files };
        await (editing ? replaceBodyLog(editing, draft) : saveBodyLog(draft));
      } catch (e) {
        deleteMediaFiles(Object.values(added));
        throw e;
      }
      deleteMediaFiles(unused);
    });

  const remove = () =>
    run('delete', async () => {
      if (!editing) return;
      await deleteBodyLog(editing);
      deleteMediaFiles(Object.values(editing.photos).map((p) => p.file));
    });

  const empty = Object.keys(values).length === 0 && Object.keys(photos).length === 0;
  const changed = !same(values, before.values) || !same(photos, before.photos);
  return {
    day: picked ?? startDay,
    time: time(),
    setDay,
    values,
    setValue,
    photos,
    setPhoto,
    // Something would be lost by leaving; `empty` can't be saved.
    dirty: changed || (editing !== undefined && picked !== null),
    empty,
    failed,
    save,
    remove,
  };
}

function startOf(editing?: LoggedTogether): { values: BodyLogDraft['values']; photos: Photos } {
  return {
    values: Object.fromEntries(Object.entries(editing?.entries ?? {}).map(([kind, e]) => [kind, e.value])),
    photos: Object.fromEntries(Object.entries(editing?.photos ?? {}).map(([pose, p]) => [pose, mediaUri(p.file)])),
  };
}

function same<T>(a: Partial<Record<string, T>>, b: Partial<Record<string, T>>): boolean {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key]);
}
