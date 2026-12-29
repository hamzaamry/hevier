import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { DotsThreeVertical } from 'phosphor-react-native/src/icons/DotsThreeVertical';
import { Plus } from 'phosphor-react-native/src/icons/Plus';

import { SetTableLabels } from '@/components/set-table/SetTableHeader';
import { setBadgeColor } from '@/components/set-table/SetBadge';
import { Flame } from '@/components/workout/Flame';
import { HIT_SLOPS, LAYOUT, RADIUS, SPACE } from '@/constants/layout';
import { ROUND_MOTION as M } from '@/constants/motion';
import { ICON_SIZES, LOG_WORKOUT_SIZES, SUPERSET_SIZES as S } from '@/constants/sizes';
import { COLORS, FONTS, LINE_HEIGHTS, TYPE } from '@/constants/theme';
import { restTime, useSecondsLeft } from '@/hooks/useRest';
import type {
  LetterBadgeProps,
  LinkProps,
  NameRowProps,
  NotesLineProps,
  RoundExerciseProps,
  RoundGapProps,
  RoundRowProps,
  RoundTitleProps,
  SupersetHeadingProps,
} from './types';

// The pieces of a superset, drawn as stops on a line: A and B joined by a solid one (no rest between
// them), rounds by dots (the rest). White is the set to do now, blue is done, grey comes later.

// The line runs through the middle of the set column.
const LINE_X = LOG_WORKOUT_SIZES.setColLeft + LOG_WORKOUT_SIZES.setColWidth / 2;

export function SupersetHeading({ rest, onRest }: SupersetHeadingProps) {
  return (
    <View style={styles.heading}>
      <Text style={[TYPE.headingSemibold, styles.grow]} accessibilityRole="header">
        Superset
      </Text>
      {rest && (
        <Pressable onPress={onRest} disabled={!onRest} hitSlop={HIT_SLOPS.xl} accessibilityRole={onRest && 'button'}>
          <Text style={styles.rest}>{`Rest ${rest}`}</Text>
        </Pressable>
      )}
    </View>
  );
}

function LetterBadge({ letter, state, onPress }: LetterBadgeProps) {
  return (
    <Pressable
      style={[styles.badge, styles[state]]}
      onPress={onPress}
      disabled={!onPress}
      hitSlop={HIT_SLOPS.sm}
      accessibilityLabel={onPress ? `${letter}, set type` : letter}>
      <Text allowFontScaling={false} style={[styles.letter, state === 'now' && styles.letterNow, state === 'later' && styles.letterLater]}>
        {letter}
      </Text>
    </Pressable>
  );
}

// A piece of the solid line (they overlap a little, or a seam would show): grey, and blue once the set above it is done.
export function Link({ on, step, ...place }: LinkProps) {
  const still = useReducedMotion();
  const ms = still ? 0 : M.lineMs / 3;
  return (
    <View style={[styles.link, place]} pointerEvents="none">
      <Animated.View
        style={[
          styles.linkOn,
          { transform: [{ scaleY: on ? 1 : 0 }], transitionProperty: 'transform', transitionDuration: ms, transitionDelay: on ? step * ms : 0, transitionTimingFunction: 'linear' },
        ]}
      />
    </View>
  );
}

export function RoundTitle({ title, columns, onClose }: RoundTitleProps) {
  return (
    <Pressable
      style={styles.title}
      onPress={onClose}
      disabled={!onClose}
      accessibilityRole={onClose ? 'button' : 'header'}
      accessibilityHint={onClose && 'Closes this round'}>
      <Text style={styles.titleText}>{title}</Text>
      {columns && (
        <View style={styles.titleColumns}>
          <SetTableLabels {...columns} />
        </View>
      )}
    </Pressable>
  );
}

// One exercise in an open round: its letter and name, then (children) its set.
export function RoundExercise(props: RoundExerciseProps) {
  const { letter, name, state, first, last, beforeDone, hasSet, notes, onNotes, columns, onBadge, onOpen, onMenu, children } = props;
  const done = state === 'done';
  return (
    <View style={done && styles.doneBlock}>
      {!first && <Link on={beforeDone} step={2} top={-1} height={S.badgeTop + 1} />}
      {!last && <Link on={done} step={0} top={S.badgeTop + S.badge} bottom={(hasSet ? LOG_WORKOUT_SIZES.setRowHeight : 0) - 1} />}
      <LetterBadge letter={letter} state={state} onPress={onBadge} />
      <View style={styles.nameRow}>
        <Pressable style={styles.grow} onPress={onOpen} disabled={!onOpen}>
          <Text style={[styles.name, done && styles.nameDone]} numberOfLines={1}>
            {name}
          </Text>
        </Pressable>
        <Pressable onPress={onMenu} hitSlop={HIT_SLOPS.lg} accessibilityLabel={`${name}, more`}>
          <DotsThreeVertical size={ICON_SIZES.xxl} weight="bold" color={COLORS.text} />
        </Pressable>
      </View>
      {onNotes && <NotesLine notes={notes ?? ''} onNotes={onNotes} />}
      {columns && (
        <View style={styles.ownColumns}>
          <SetTableLabels {...columns} />
        </View>
      )}
      {children}
    </View>
  );
}

