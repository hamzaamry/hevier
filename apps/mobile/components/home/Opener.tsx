import { memo, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Path } from 'react-native-svg';

import { Reveal } from './Reveal';
import { HOME_MOTION } from '@/constants/motion';
import { COLORS, FONTS } from '@/constants/theme';
import { homeTextWidth } from '@/lib/home/layout';
import type { PlacedTag, SentenceWord } from '@/types/home';
import type { OpenerViewProps } from './types';

const M = HOME_MOTION;
const END_MS = M.dotEveryMs * M.dotRuns + M.dotMs;
const TEXT_LINE = 1.2; // Figtree's own line height: a smaller one cuts its letters on Android

// 0 to 1 between two moments of the clock.
function between(clock: number, from: number, ms: number) {
  'worklet';
  return Math.min(1, Math.max(0, (clock - from) / ms));
}

function easeOut(t: number) {
  'worklet';
  return 1 - (1 - t) ** 3;
}

// Picks up speed, then settles into START.
function climb(t: number) {
  'worklet';
  return t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2.6 / 2;
}

function spring(ms: number) {
  'worklet';
  if (ms <= 0) return 0;
  const RATE = 12.57; // two turns a second
  const DAMPING = 0.58;
  const turn = RATE * Math.sqrt(1 - DAMPING * DAMPING);
  const t = ms / 1000;
  return 1 - Math.exp(-DAMPING * RATE * t) * (Math.cos(turn * t) + ((DAMPING * RATE) / turn) * Math.sin(turn * t));
}

