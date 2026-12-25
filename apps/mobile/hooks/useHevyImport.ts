import { File } from 'expo-file-system';
import { useCallback, useRef, useState } from 'react';

import { HEVY_MIME_TYPES } from '@/constants/hevyCsv';
import { importHevy, loadExistingExercises, type ImportSummary } from '@/db/hevyImport/hevyImport';
import { libraryReady } from '@/db/library/seedLibrary';
import { matchExercises, type ExerciseMatch } from '@/lib/import/matchExercises';
import { phoneTimeZone } from '@/lib/import/parseHevyDate';
import { buildPreview, type ImportPreview } from '@/lib/import/preview';
import { HevyFileError, readHevyCsv, type HevyFile } from '@/lib/import/readHevyCsv';
import { refreshHomeWidgets } from '@/lib/refreshHomeWidgets';

export type ImportStep = 'start' | 'reading' | 'preview' | 'importing' | 'done' | 'error';

export const NOT_A_HEVY_FILE = "This doesn't look like a Hevy export. In Hevy, use Export workouts.";
export const IMPORT_FAILED = 'The import failed. Nothing was changed.';

// Lets the screen paint (a spinner, a progress bar) before work that holds the JS thread.
const nextPaint = () => new Promise((resolve) => setTimeout(resolve, 50));

// The steps of Settings → Import from Hevy: pick the file, preview it, import it.
// Nothing is written until startImport.
export function useHevyImport() {
  const [step, setStep] = useState<ImportStep>('start');
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const loaded = useRef<{ file: HevyFile; match: ExerciseMatch } | null>(null);
  const failedWhile = useRef<'reading' | 'importing'>('reading'); // what Try again repeats
  const busy = useRef(false); // a second tap on Choose or Import, before the screen changes, starts nothing

  const fail = useCallback((error: unknown, during: 'reading' | 'importing') => {
    console.warn('[hevy import]', error);
    failedWhile.current = during;
    setMessage(error instanceof HevyFileError ? NOT_A_HEVY_FILE : IMPORT_FAILED);
    setStep('error');
  }, []);

  const chooseFile = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const picked = await File.pickFileAsync({ mimeTypes: HEVY_MIME_TYPES });
      if (picked.canceled) return;
      setStep('reading');
      await nextPaint();
      const file = readHevyCsv(await picked.result.text(), { timeZone: phoneTimeZone() });
      await libraryReady().catch(() => undefined); // the file's exercises are matched against the whole library (if seeding failed, the import creates what it needs)
      const match = matchExercises(file.exerciseTypes, await loadExistingExercises());
      loaded.current = { file, match };
      setPreview(buildPreview(file, match));
      setStep('preview');
    } catch (error) {
      fail(error, 'reading');
    } finally {
      busy.current = false;
    }
  }, [fail]);

  const startImport = useCallback(async () => {
    const ready = loaded.current;
    if (!ready || busy.current) return;
    busy.current = true;
    setProgress({ done: 0, total: ready.file.workouts.length });
    setStep('importing');
    try {
      await nextPaint();
      const result = await importHevy(ready.file, ready.match, (done, total) => setProgress({ done, total }));
      refreshHomeWidgets().catch((e) => console.warn('[hevy import] widgets refresh failed', e));
      setSummary(result);
      setStep('done');
    } catch (error) {
      fail(error, 'importing');
    } finally {
      busy.current = false;
    }
  }, [fail]);

  // The button on an error: a failed import runs again on the same file; anything else
  // asks for another file.
  const retry = useCallback(
    () => (failedWhile.current === 'importing' && loaded.current ? startImport() : chooseFile()),
    [chooseFile, startImport]
  );

  return { step, preview, progress, summary, message, chooseFile, startImport, retry };
}
