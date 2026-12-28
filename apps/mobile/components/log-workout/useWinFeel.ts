import { useEffect } from 'react';
import { AccessibilityInfo } from 'react-native';
import { recordFireMs } from './RecordFire';
import { WIN_MOTION as M } from '@/constants/motion';
import { playHit, playSound, stopSound, tap, thump } from '@/lib/prFeedback';
import { HEAVIEST_TIMES, strikePlan } from '@/lib/workout/winMotion';
import type { SetWin } from '@/types/progress';

// The sounds and buzzes of a better set, in time with what shows. `still`: nothing moves, so only the first beat.
export function useWinFeel(win: SetWin | null, still: boolean) {
  useEffect(() => {
    if (!win) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, beat: () => void) => timers.push(setTimeout(beat, ms));
    AccessibilityInfo.announceForAccessibility(win.records.length ? win.named : (win.gain?.label ?? ''));
    if (!win.records.length) {
      const hits = win.gain?.climb && !still ? strikePlan(win.gain.climb).hits.map((h) => h.at) : [0];
      hits.forEach((ms, i) =>
        at(ms, () => {
          playHit(win.combo + i);
          tap();
        })
      );
    } else if (win.heaviest && !still) {
      const thuds = [M.liftMs + 50, M.liftMs + 270, HEAVIEST_TIMES.landAt, HEAVIEST_TIMES.endAt];
      playSound('heaviest');
      thuds.forEach((ms) => at(ms, thump));
      at(HEAVIEST_TIMES.endAt + recordFireMs(true) - M.iconMs, tap);
    } else {
      playSound('record');
      thump();
      if (!still) at(recordFireMs(false) - M.iconMs, tap);
    }
    return () => {
      timers.forEach(clearTimeout);
      if (win.heaviest) stopSound('heaviest');
    };
  }, [win, still]);
}