// Home's first screen: the sentence, the line of the user's workouts and START on its tip.
// `animate` plays it once from an empty screen, after `waitMs`; without it the finished picture shows.
export const OpenerView = memo(function OpenerView({ opener, layout, width, animate, waitMs, focused, routine, head, landed, onStart }: OpenerViewProps) {
  const { scale, height, sentence, start, line, tags } = layout;
  const still = useReducedMotion() || !animate;
  const time = useSharedValue(still ? END_MS : -waitMs);
  // Stops early, so only the dot is worked out while it runs.
  const clock = useDerivedValue(() => Math.min(M.openedMs, time.get()));
  const [over, setOver] = useState(false);
  // Counts frames, not time: a slow phone starting the app would skip most of the climb.
  const ticking = useFrameCallback(({ timeSincePreviousFrame }) => {
    if (time.get() < END_MS) time.set(Math.min(END_MS, time.get() + Math.min(M.frameMaxMs, timeSincePreviousFrame ?? 0)));
  }, false);
  useEffect(() => {
    if (still) time.set(END_MS);
    ticking.setActive(focused && !still && !over);
  }, [time, still, focused, over, ticking]);
  // `ticking` stays out of worklets: they freeze what they capture in dev, and it could not change any more.
  useAnimatedReaction(
    () => time.get() >= END_MS,
    (done) => {
      if (done) scheduleOnRN(setOver, true);
    }
  );

  const from = line.points[0].x;
  const drawn = useDerivedValue(() => from + (start.x - from) * climb(between(clock.get(), 0, M.drawMs)));
  const xs = useMemo(() => line.points.map((p) => p.x), [line]);
  const ys = useMemo(() => line.points.map((p) => p.y), [line]);

  // At the tip while the line draws; then it runs up the line a few times.
  const dotSize = 12 * scale;
  const dot = useAnimatedStyle(() => {
    const ms = time.get();
    const run = ms >= M.dotEveryMs ? (ms % M.dotEveryMs) / M.dotMs : 1;
    const running = run < 1 && ms < END_MS;
    const at = M.dotFrom + (1 - M.dotFrom) * Easing.inOut(Easing.cubic)(Math.min(1, run));
    const x = from + (start.x - from) * (running ? at : climb(between(ms, 0, M.drawMs)));
    return {
      opacity: running || ms < M.drawMs ? 1 : 0,
      transform: [{ translateX: x - dotSize / 2 }, { translateY: interpolate(x, xs, ys, 'clamp') - dotSize / 2 }],
    };
  });

  const pressed = useSharedValue(0);
  const button = useAnimatedStyle(() => ({ transform: [{ scale: spring(clock.get() - M.startAtMs) * (1 - 0.12 * pressed.get()) }] }));
  const ring = useAnimatedStyle(() => {
    const t = between(clock.get(), M.startAtMs, M.ringMs);
    return { opacity: t === 0 ? 0 : 1 - t, transform: [{ scale: 0.9 + easeOut(t) }] };
  });
  useAnimatedReaction(
    () => between(clock.get(), M.startAtMs, M.ringMs),
    (t) => landed.set(t)
  );
  const under = useAnimatedStyle(() => ({ opacity: between(clock.get(), M.underAtMs, M.underMs) }));

  // Leaves START for the next workout, drawn by scrolling.
  const exit = useDerivedValue(() => head.get() - start.y);
  const side = width - 30 * scale;
  const drop = height - start.y;
  const exitPath = `M${start.x} 0C${start.x + 80 * scale} 0 ${side} ${drop * 0.45} ${side} ${drop}`;
  // Android keeps a bitmap as big as each Svg: only the part with the line in it.
  const lineTop = Math.max(0, Math.floor(Math.min(...ys) - line.width));
  const exitLeft = Math.floor(start.x - line.width);
  const exitWidth = width - exitLeft;

  const label = `${opener.before}${opener.accent}${opener.after}`;
  const underWidth = 120 * scale;
  const underSize = routine ? Math.max(12, Math.min(17, underWidth / scale / homeTextWidth(routine, 1))) * scale : 0;
  const circle = { left: start.x - start.size / 2, top: start.y - start.size / 2, width: start.size, height: start.size, borderRadius: start.size / 2 };
  let wordIndex = 0;

  return (
    <View style={[styles.opener, { height, backgroundColor: layout.background }]}>
      <Reveal axis="x" width={start.x} height={height} shown={drawn}>
        <Svg width={start.x} height={height - lineTop} viewBox={`0 ${lineTop} ${start.x} ${height - lineTop}`} style={{ marginTop: lineTop }}>
          <Path d={line.area} fill={line.fill} />
          <Path d={line.path} fill="none" stroke={line.color} strokeWidth={line.width} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Reveal>
      <View style={[styles.exit, { top: start.y }]}>
        <Reveal axis="y" width={width} height={drop} shown={exit}>
          <Svg width={exitWidth} height={drop} viewBox={`${exitLeft} 0 ${exitWidth} ${drop}`} style={{ marginLeft: exitLeft }}>
            <Path d={exitPath} fill="none" stroke={line.color} strokeWidth={line.width} />
          </Svg>
        </Reveal>
      </View>

      <View
        style={{ position: 'absolute', left: sentence.left, top: sentence.top }}
        accessible
        accessibilityRole="header"
        accessibilityLabel={label}>
        {sentence.lines.map((words, i) => (
          <View key={i} style={[styles.line, { height: sentence.lineHeight, gap: homeTextWidth(' ', sentence.size, sentence.spacing / sentence.size) }]}>
            {words.map((word, j) => (
              <Word key={j} word={word} index={wordIndex++} count={opener.count} clock={clock} sentence={sentence} />
            ))}
          </View>
        ))}
      </View>

      {tags.map((tag) => (
        <Tag key={tag.label} tag={tag} scale={scale} from={from} to={start.x} clock={clock} />
      ))}

      <Animated.View style={[styles.head, { width: dotSize, height: dotSize, borderRadius: dotSize / 2 }, dot]} pointerEvents="none" />
      <Animated.View style={[styles.ring, circle, ring]} pointerEvents="none" />
      <Animated.View style={[styles.start, circle, { backgroundColor: start.color }, button]}>
        <Pressable
          style={styles.startTouch}
          onPress={onStart}
          onPressIn={() => pressed.set(withTiming(1, { duration: M.pressMs }))}
          onPressOut={() => pressed.set(withTiming(0, { duration: M.pressMs }))}
          accessibilityRole="button"
          accessibilityLabel={routine ? `Start ${routine}` : 'Start a workout'}>
          <Text allowFontScaling={false} style={{ fontFamily: FONTS.bold, fontSize: start.fontSize, letterSpacing: -0.02 * start.fontSize, color: start.textColor }}>
            {start.label}
          </Text>
        </Pressable>
      </Animated.View>
      {routine && (
        <Animated.Text
          allowFontScaling={false}
          numberOfLines={1}
          importantForAccessibility="no"
          style={[styles.under, { left: start.x - underWidth / 2, width: underWidth, top: start.y + start.size / 2 + 8 * scale, fontSize: underSize }, under]}>
          {routine}
        </Animated.Text>
      )}
    </View>
  );
});

