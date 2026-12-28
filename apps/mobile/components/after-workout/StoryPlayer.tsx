import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { POSTER_COLORS as C } from '@/constants/theme';
import { POSTER_MOTION } from '@/constants/motion';
import { AutoProgress, CloseButton } from './AutoPlay';
import { EASE, Move, Stage, STAGE_WIDTH, useStage } from './Stage';
import type { StoryPlayerProps } from './types';

// Full-screen pages shown one at a time: a tap goes on, a tap on the left third goes back.
// With `auto` they also go on by themselves; holding a finger down waits.
export function StoryPlayer({ count, page, label, readsLast, auto }: StoryPlayerProps) {
  const [index, setIndex] = useState(0);
  // The pages before stay under the new one while it slides over (several after quick
  // taps), then go: their moves would keep running unseen.
  const [under, setUnder] = useState<number[]>([]);
  useEffect(() => {
    if (under.length === 0) return;
    const timer = setTimeout(() => setUnder([]), POSTER_MOTION.slideMs + 50);
    return () => clearTimeout(timer);
  }, [under]);

  const [started, setStarted] = useState(false);
  const [held, setHeld] = useState(false);

  const last = index === count - 1;
  function go(to: number) {
    if (to < 0 || to >= count) return;
    setStarted(true);
    setUnder([...under.filter((i) => i !== to && i !== index), index]);
    setIndex(to);
  }
  const onPress = (e: GestureResponderEvent) => go(e.nativeEvent.locationX < STAGE_WIDTH / 3 ? index - 1 : index + 1);
  const shown = [...under, index];
  return (
    <Stage>
      <View style={StyleSheet.absoluteFill}>
        {shown.map((i, layer) => (
          <Slide key={i} first={!!auto && !started} layer={layer} still={i !== index} read={!!readsLast && i === count - 1}>
            {page(i)}
          </Slide>
        ))}
      </View>
      {/* Over the page, so where it was tapped is measured on the stage. Not on the last
          one, which has its own button. */}
      <Pressable
        style={last ? styles.backOnly : styles.taps}
        onPress={last ? () => go(index - 1) : onPress}
        {...(auto && { onPressIn: () => setHeld(true), onPressOut: () => setHeld(false), onLongPress: nothing })}
        accessibilityRole="button"
        accessibilityLabel={last ? 'Back' : label(index)}
        accessibilityHint={last ? undefined : 'Shows the next one'}
      />
      {auto ? (
        <>
          <AutoProgress count={count} index={index} ms={auto.ms} held={held} dark={auto.onDark(index)} onEnd={() => go(index + 1)} />
          {/* The clock stays, in the page's colour. */}
          <StatusBar style={auto.onDark(index) ? 'light' : 'dark'} />
          <CloseButton dark={auto.onDark(index)} onPress={auto.onClose} />
        </>
      ) : (
        <Progress count={count} index={index} />
      )}
    </Stage>
  );
}

// With a long press of its own, letting go after a hold isn't a tap.
const nothing = () => {};

// A screen reader hears the page's label (on the tap area), not every word drawn on it.
// The first page of a story that plays by itself is simply there: its colour already fills the screen.
function Slide({ first, layer, still, read, children }: { first: boolean; layer: number; still: boolean; read: boolean; children: ReactNode }) {
  const { h } = useStage();
  const [by] = useState(() => ({ from: { transform: [{ translateY: first ? 0 : h }] }, to: { transform: [{ translateY: 0 }] } }));
  return (
    <Move by={by} ms={POSTER_MOTION.slideMs} ease={EASE.inOut} style={[StyleSheet.absoluteFill, { zIndex: layer }]}>
      <View style={StyleSheet.absoluteFill} importantForAccessibility={read && !still ? 'auto' : 'no-hide-descendants'}>
        {children}
      </View>
    </Move>
  );
}

// How far along, as in stories. Black and white both, to show on any poster.
function Progress({ count, index }: { count: number; index: number }) {
  const { top } = useStage();
  return (
    <View style={[styles.progress, { top: top + 12 }]} pointerEvents="none">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.step, i <= index ? styles.stepOn : styles.stepOff]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  taps: {
    ...StyleSheet.absoluteFill,
    zIndex: 2,
  },
  backOnly: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: STAGE_WIDTH / 3,
    bottom: 140, // the last page's button is under it
    zIndex: 2,
  },
  progress: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    gap: 4,
    zIndex: 3,
  },
  step: {
    flex: 1,
    height: 5,
    borderWidth: 1,
    borderColor: C.ink,
  },
  stepOn: {
    backgroundColor: C.paper,
  },
  stepOff: {
    backgroundColor: 'rgba(128, 128, 128, 0.55)',
  },
});
