import { useCallback, useMemo, useRef, useState } from 'react';

import { MEASURE_STARTS } from '@/constants/body';
import { BODY_MOTION, DOUBLE_TAP_MS } from '@/constants/motion';
import { changeBody } from '@/db/body/body';
import { useToday } from '@/hooks/useToday';
import { bodyAxis, nearest, placeOf } from '@/lib/body/axis';
import { entryRow, heldBy, indexDays, pinnedAfter, readingsOf, rowsFor, shownOf, stopsOf, timeOn } from '@/lib/body/day';
import { savePhoto } from '@/lib/progressPhotos';
import type { BodyLog, BodyPageTab, BodyRow, MeasureKind, NewBodyRow, Pose, TapeKind } from '@/types/body';

type Drafts = Partial<Record<MeasureKind, number>>;

interface PageState {
  tab: BodyPageTab;
  day: string | null; // null: today, whichever day that is
  jump: number; // goes up when the day was opened from elsewhere than the timeline
  picked: string | null; // an empty day chosen on the date sheet, or just emptied
  pinned?: string; // an older value of its day, chosen in History
  drafts: Drafts; // kg / cm, not saved yet
  editing: boolean;
  to?: string; // the day the values shown move to
  done: { tab: BodyPageTab; word: 'Saved' | 'Deleted'; added: BodyRow[]; removed: BodyRow[]; from: string | null } | null; // can be undone
  failed: 'save' | 'delete' | null;
}

const SETTLED = { drafts: {}, editing: false, to: undefined, failed: null } as const;

export const tabOf = (kind: MeasureKind): BodyPageTab => (kind === 'weight' ? 'scale' : 'tape');

