import { Fragment, memo, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { Plus } from 'phosphor-react-native/src/icons/Plus';

import { columnsOf, sharedColumns } from '@/components/superset/columns';
import { Fold } from '@/components/superset/Fold';
import { MissingSet, NameRow, RoundExercise, RoundGap, RoundRow, RoundTitle, SupersetHeading } from '@/components/superset/Round';
import { Button } from '@/components/ui/Button';
import { LAYOUT, SPACE } from '@/constants/layout';
import { ROUND_MOTION as M } from '@/constants/motion';
import { ICON_SIZES, LOG_WORKOUT_SIZES } from '@/constants/sizes';
import { COLORS } from '@/constants/theme';
import { restOf } from '@/db/workoutSettings';
import { useWeightShown } from '@/hooks/useWeightShown';
import { restLabel } from '@/lib/format/duration';
import { typedSet } from '@/lib/format/setFormat';
import { setRecords } from '@/lib/stats/records';
import { burningOf } from '@/lib/workout/progress';
import { letterOf, roundsOf } from '@/lib/workout/supersets';
import { endWin } from '@/stores/activeWorkoutStore';
import { EffortChips } from './EffortChips';
import { SetRow } from './SetRow';
import { SetShow } from './SetShow';
import { knock } from './stage';
import type { LogRoundSetProps, LogSupersetProps } from './types';
import { addSupersetRound } from './workoutOps';

const NONE: ReadonlySet<number> = new Set();

// A superset while training, round by round: A, straight on to B, then rest. Only the round you're on is open;
// its last tick closes it, once its fire is out, and opens the next.
export function LogSuperset({ exercises, rest, onOpened, ...row }: LogSupersetProps) {
  const { settings, actions, win, next, go } = row;
  const shownOf = useWeightShown();
  const rounds = roundsOf(exercises);
  const lastExercise = exercises[exercises.length - 1];

  const nextRound = rounds.findIndex((r) => r.some((s) => s.set.key === next));
  // Not the next one to do: its first round with a set left, so it can be started out of turn.
  const target = nextRound >= 0 || !rounds.length ? Math.max(0, nextRound) : rounds.findIndex((r) => r.some((s) => !s.set.done));
  const [current, setCurrent] = useState(target);
  // Closed rounds opened by a tap.
  const [tapped, setTapped] = useState(NONE);
  const showing = !!win && exercises.some((e) => e.sets.some((s) => s.key === win.setKey));
  const opened = useRef(onOpened);
  useEffect(() => {
    opened.current = onOpened;
  });
  useEffect(() => {
    if (current === target || showing) return;
    const t = setTimeout(() => {
      setCurrent(target);
      // Those opened by a tap stay: one may be being typed in.
      setTapped((now) => new Set([...now].filter((r) => r !== current && r !== target)));
    }, M.doneMs);
    return () => clearTimeout(t);
  }, [current, target, showing]);
  const first = useRef(current);
  useEffect(() => {
    if (first.current === current) return;
    first.current = current;
    if (current < 0) return;
    const t = setTimeout(() => opened.current(), M.foldMs);
    return () => clearTimeout(t);
  }, [current]);

  const open = (r: number) => r === current || tapped.has(r);
  const toggle = (r: number) => {
    const now = new Set(tapped);
    if (!now.delete(r)) now.add(r);
    else if (win && rounds[r]?.some((s) => s.set.key === win.setKey)) endWin(win.id); // its show goes with it
    setTapped(now);
  };
  const count = Math.max(1, rounds.length); // with every set deleted, the first round still names the exercises
  const isDone = (r: number) => !!rounds[r]?.every((s) => s.set.done);
  const columns = exercises.map((e) => columnsOf(e.type, shownOf(e.exerciseId), 'log'));
  const shared = sharedColumns(columns);
  const named = !Array.from({ length: count }, (_, r) => open(r)).some(Boolean);

  return (
    <View style={styles.block}>
      <SupersetHeading rest={restLabel(restOf(lastExercise.restSeconds, settings))} onRest={() => actions.rest(lastExercise.key)} />

      <Fold open={named} soon={target < 0}>
        {exercises.map((e, i) => (
          <NameRow
            key={e.key}
            letter={letterOf(i)}
            name={e.name}
            state={e.sets.length > 0 && e.sets.every((s) => s.done) ? 'done' : 'later'}
            first={i === 0}
            last={i === exercises.length - 1}
            onOpen={() => actions.open(e.exerciseId)}
            onMenu={() => actions.menu(e.key)}
          />
        ))}
      </Fold>

      {Array.from({ length: count }, (_, r) => {
        const round = rounds[r] ?? [];
        // The rest counts down over the round it leads to, until that one is started.
        const resting = r === nextRound && !round.some((s) => s.set.done) ? rest : null;
        const inWin = !!win && round.some((s) => s.set.key === win.setKey);
        return (
          <Fragment key={r}>
            {r > 0 && <RoundGap done={isDone(r - 1)} rest={resting} go={go} />}
            <Fold open={!open(r)} soon={r === current && current !== target}>
              <RoundRow
                round={r}
                done={isDone(r)}
                onOpen={() => toggle(r)}
                values={round.map(({ exercise: e, set, member }) => ({
                  letter: letterOf(member),
                  value: typedSet(e.type, set, shownOf(e.exerciseId)) || '-',
                  setType: set.setType,
                  record: set.done && setRecords(e.type, e.bests ?? null, e.sets, set.key).length > 0,
                }))}
              />
            </Fold>
            {/* Its sparks fall over the rounds below. */}
            <View style={inWin && styles.over}>
              <Fold open={open(r)} soon={r === target}>
                <RoundTitle title={`Round ${r + 1} of ${count}`} columns={shared} onClose={r === current ? undefined : () => toggle(r)} />
                {exercises.map((e, i) => {
                  // The first round names them all, with or without a set.
                  if (!e.sets[r] && r > 0) return null;
                  const members = r === 0 ? exercises.map((_, m) => m) : round.map((s) => s.member);
                  const at = members.indexOf(i);
                  const winAt = win ? round.find((s) => s.set.key === win.setKey)?.member : undefined;
                  return (
                    <LogRoundSet
                      key={e.sets[r]?.key ?? e.key}
                      {...row}
                      exercise={e}
                      index={r}
                      letter={letterOf(i)}
                      first={at === 0}
                      last={at === members.length - 1}
                      beforeDone={at > 0 && !!exercises[members[at - 1]].sets[r]?.done}
                      columns={shared ? null : columns[i]}
                      push={winAt === undefined || winAt === i ? 0 : 1 / (at - members.indexOf(winAt))}
                    />
                  );
                })}
                {exercises.map((e) => e.sets.length === r && <MissingSet key={e.key} name={e.name} onPress={() => actions.addSet(e.key)} />)}
              </Fold>
            </View>
          </Fragment>
        );
      })}

      {exercises.map((e, i) => (
        <EffortChips key={e.key} exercise={e} settings={settings} actions={actions} letter={letterOf(i)} />
      ))}

      <Button
        label="Add Round"
        variant="secondary"
        size="compact"
        icon={<Plus size={ICON_SIZES.lg} color={COLORS.text} />}
        style={styles.add}
        onPress={() => lastExercise.supersetId && addSupersetRound(lastExercise.supersetId)}
      />
    </View>
  );
}

// One exercise's set in an open round. memo: typing in it doesn't redraw the other exercises'.
const LogRoundSet = memo(function LogRoundSet({
  exercise,
  index,
  letter,
  first,
  last,
  beforeDone,
  columns,
  push,
  settings,
  timer,
  actions,
  win,
  lifting,
  inHand,
  lively,
  next,
  go,
  nextRow,
}: LogRoundSetProps) {
  const { perHand, unit } = useWeightShown()(exercise.exerciseId);
  const set = exercise.sets[index];
  const knocked = useAnimatedStyle(() => ({ transform: [{ translateY: push * knock.get() }] }));
  const badge = !set || set.setType === 'normal' ? '' : set.setType === 'warmup' ? 'W' : 'F';
  const winning = !!win && win.setKey === set?.key;
  return (
    <Animated.View style={[knocked, winning && styles.over]}>
      <RoundExercise
        letter={letter}
        name={exercise.name}
        state={set?.done ? 'done' : set && set.key === next ? 'now' : 'later'}
        first={first}
        last={last}
        beforeDone={beforeDone}
        hasSet={!!set}
        notes={exercise.notes}
        onNotes={index === 0 ? (notes) => actions.notes(exercise.key, notes) : undefined}
        columns={columns}
        onBadge={set && (() => actions.setMenu(exercise.key, set.key))}
        onOpen={() => actions.open(exercise.exerciseId)}
        onMenu={() => actions.menu(exercise.key)}>
        {set && (
          <View>
            <SetRow
              exerciseKey={exercise.key}
              type={exercise.type}
              set={set}
              badge={badge}
              previous={exercise.previous[index]}
              perHand={perHand}
              unit={unit}
              record={set.done && setRecords(exercise.type, exercise.bests ?? null, exercise.sets, set.key).length > 0}
              burning={lively && set.key === inHand ? burningOf(exercise, set.key, perHand, unit) : null}
              push={0}
              lively={lively}
              showPlay={exercise.type === 'duration' && settings.inlineTimer}
              timerStartedAt={timer?.setKey === set.key ? timer.startedAt : null}
              go={go && set.key === next}
              rowRef={set.key === next ? nextRow : undefined}
              inRound={last ? LAST : LINKED}
              actions={actions}
            />
            {winning && (
              <View style={styles.show} pointerEvents="none">
                <SetShow key={win.id} win={win} lifting={lifting} type={exercise.type} set={set} badge={badge} perHand={perHand} unit={unit} onLift={actions.lift} inRound />
              </View>
            )}
          </View>
        )}
      </RoundExercise>
    </Animated.View>
  );
});

// The same objects on every render, for SetRow's memo.
const LINKED = { linked: true };
const LAST = { linked: false };

const styles = StyleSheet.create({
  block: {
    paddingBottom: SPACE.lg,
  },
  over: {
    zIndex: 1,
  },
  show: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: LOG_WORKOUT_SIZES.setRowHeight,
  },
  add: {
    marginTop: SPACE.lg,
    marginHorizontal: LAYOUT.screenMargin,
  },
});