// One line, until it is tapped.
function NotesLine({ notes, onNotes }: NotesLineProps) {
  const [editing, setEditing] = useState(false);
  if (!editing) {
    return (
      <Pressable onPress={() => setEditing(true)} accessibilityRole="button" accessibilityHint="Edits the notes">
        <Text style={[styles.notes, !notes && styles.noNotes]} numberOfLines={1}>
          {notes || 'Add notes here...'}
        </Text>
      </Pressable>
    );
  }
  return (
    <TextInput
      style={styles.notes}
      value={notes}
      onChangeText={onNotes}
      onBlur={() => setEditing(false)}
      autoFocus
      multiline
      selectionColor={COLORS.primary}
      cursorColor={COLORS.primary}
    />
  );
}

// A set that this round doesn't have.
export function MissingSet({ name, onPress }: { name: string; onPress: () => void }) {
  return (
    <Pressable style={styles.missing} onPress={onPress} hitSlop={HIT_SLOPS.xs} accessibilityRole="button" accessibilityLabel={`Add a set of ${name}`}>
      <Plus size={ICON_SIZES.sm} color={COLORS.textSecondary} />
      <Text style={styles.missingText} numberOfLines={1}>
        {name}
      </Text>
    </Pressable>
  );
}

// A closed round: "Round 1  A 12.5 × 10  B 27.5 × 5".
export function RoundRow({ round, values, done, bright = done, onOpen }: RoundRowProps) {
  const said = values.map((v) => `${v.letter}, ${v.value}${v.record ? ', record' : ''}`).join('. ');
  return (
    <Pressable
      style={styles.row}
      onPress={onOpen}
      disabled={!onOpen}
      accessible
      accessibilityRole={onOpen && 'button'}
      accessibilityLabel={`Round ${round + 1}${done ? ', done' : ''}. ${said}`}
      accessibilityHint={onOpen && 'Opens this round'}>
      <View style={[styles.rowDot, done && styles.rowDotDone]} />
      <Text style={[styles.rowLabel, bright && styles.rowTextBright]}>{`Round ${round + 1}`}</Text>
      <View style={styles.rowValues}>
        {values.map((v) => (
          <View key={v.letter} style={styles.rowValue}>
            <Text style={[styles.rowLetter, done && styles.rowLetterDone]}>{v.letter}</Text>
            {v.setType !== 'normal' && <Text style={[styles.rowLetter, setBadgeColor(v.setType)]}>{v.setType === 'warmup' ? 'W' : 'F'}</Text>}
            <Text style={[styles.rowText, bright && styles.rowTextBright]}>{v.value}</Text>
            {v.record && <Flame size={ICON_SIZES.sm} />}
          </View>
        ))}
      </View>
    </Pressable>
  );
}

// The rest between two rounds, in dots.
export function RoundGap({ done, rest, go = false }: RoundGapProps) {
  if (rest) return <RestingGap {...rest} go={go} />;
  return <Dots on={done ? S.gapDots : 0} />;
}

// Turns blue in step with the rest bar.
function RestingGap({ endsAt, total, go }: { endsAt: number; total: number; go: boolean }) {
  const left = useSecondsLeft(endsAt, total);
  return <Dots on={go ? S.gapDots : Math.floor((1 - left / total) * S.gapDots)} label={go ? 'Go' : `Rest ${restTime(left, go)}`} />;
}

function Dots({ on, label }: { on: number; label?: string }) {
  return (
    <View style={styles.gap}>
      <View style={styles.dots}>
        {Array.from({ length: S.gapDots }, (_, i) => (
          <View key={i} style={[styles.dot, i < on && styles.dotOn]} />
        ))}
      </View>
      {/* The rest bar already says it to TalkBack. */}
      {label && (
        <Text style={styles.gapText} importantForAccessibility="no">
          {label}
        </Text>
      )}
    </View>
  );
}

