import { memo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check } from 'phosphor-react-native/src/icons/Check';
import { Play } from 'phosphor-react-native/src/icons/Play';
import { Stop } from 'phosphor-react-native/src/icons/Stop';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useNow } from '@/stores/activeWorkoutStore';
import { Fire } from '@/components/workout/Fire';
import { Flame, LiveFlame } from '@/components/workout/Flame';
import { Link } from '@/components/superset/Round';
import { SwipeToDelete } from '@/components/ui/SwipeToDelete';
import { SetBadge } from '@/components/set-table/SetBadge';
import { PreviousCell, SetInputs } from '@/components/set-table/SetInputs';
import { boxCenter, SET_COLUMNS } from '@/components/set-table/columns';
import { COLORS, TYPE } from '@/constants/theme';
import { BORDER_WIDTHS, HIT_SLOPS, RADIUS, SPACE } from '@/constants/layout';
import { ICON_SIZES, LOG_WORKOUT_SIZES, SIZES, WIN_SIZES } from '@/constants/sizes';
import { clock } from '@/lib/format/duration';
import { secondsSince } from '@/lib/date';
import { tap } from '@/lib/prFeedback';
import { setGain } from '@/lib/workout/progress';
import type { SetText } from '@/types/workout';
import { knock } from './stage';
import type { SetRowProps, SetTimerTextProps } from './types';

// One set: memo, so typing in it doesn't redraw the exercise's other sets.
// Each set is a 47.2dp band; a done set turns the whole band dark blue, a record the app's blue.
// The fires sit beside the band, not in it: it cuts off what sticks out.
export const SetRow = memo(function SetRow({
  exerciseKey,
  type,
  set,
  badge,
  previous,
  perHand,
  unit,
  record,
  burning,
  push,
  lively,
  showPlay,
  timerStartedAt,
  go,
  rowRef,
  inRound,
  actions,
}: SetRowProps) {
  const timing = timerStartedAt !== null;
  const gain = setGain(type, previous, set, perHand, unit);
  // The box last typed in, for its sparks; none for what was already there when the screen opened.
  const [typed, setTyped] = useState<keyof SetText | null>(null);
  const knocked = useAnimatedStyle(() => ({ transform: [{ translateY: push * knock.get() }] }));

  function change(next: Partial<SetText>) {
    const better = setGain(type, previous, { ...set, ...next }, perHand, unit);
    if (lively && !set.done && better && better.label !== gain?.label) tap();
    setTyped(Object.keys(next)[0] as keyof SetText);
    actions.setChange(exerciseKey, set.key, next);
  }

  function toggle() {
    setTyped(null);
    actions.toggleDone(exerciseKey, set.key);
  }

  return (
    <Animated.View style={knocked}>
      <SwipeToDelete rowStyle={[styles.row, set.done && styles.rowDone, record && styles.rowRecord]} onDelete={() => actions.deleteSet(exerciseKey, set.key)}>
        {/* Not on the Animated.View: it doesn't follow a ref that moves to another row. */}
        <View ref={rowRef} style={styles.inner}>
          {inRound?.linked && <Link on={set.done} step={1} top={-SPACE.xs} height={LOG_WORKOUT_SIZES.setRowHeight} />}
          {/* In a round the number is the letter above; the flame, W and F sit on the line. */}
          {(!inRound || record || !!badge) && (
            <Pressable
              style={[styles.setBox, SET_COLUMNS.log.set, inRound && styles.setBoxInRound, set.done && styles.setBoxDone, inRound && set.done && styles.rowDone, record && styles.rowRecord]}
              onPress={() => actions.setMenu(exerciseKey, set.key)}>
              {record ? lively ? <LiveFlame /> : <Flame onBlue /> : <SetBadge setType={set.setType} label={badge} />}
            </Pressable>
          )}
          <PreviousCell
            type={type}
            previous={previous}
            perHand={perHand}
            unit={unit}
            layout="log"
            gain={gain?.label}
            slide={lively && typed !== null}
            bright={record}
            inRound={!!inRound}
          />
          {showPlay && (
            <Pressable
              style={styles.play}
              onPress={() => (timing ? actions.stop() : actions.play(set.key, set.time))}
              hitSlop={HIT_SLOPS.md}>
              {timing ? (
                <Stop size={ICON_SIZES.xxs} weight="fill" color={COLORS.primary} />
              ) : (
                <Play size={ICON_SIZES.xxs} weight="fill" color={COLORS.primary} />
              )}
            </Pressable>
          )}
          <SetInputs
            type={type}
            set={set}
            perHand={perHand}
            unit={unit}
            layout="log"
            done={set.done}
            lit={go}
            timer={timing ? <SetTimerText startedAt={timerStartedAt} /> : undefined}
            onChange={change}
          />
          <Pressable
            style={[styles.checkBox, SET_COLUMNS.log.check, set.done && styles.checkBoxDone, record && styles.checkBoxRecord]}
            onPress={toggle}
            hitSlop={HIT_SLOPS.xs}>
            <Check size={ICON_SIZES.lg} weight={set.done ? 'bold' : 'regular'} color={set.done ? COLORS.text : COLORS.textSecondary} />
          </Pressable>
        </View>
      </SwipeToDelete>
      {burning?.fields.map((field) => (
        <Fire key={field} clip={burning.clip} x={boxCenter(type, field)} y={SPACE.xs + WIN_SIZES.fireOverlap} />
      ))}
      {lively && !set.done && gain && typed && <Fire key={gain.label} clip="puff" x={boxCenter(type, typed)} y={SPACE.sm} />}
    </Animated.View>
  );
});

// A ▶ stopwatch in place of the TIME box, counting up from 00:00.
function SetTimerText({ startedAt }: SetTimerTextProps) {
  const now = useNow();
  return <Text style={styles.timerText}>{clock(secondsSince(startedAt, now))}</Text>;
}

const styles = StyleSheet.create({
  row: {
    height: LOG_WORKOUT_SIZES.setRowHeight,
    backgroundColor: COLORS.background,
  },
  rowDone: {
    backgroundColor: COLORS.doneRow,
  },
  rowRecord: {
    backgroundColor: COLORS.primary,
  },
  inner: {
    marginTop: SPACE.xs,
    height: SIZES.setRowHeight,
  },
  setBox: {
    height: SIZES.setRowHeight,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  setBoxInRound: {
    backgroundColor: COLORS.background,
  },
  setBoxDone: {
    backgroundColor: 'transparent',
  },
  // ▶ beside a lone TIME box: a 24dp blue ring at 217.9.
  play: {
    position: 'absolute',
    left: LOG_WORKOUT_SIZES.playLeft,
    top: LOG_WORKOUT_SIZES.playTop,
    width: LOG_WORKOUT_SIZES.playWidth,
    height: LOG_WORKOUT_SIZES.playHeight,
    borderRadius: RADIUS.round,
    borderWidth: BORDER_WIDTHS.thin,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerText: {
    ...TYPE.bodySemibold,
    color: COLORS.primary,
  },
  // A completed set shows plain bold numbers on the blue row.
  checkBox: {
    height: SIZES.setRowHeight,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.separator,
  },
  checkBoxDone: {
    backgroundColor: COLORS.primary,
  },
  checkBoxRecord: {
    backgroundColor: 'transparent',
  },
});