// The Body page: which tab and day are open, what is being changed there, and saving it.
// `play`: starts some days back, for the timeline to run up to today.
export function useBodyPage(log: BodyLog, reload: () => Promise<void>, play: boolean) {
  const today = useToday();
  const [state, setState] = useState<PageState>(() => {
    const day = play ? stopsOf(indexDays(log), 'scale', today, null).slice(-BODY_MOTION.playStops)[0] : today;
    return { tab: 'scale', day: day === today ? null : day, jump: 0, picked: null, done: null, ...SETTLED };
  });
  const { tab, pinned, drafts, editing, to, done, failed } = state;
  const day = state.day ?? today;
  const index = useMemo(() => indexDays(log), [log]);
  const axis = useMemo(() => bodyAxis([...index.keys()], today), [index, today]);
  const emptied = heldBy(index.get(day), tab) === 0 ? day : null; // its photo was moved or deleted
  const stops = useMemo(() => stopsOf(index, tab, today, state.picked, emptied), [index, tab, today, state.picked, emptied]);
  const shown = useMemo(() => shownOf(index, day, pinned), [index, day, pinned]);

  const tapes = useMemo(
    () => (Object.keys(log.entries) as MeasureKind[]).filter((k): k is TapeKind => k !== 'weight' && (log.tracked.includes(k) || shown.entries[k] !== undefined)),
    [log, shown]
  );
  const [touched, setTouched] = useState<TapeKind | null>(null);
  const tape = touched && tapes.includes(touched) ? touched : tapes[0];

  const change = useCallback((next: Partial<PageState>) => setState((s) => ({ ...s, ...next })), []);

  // Another day, from the timeline: a weight not saved is left behind, and so is the undo.
  const openDay = useCallback(
    (next: string) =>
      setState((s) => ((s.day ?? today) === next ? s : { ...s, ...SETTLED, day: next === today ? null : next, pinned: undefined, done: null })),
    [today]
  );

  // From a button, the date sheet or History, where the timeline has to slide there. `picked`: it may be empty.
  const jumpTo = (next: string, picked?: boolean, more: Partial<PageState> = {}) => {
    openDay(next);
    setState((s) => ({ ...s, jump: s.jump + 1, ...(picked ? { picked: next } : {}), ...more }));
  };

  // The value of a kind that day, or the last one before it.
  const valueOf = useCallback(
    (kind: MeasureKind): number | null => {
      const own = shown.entries[kind]?.value;
      if (own !== undefined) return own;
      return readingsOf(index, kind).filter((r) => r.day < day).pop()?.value ?? null;
    },
    [index, shown, day]
  );
  const base = (kind: MeasureKind) => valueOf(kind) ?? MEASURE_STARTS[kind];

  const setDraft = useCallback(
    (kind: MeasureKind, value: number | undefined) =>
      setState((s) => {
        const next = { ...s.drafts, [kind]: value };
        if (value === undefined) delete next[kind];
        return { ...s, drafts: next, done: null, failed: null };
      }),
    []
  );

  const running = useRef(false);
  // Nothing is written when it fails, and what was entered stays.
  async function write(what: 'save' | 'delete', remove: BodyRow[], add: NewBodyRow[], after: Partial<PageState>) {
    if (running.current) return false;
    running.current = true;
    try {
      const added = await changeBody(remove, add);
      await reload();
      const word = what === 'save' ? 'Saved' : 'Deleted';
      setState((s) => ({ ...s, drafts: left(s.drafts, tab), editing: false, to: undefined, failed: null, pinned: pinnedAfter(remove, added, pinned), done: { tab, word, added, removed: remove, from: s.day }, ...after }));
      return true;
    } catch (e) {
      console.warn(`[body] ${what} failed`, e);
      change({ failed: what });
      return false;
    } finally {
      // "Undo" takes the place of "Save": the second tap of a double tap must not reach it.
      setTimeout(() => {
        running.current = false;
      }, DOUBLE_TAP_MS);
    }
  }

  // Scale saves the weight on the scale, dragged or not; Tape only the tapes that changed.
  function save() {
    const values: Drafts = tab === 'scale' ? { weight: drafts.weight ?? base('weight') } : left(drafts, 'scale');
    const now = new Date();
    const { remove, add } = rowsFor(index, { tab, day: state.day, values, to, pinned }, now);
    if (add.length === 0) return Promise.resolve(false);
    return write('save', remove, add, to ? { day: to === today ? null : to, jump: state.jump + 1 } : {});
  }

  const shownRows = (Object.entries(shown.entries) as [MeasureKind, NonNullable<(typeof shown.entries)[MeasureKind]>][])
    .filter(([kind]) => tabOf(kind) === tab)
    .map(([kind, e]) => entryRow(kind, e));

  // Over the one of that side already shown that day. Throws when it couldn't be saved.
  // `visit`: when the first one was kept, the same time for all the photos of one go.
  async function keepPhoto(pose: Pose, uri: string, visit: Date) {
    const old = shown.photos[pose];
    await savePhoto(uri, pose, old?.takenAt ?? timeOn(state.day, undefined, visit), old);
    await reload();
  }

  // The day stays open and empty, so it can be undone.
  const remove = () => write('delete', shownRows, [], { picked: day === today ? state.picked : day });

  const undo = () => done && write('save', done.added, done.removed, { done: null, day: done.from, jump: state.jump + (done.from === state.day ? 0 : 1) });

  // Stays on the day, or goes to the nearest one the tab has. With something unsaved it always stays.
  function openTab(next: BodyPageTab) {
    const open = { tab: next, editing: false, to: undefined, failed: null, done: null };
    const days = stopsOf(index, next, today, state.picked);
    if (days.includes(day)) return change(open);
    if (Object.keys(drafts).length > 0) return change({ ...open, picked: day });
    jumpTo(days[nearest(days.map((d) => placeOf(axis, d)), placeOf(axis, day))], false, open);
  }

  return {
    today,
    tab,
    day,
    isToday: day === today,
    index,
    axis,
    stops,
    jump: state.jump,
    shown,
    shownRows,
    pinned,
    drafts,
    editing,
    to,
    done: done?.tab === tab ? done : null,
    failed,
    tapes,
    tape,
    setTape: setTouched,
    base,
    valueOf,
    tapesDrafted: Object.keys(left(drafts, 'scale')).length > 0,
    openTab,
    openDay,
    jumpTo,
    setDraft,
    edit: () => change({ editing: true, done: null }),
    moveTo: (d: string) => change({ to: d === day ? undefined : d }),
    // What was entered on the open tab, or everywhere.
    discard: (all?: boolean) => setState((s) => ({ ...s, ...SETTLED, drafts: all ? {} : left(s.drafts, s.tab) })),
    save,
    keepPhoto,
    remove,
    undo,
  };
}

// The drafts of the other tab.
function left(drafts: Drafts, tab: BodyPageTab): Drafts {
  return Object.fromEntries(Object.entries(drafts).filter(([kind]) => tabOf(kind as MeasureKind) !== tab));
}
