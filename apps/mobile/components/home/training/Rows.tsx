import { memo, useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { Flame, LiveFlame } from '@/components/workout/Flame';
import { TRAINING_MOTION as M } from '@/constants/motion';
import { TRAINING_SIZES as S } from '@/constants/sizes';
import { COLORS, FONTS } from '@/constants/theme';
import { homeTextWidth } from '@/lib/home/layout';
import { fit } from '@/lib/home/training';
import { placeOf } from './glide';
import type { InRound } from '@/types/training';
import type { BlockRowProps, RowProps, SetLineProps, UnderProps } from './types';

const GROWS = 1.15; // how much the phone's big text setting may grow the small texts
const AFTER = 12; // from a set to what it gained
const MID = 18; // a row's middle, in its box: TalkBack finds nothing without a size

// An exercise: its name, and folded what was done of it.
export const BlockRow = memo(function BlockRow({ block, open, glide, scale: s, lively }: BlockRowProps) {
  const row = useAnimatedStyle(() => ({ transform: [{ translateY: placeOf(glide, block.key).y * s }] }));
  const name = useAnimatedStyle(() => {
    const { k, o } = placeOf(glide, block.key);
    return { opacity: o, transform: [{ scale: k }] };
  });
  const meta = useAnimatedStyle(() => ({ opacity: placeOf(glide, block.key).tail }));
  // Wide enough for the whole name at its size, else cut at the edge.
  const width = Math.min(homeTextWidth(block.name, S.name, S.nameSpacing) * 1.05 + 4, S.room / fit(block.name, S.name, S.nameSpacing)) * s;
  return (
    <Animated.View style={[styles.row, { top: -MID * s, height: 2 * MID * s }, row]} accessible accessibilityLabel={open ? block.name : `${block.name}. ${block.meta}.`}>
      <Dot id={block.key} flame={block.past && block.record} full={block.past} glide={glide} scale={s} lively={lively && !open} />
      <Animated.Text
        allowFontScaling={false}
        numberOfLines={1}
        style={[
          styles.big,
          { left: S.textX * s, top: 0, width, fontSize: S.name * s, lineHeight: 36 * s, letterSpacing: S.nameSpacing * S.name * s },
          name,
        ]}>
        {block.name}
      </Animated.Text>
      <Animated.Text
        maxFontSizeMultiplier={GROWS}
        numberOfLines={1}
        style={[styles.small, { left: S.textX * s, right: S.left * s, top: (MID + S.meta - 10) * s, fontSize: 15 * s, lineHeight: 20 * s }, meta]}>
        {block.meta}
      </Animated.Text>
    </Animated.View>
  );
});

// One set. The next one is big, and says what to beat.
export const SetLine = memo(function SetLine({ set, next, resting, go, glide, scale: s, lively }: SetLineProps) {
  const value = next?.value ?? set.value;
  const width = homeTextWidth(value, S.value, S.valueSpacing);
  const row = useAnimatedStyle(() => ({ transform: [{ translateY: placeOf(glide, set.key).y * s }] }));
  const paired = !!set.in;
  const text = useAnimatedStyle(() => {
    const at = placeOf(glide, set.key);
    return { opacity: at.o, transform: [{ translateX: (at.x + (paired ? S.letter * (1 - lettered(at.r)) : 0)) * s }, { scale: at.k }] };
  });
  // Beside the set; in a superset under it, as it is big.
  const tail = useAnimatedStyle(() => {
    const { k, tail: opacity } = placeOf(glide, set.key);
    return { opacity, transform: [{ translateX: paired ? 0 : (width * k + AFTER) * s }] };
  });
  // The small A before its set, once the round is one row.
  const letter = useAnimatedStyle(() => {
    const at = placeOf(glide, set.key);
    return { opacity: at.o * (1 - lettered(at.r)), transform: [{ translateX: at.x * s }] };
  });
  const said = [set.in && `Round ${set.in.round + 1}`, value, set.who, set.gain, set.record && 'Record'].filter(Boolean).join(', ');
  return (
    <Animated.View style={[styles.row, { top: -MID * s, height: 2 * MID * s }, row]} accessible accessibilityLabel={next ? `Next: ${value}. ${next.under}` : said}>
      {next && go && <Ring scale={s} />}
      {set.in ? (
        <LetterDot id={set.key} at={set.in} record={set.record} done={set.done} lit={!!next} glide={glide} scale={s} lively={lively} />
      ) : (
        <Dot id={set.key} flame={set.record} full={set.done} lit={!!next} glide={glide} scale={s} lively={lively} />
      )}
      {set.in && (
        <Animated.Text allowFontScaling={false} style={[styles.small, { left: S.textX * s, top: (MID - 10) * s, fontSize: 15 * s, lineHeight: 20 * s }, set.done && styles.letterDone, letter]}>
          {set.in.letter}
        </Animated.Text>
      )}
      <Animated.Text
        allowFontScaling={false}
        numberOfLines={1}
        style={[
          styles.big,
          { left: S.textX * s, top: (MID - 30) * s, width: (width * 1.05 + 4) * s, fontSize: S.value * s, lineHeight: 60 * s, letterSpacing: S.valueSpacing * S.value * s },
          next && resting && styles.waiting,
          text,
        ]}>
        {value}
      </Animated.Text>
      <Animated.View style={[styles.tail, { left: S.textX * s, top: (MID - 11 + (paired ? S.underMiddle - S.nextMiddle : 0)) * s, height: 22 * s, gap: 8 * s }, tail]}>
        {!!set.gain && (
          <Text maxFontSizeMultiplier={GROWS} style={[styles.gain, { fontSize: 16 * s }]}>
            {set.gain}
          </Text>
        )}
        {!!set.who && (
          <Text maxFontSizeMultiplier={GROWS} style={[styles.who, { fontSize: 15 * s }]}>
            {set.who}
          </Text>
        )}
      </Animated.View>
    </Animated.View>
  );
});

// "Last time. Beat it."
export function Under({ text, late, glide, scale: s }: UnderProps) {
  const style = useAnimatedStyle(() => {
    const { y, o } = placeOf(glide, 'under');
    return { opacity: o * late.get(), transform: [{ translateY: (y + (1 - late.get()) * 6) * s }] };
  });
  return (
    <Animated.Text
      maxFontSizeMultiplier={GROWS}
      numberOfLines={1}
      adjustsFontSizeToFit
      importantForAccessibility="no"
      style={[styles.under, { left: S.textX * s, right: S.left * s, top: -11 * s, fontSize: 17 * s, lineHeight: 22 * s }, style]}>
      {text}
    </Animated.Text>
  );
}

function Dot({ id, flame, full, lit, fixed, glide, scale: s, lively }: RowProps & { id: string; flame: boolean; full: boolean; lit?: boolean; fixed?: boolean }) {
  const r = lit ? S.nextDot : S.dot;
  const [w, h] = flame ? S.flameBox : [2 * r, 2 * r];
  const style = useAnimatedStyle(() => {
    const at = placeOf(glide, id);
    return fixed ? { opacity: 1 } : { opacity: at.dot, transform: [{ scale: flame ? 1 : at.r / r }] };
  });
  return (
    <Animated.View
      style={[
        styles.dot,
        { left: (S.lineX - w / 2) * s, top: (MID - h / 2) * s, width: w * s, height: h * s },
        !flame && { borderRadius: r * s },
        !flame && (full ? styles.full : { borderWidth: S.line * s, borderColor: lit ? COLORS.white : COLORS.textSecondary }),
        style,
      ]}>
      {flame && (lively ? <LiveFlame onBlack /> : <Flame />)}
    </Animated.View>
  );
}

// How much of a superset's dot is the big one with its letter: 1 in the round you're on, 0 in the others.
function lettered(r: number) {
  'worklet';
  return Math.max(0, Math.min(1, (r - S.dot) / (S.letterDot - S.dot)));
}

// A superset's set: A or B in a big dot. When its round is one row, the first one is the round's plain dot.
function LetterDot({ id, at, record, done, lit, glide, scale: s, lively }: RowProps & { id: string; at: InRound; record: boolean; done: boolean; lit: boolean }) {
  const big = useAnimatedStyle(() => {
    const { r, dot } = placeOf(glide, id);
    return { opacity: dot * lettered(r), transform: [{ scale: 0.5 + 0.5 * lettered(r) }] };
  });
  const small = useAnimatedStyle(() => {
    const { r, dot } = placeOf(glide, id);
    return { opacity: dot * (1 - lettered(r)) };
  });
  const r = S.letterDot;
  return (
    <>
      <Animated.View style={[StyleSheet.absoluteFill, small]} pointerEvents="none">
        <Dot id={id} flame={at.record} full={at.done} fixed glide={glide} scale={s} lively={lively} />
      </Animated.View>
      <Animated.View
        style={[
          styles.dot,
          { left: (S.lineX - r) * s, top: (MID - r) * s, width: 2 * r * s, height: 2 * r * s, borderRadius: r * s },
          !record && { borderWidth: S.line * s, borderColor: lit ? COLORS.white : done ? COLORS.primary : COLORS.textSecondary },
          !record && (lit ? styles.lit : done && styles.full),
          big,
        ]}>
        {record ? (
          lively ? <LiveFlame onBlack /> : <Flame />
        ) : (
          <Text allowFontScaling={false} style={[styles.letter, { fontSize: 15 * s }, lit && styles.letterLit, done && styles.letterOn]}>
            {at.letter}
          </Text>
        )}
      </Animated.View>
    </>
  );
}

// The rest is over: one ring leaves the next set's dot.
function Ring({ scale: s }: { scale: number }) {
  const still = useReducedMotion();
  const t = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    t.set(withTiming(1, { duration: M.ringMs, easing: Easing.out(Easing.quad) }));
  }, [t]);
  const style = useAnimatedStyle(() => ({ opacity: (1 - t.get()) * 0.9, transform: [{ scale: (S.nextDot + t.get() * (S.ring - S.nextDot)) / S.ring }] }));
  return (
    <Animated.View
      style={[
        styles.ring,
        { left: (S.lineX - S.ring) * s, top: (MID - S.ring) * s, width: 2 * S.ring * s, height: 2 * S.ring * s, borderRadius: S.ring * s, borderWidth: S.line * s },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  big: {
    position: 'absolute',
    fontFamily: FONTS.bold,
    color: COLORS.text,
    includeFontPadding: false,
    transformOrigin: 'left',
  },
  waiting: {
    color: COLORS.iconMuted,
  },
  small: {
    position: 'absolute',
    fontFamily: FONTS.medium,
    color: COLORS.iconMuted,
  },
  tail: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
  },
  gain: {
    fontFamily: FONTS.semibold,
    color: COLORS.primary,
  },
  who: {
    fontFamily: FONTS.medium,
    color: COLORS.iconMuted,
  },
  under: {
    position: 'absolute',
    fontFamily: FONTS.semibold,
    color: COLORS.iconMuted,
  },
  dot: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  full: {
    backgroundColor: COLORS.primary,
  },
  lit: {
    backgroundColor: COLORS.white,
  },
  letter: {
    fontFamily: FONTS.bold,
    color: COLORS.textSecondary,
    includeFontPadding: false,
  },
  letterLit: {
    color: COLORS.black,
  },
  letterOn: {
    color: COLORS.white,
  },
  letterDone: {
    color: COLORS.primary,
  },
  ring: {
    position: 'absolute',
    borderColor: COLORS.primary,
  },
});