interface WordProps {
  word: SentenceWord;
  index: number;
  count: number | null;
  clock: SharedValue<number>;
  sentence: OpenerViewProps['layout']['sentence'];
}

function Word({ word, index, count, clock, sentence }: WordProps) {
  const { size, lineHeight, spacing } = sentence;
  const style = useAnimatedStyle(() => {
    const t = between(clock.get(), index * M.wordStepMs, M.wordMs);
    return { opacity: Math.min(1, t * 1.5), transform: [{ translateY: (1 - easeOut(t)) * M.wordRise }] };
  });
  const text = {
    fontFamily: FONTS.bold,
    fontSize: size,
    lineHeight: size * TEXT_LINE,
    letterSpacing: spacing,
    color: word.accent ? sentence.accentColor : sentence.color,
  };
  return (
    // The number keeps the width it ends with, so the words after it don't move.
    // Its height is set: fitted into the shorter line, a "g" would lose its tail.
    <Animated.View style={[{ height: size * TEXT_LINE, marginTop: (lineHeight - size * TEXT_LINE) / 2 }, word.counts && { minWidth: word.width }, style]}>
      {word.counts && count !== null ? (
        <CountUp to={count} suffix={word.text.replace(/^\d+/, '')} clock={clock} style={text} />
      ) : (
        <Text allowFontScaling={false} style={[styles.word, text]}>
          {word.text}
        </Text>
      )}
    </Animated.View>
  );
}

interface CountUpProps {
  to: number;
  suffix: string;
  clock: SharedValue<number>;
  style: object;
}

function CountUp({ to, suffix, clock, style }: CountUpProps) {
  const [n, setN] = useState(() => Math.round(to * climb(between(clock.get(), 0, M.drawMs))));
  useAnimatedReaction(
    () => Math.round(to * climb(between(clock.get(), 0, M.drawMs))),
    (now, before) => {
      if (now !== before) scheduleOnRN(setN, now);
    }
  );
  return (
    <Text allowFontScaling={false} style={[styles.word, style]}>
      {n}
      {suffix}
    </Text>
  );
}

function Tag({ tag, scale, from, to, clock }: { tag: PlacedTag; scale: number; from: number; to: number; clock: SharedValue<number> }) {
  // It appears when the line reaches its point.
  const at = useMemo(() => {
    let ms = 0;
    while (ms < M.drawMs && from + (to - from) * climb(ms / M.drawMs) < tag.x) ms += 25;
    return ms;
  }, [tag, from, to]);
  const style = useAnimatedStyle(() => {
    const t = between(clock.get(), at, M.tagMs);
    return { opacity: Math.min(1, t * 2), transform: [{ translateY: (1 - easeOut(t)) * M.tagRise }] };
  });
  const knot = 8 * scale;
  return (
    <>
      <Animated.View
        style={[styles.knot, { left: tag.x - knot / 2, top: tag.y - knot / 2, width: knot, height: knot, borderRadius: knot / 2 }, style]}
        pointerEvents="none"
      />
      <Animated.View style={[styles.tag, { left: tag.left, top: tag.top, width: tag.width, height: tag.height, borderRadius: 4 * scale }, style]}>
        <Text allowFontScaling={false} numberOfLines={1} style={[styles.tagText, { fontSize: tag.size }]}>
          {tag.label}
        </Text>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  opener: {
    overflow: 'hidden',
  },
  exit: {
    position: 'absolute',
    left: 0,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  word: {
    includeFontPadding: false,
  },
  head: {
    position: 'absolute',
    left: 0,
    top: 0,
    backgroundColor: COLORS.white,
  },
  ring: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: COLORS.white,
  },
  start: {
    position: 'absolute',
    overflow: 'hidden',
  },
  startTouch: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  under: {
    position: 'absolute',
    textAlign: 'center',
    fontFamily: FONTS.bold,
    color: COLORS.white,
  },
  knot: {
    position: 'absolute',
    backgroundColor: COLORS.black,
  },
  tag: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.black,
  },
  tagText: {
    fontFamily: FONTS.bold,
    color: COLORS.white,
    includeFontPadding: false,
  },
});