// An exercise's name on the line, without a set: over the rounds when none of them is open.
export function NameRow({ letter, name, state, first, last, tag, unit, notes, onOpen, onMenu }: NameRowProps) {
  return (
    <View style={styles.nameBlock}>
      {!first && <Link on={state === 'done'} step={2} top={-1} height={S.badgeTop + 1} />}
      {!last && <Link on={state === 'done'} step={0} top={S.badgeTop + S.badge} bottom={0} />}
      <LetterBadge letter={letter} state={state} />
      <View style={styles.nameRow}>
        <Pressable style={styles.open} onPress={onOpen}>
          <Text style={[styles.name, styles.shrink]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {name}
          </Text>
          {tag && <Text style={styles.tag}>{tag}</Text>}
        </Pressable>
        {unit && <Text style={styles.unit}>{unit}</Text>}
        {onMenu && (
          <Pressable onPress={onMenu} hitSlop={HIT_SLOPS.lg} accessibilityLabel={`${name}, more`}>
            <DotsThreeVertical size={ICON_SIZES.xxl} weight="bold" color={COLORS.text} />
          </Pressable>
        )}
      </View>
      {notes ? <Text style={styles.notes}>{notes}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grow: {
    flex: 1,
  },
  shrink: {
    flexShrink: 1,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: SPACE.lg,
    paddingBottom: SPACE.md,
    paddingHorizontal: LAYOUT.screenMargin,
  },
  rest: {
    ...TYPE.calloutMedium,
    color: COLORS.primary,
  },
  badge: {
    position: 'absolute',
    left: LINE_X - S.badge / 2,
    top: S.badgeTop,
    width: S.badge,
    height: S.badge,
    borderRadius: RADIUS.round,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    zIndex: 1,
  },
  now: {
    backgroundColor: COLORS.white,
    borderColor: COLORS.white,
  },
  done: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  later: {
    backgroundColor: COLORS.background,
    borderColor: COLORS.textSecondary,
  },
  letter: {
    fontFamily: FONTS.bold,
    fontSize: TYPE.body.fontSize,
    color: COLORS.white,
    includeFontPadding: false,
  },
  letterNow: {
    color: COLORS.black,
  },
  letterLater: {
    color: COLORS.textSecondary,
  },
  link: {
    position: 'absolute',
    left: LINE_X - S.line / 2,
    width: S.line,
    backgroundColor: COLORS.track,
  },
  linkOn: {
    ...StyleSheet.absoluteFill,
    backgroundColor: COLORS.primary,
    transformOrigin: 'top',
  },
  title: {
    height: S.roundTitle,
    paddingLeft: LAYOUT.screenMargin,
  },
  titleText: {
    ...TYPE.headingSemibold,
  },
  titleColumns: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: SPACE.sm,
  },
  ownColumns: {
    height: LINE_HEIGHTS.compact,
  },
  doneBlock: {
    backgroundColor: COLORS.doneRow,
  },
  nameRow: {
    height: S.nameHeight,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: S.textLeft,
    paddingRight: SPACE.md,
  },
  open: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  name: {
    ...TYPE.titleMedium,
    color: COLORS.primary,
  },
  nameDone: {
    color: COLORS.text,
  },
  nameBlock: {
    paddingBottom: SPACE.sm,
  },
  tag: {
    ...TYPE.small,
    marginLeft: SPACE.sm,
    color: COLORS.textSecondary,
  },
  unit: {
    ...TYPE.caption,
    marginLeft: SPACE.md,
    color: COLORS.textSecondary,
  },
  notes: {
    marginLeft: S.textLeft,
    marginRight: LAYOUT.screenMargin,
    paddingTop: 0,
    paddingBottom: SPACE.xs,
    paddingHorizontal: 0,
    ...TYPE.callout,
    lineHeight: LINE_HEIGHTS.snug,
  },
  noNotes: {
    color: COLORS.textSecondary,
  },
  missing: {
    height: S.nameHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    marginLeft: S.textLeft,
    marginRight: LAYOUT.screenMargin,
  },
  missingText: {
    ...TYPE.callout,
    flexShrink: 1,
    color: COLORS.textSecondary,
  },
  row: {
    minHeight: S.roundRow,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: S.textLeft,
    paddingRight: SPACE.md,
  },
  rowDot: {
    position: 'absolute',
    left: LINE_X - S.roundDot / 2,
    width: S.roundDot,
    height: S.roundDot,
    borderRadius: RADIUS.round,
    borderWidth: 2,
    borderColor: COLORS.textSecondary,
  },
  rowDotDone: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  rowLabel: {
    ...TYPE.calloutMedium,
    minWidth: S.roundLabel,
    marginRight: SPACE.sm,
    color: COLORS.textSecondary,
  },
  rowValues: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: SPACE.md,
  },
  rowValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
  },
  rowLetter: {
    ...TYPE.calloutSemibold,
    color: COLORS.textSecondary,
  },
  rowLetterDone: {
    color: COLORS.primary,
  },
  rowText: {
    ...TYPE.callout,
    color: COLORS.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  rowTextBright: {
    color: COLORS.text,
  },
  gap: {
    height: S.gap,
    justifyContent: 'center',
  },
  dots: {
    position: 'absolute',
    left: LINE_X - S.gapDot / 2,
    top: SPACE.xs,
    bottom: SPACE.xs,
    justifyContent: 'space-between',
  },
  dot: {
    width: S.gapDot,
    height: S.gapDot,
    borderRadius: RADIUS.round,
    backgroundColor: COLORS.textSecondary,
  },
  dotOn: {
    backgroundColor: COLORS.primary,
  },
  gapText: {
    ...TYPE.smallMedium,
    marginLeft: S.textLeft,
  },
});
