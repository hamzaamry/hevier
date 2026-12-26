import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { getBodyLog } from '@/db/body/body';
import type { BodyLog } from '@/types/body';

// Everything logged on the Body screens, read again each time the screen shows (null while loading).
export function useBodyLog(): { log: BodyLog | null; reload: () => Promise<void> } {
  const [log, setLog] = useState<BodyLog | null>(null);
  const reload = useCallback(async () => {
    try {
      setLog(await getBodyLog());
    } catch (e) {
      // Keeps what is already shown.
      console.warn('[body] load failed', e);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload])
  );
  return { log, reload };
}
