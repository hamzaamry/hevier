import { createContext, useContext, useEffect, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, { cubicBezier, useReducedMotion, type CSSAnimationKeyframes } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { POSTER_FONT } from '@/constants/posterFont';
import { FONTS } from '@/constants/theme';
import { textWidth } from '@/lib/afterWorkout/text';
import type { CapsProps, CountUpProps, MoveProps, StageProps, StageSize, VerticalProps } from './types';

// What the after-workout posters are built from: the 360-wide stage, big capitals
// and the moves.

export const STAGE_WIDTH = 360;

const StageContext = createContext<StageSize>({ h: 760, top: 0, bottom: 0 });
export const useStage = () => useContext(StageContext);

// Fills the screen: everything inside is laid out 360 wide and scaled to the phone.
export function Stage({ children }: StageProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scale = width / STAGE_WIDTH;
  const h = height / scale;
  return (
    <StageContext.Provider value={{ h, top: insets.top / scale, bottom: insets.bottom / scale }}>
      <View style={[styles.stage, { height: h, transform: [{ scale }] }]}>{children}</View>
    </StageContext.Provider>
  );
}

// One line of capitals, exactly as tall as the letters (Android cuts the tops off
// text whose line height is smaller than its size, so the line keeps its own).
export function Caps({ children, size, color, light, style }: CapsProps) {
  const width = textWidth(children, size, light);
  return (
    <View style={[{ width, height: size * POSTER_FONT.capHeight }, style]}>
      <Text
        allowFontScaling={false}
        numberOfLines={1}
        ellipsizeMode="clip"
        style={{
          width: width + size,
          marginTop: -size * POSTER_FONT.capTop,
          height: size * POSTER_FONT.lineHeight,
          lineHeight: size * POSTER_FONT.lineHeight,
          includeFontPadding: false,
          fontFamily: light ? FONTS.posterLight : FONTS.poster,
          fontSize: size,
          letterSpacing: size * POSTER_FONT.spacing,
          color,
        }}>
        {children}
      </Text>
    </View>
  );
}

// The same line, reading downwards.
export function Vertical({ children, size, color }: VerticalProps) {
  const length = textWidth(children, size);
  const thick = size * POSTER_FONT.capHeight;
  return (
    <View style={{ width: thick, height: length }}>
      <Caps
        size={size}
        color={color}
        style={{ position: 'absolute', left: (thick - length) / 2, top: (length - thick) / 2, transform: [{ rotate: '90deg' }] }}>
        {children}
      </Caps>
    </View>
  );
}

export const EASE = {
  linear: 'linear' as const,
  out: cubicBezier(0.1, 0.9, 0.2, 1),
  inOut: cubicBezier(0.7, 0, 0.2, 1),
  overshoot: cubicBezier(0.2, 1.4, 0.4, 1),
};

// Plays keyframes once on mount (or for ever, with `loop`). The style passed is where it
// ends, so with animations off in the phone's settings the final picture shows.
export function Move({ by, ms, delay = 0, ease = EASE.out, loop, style, children }: MoveProps) {
  const still = useReducedMotion();
  return (
    <Animated.View
      style={[
        style,
        !still && {
          animationName: by as CSSAnimationKeyframes<ViewStyle>,
          animationDuration: ms,
          animationDelay: delay,
          animationTimingFunction: ease,
          animationFillMode: 'backwards',
          animationIterationCount: loop ? 'infinite' : 1,
          animationDirection: loop === 'back-and-forth' ? 'alternate' : 'normal',
        },
      ]}>
      {children}
    </Animated.View>
  );
}

export const UP = { from: { opacity: 0, transform: [{ translateY: 60 }] }, to: { opacity: 1, transform: [{ translateY: 0 }] } };
export const FROM_LEFT = { from: { transform: [{ translateX: -460 }] }, to: { transform: [{ translateX: 0 }] } };
export const FROM_RIGHT = { from: { transform: [{ translateX: 460 }] }, to: { transform: [{ translateX: 0 }] } };
export const DROP = { from: { transform: [{ translateY: -700 }] }, to: { transform: [{ translateY: 0 }] } };
export const RISE = { from: { transform: [{ translateY: 260 }] }, to: { transform: [{ translateY: 0 }] } };
export const POP = { from: { opacity: 0, transform: [{ scale: 0.1 }] }, to: { opacity: 1, transform: [{ scale: 1 }] } };

// A number climbing to `to`.
export function CountUp({ to, from = 0, ms, delay, linear, ...caps }: CountUpProps) {
  const still = useReducedMotion();
  const [n, setN] = useState(still ? to : from);
  useEffect(() => {
    if (still) return;
    const start = performance.now() + delay;
    let frame = 0;
    const tick = () => {
      const t = Math.min(1, Math.max(0, (performance.now() - start) / ms));
      setN(Math.round(from + (to - from) * (linear ? t : 1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, from, ms, delay, linear, still]);
  return <Caps {...caps}>{n.toLocaleString('en-US')}</Caps>;
}

// Runs `hit` at each of these moments after mount (the buzzes).
export function useBeats(moments: number[], hit: () => void) {
  const [beats] = useState(() => ({ moments, hit }));
  useEffect(() => {
    const timers = beats.moments.map((ms) => setTimeout(beats.hit, ms));
    return () => timers.forEach(clearTimeout);
  }, [beats]);
}

const styles = StyleSheet.create({
  stage: {
    width: STAGE_WIDTH,
    overflow: 'hidden',
    transformOrigin: 'top left',
  },
});
