import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { POSTER_COLORS as C } from '@/constants/theme';
import { POSTER_MOTION } from '@/constants/motion';
import { posterSummary } from '@/lib/afterWorkout/summary';
import type { Poster } from '@/types/afterWorkout';
import { Cover } from './Cover';
import { End } from './End';
import { Flames } from './Flames';
import { InTheDark } from './InTheDark';
import { Lead } from './Lead';
import { Records } from './Records';
import { Ribbon } from './Ribbon';
import { Smash } from './Smash';
import { EASE, Move, Stage, STAGE_WIDTH, useStage } from './Stage';
import { StrongestDay } from './StrongestDay';
import { Tally } from './Tally';
import { Tonnage } from './Tonnage';
import type { PosterData, PosterPlayerProps } from './types';
import { YouVsYou } from './YouVsYou';

// Plays the posters one at a time: a tap goes on, a tap on the left third goes back.
export function PosterPlayer({ posters, data, onDone }: PosterPlayerProps) {
  const [index, setIndex] = useState(0);
  // The poster before stays under the new one while it slides over, then goes: its
  // moves would keep running unseen.
  const [under, setUnder] = useState<number | null>(null);
  useEffect(() => {
    if (under === null) return;
    const timer = setTimeout(() => setUnder(null), POSTER_MOTION.slideMs + 50);
    return () => clearTimeout(timer);
  }, [under]);

  const last = index === posters.length - 1;
  function go(to: number) {
    if (to < 0 || to >= posters.length) return;
    setUnder(index);
    setIndex(to);
  }
  const onPress = (e: GestureResponderEvent) => go(e.nativeEvent.locationX < STAGE_WIDTH / 3 ? index - 1 : index + 1);
  const shown = under === null || under === index ? [index] : [under, index];
  return (
    <Stage>
      {shown.map((i) => (
        <Slide key={i} still={i === under} read={posters[i].key === 'end'}>
          <PosterView poster={posters[i]} data={data} onDone={onDone} />
        </Slide>
      ))}
      {/* Over the poster, so where it was tapped is measured on the stage. Not on the last
          one, which has its own button. */}
      <Pressable
        style={last ? styles.backOnly : styles.taps}
        onPress={last ? () => go(index - 1) : onPress}
        accessibilityRole="button"
        accessibilityLabel={last ? 'Back' : posterSummary(posters[index], data.unit)}
        accessibilityHint={last ? undefined : 'Shows the next one'}
      />
      <Progress count={posters.length} index={index} />
    </Stage>
  );
}

// A screen reader hears the poster's summary (on the tap area), not every word drawn on it.
function Slide({ still, read, children }: { still: boolean; read: boolean; children: React.ReactNode }) {
  const { h } = useStage();
  const [by] = useState(() => ({ from: { transform: [{ translateY: h }] }, to: { transform: [{ translateY: 0 }] } }));
  return (
    <Move by={by} ms={POSTER_MOTION.slideMs} ease={EASE.inOut} style={[StyleSheet.absoluteFill, still ? styles.under : styles.over]}>
      <View style={StyleSheet.absoluteFill} importantForAccessibility={read && !still ? 'auto' : 'no-hide-descendants'}>
        {children}
      </View>
    </Move>
  );
}

function PosterView({ poster, data, onDone }: { poster: Poster; data: PosterData; onDone: () => void }) {
  switch (poster.key) {
    case 'smash':
      return <Smash poster={poster} {...data} />;
    case 'flames':
      return <Flames poster={poster} {...data} />;
    case 'cover':
      return <Cover poster={poster} {...data} />;
    case 'records':
      return <Records poster={poster} {...data} />;
    case 'youVsYou':
      return <YouVsYou poster={poster} {...data} />;
    case 'ribbon':
      return <Ribbon poster={poster} {...data} />;
    case 'dark':
      return <InTheDark poster={poster} {...data} />;
    case 'tally':
      return <Tally poster={poster} {...data} />;
    case 'tonnage':
      return <Tonnage poster={poster} {...data} />;
    case 'lead':
      return <Lead poster={poster} {...data} />;
    case 'strongestDay':
      return <StrongestDay poster={poster} {...data} />;
    case 'end':
      return <End poster={poster} {...data} onDone={onDone} />;
  }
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
  under: {
    zIndex: 0,
  },
  over: {
    zIndex: 1,
  },
  taps: {
    ...StyleSheet.absoluteFill,
    zIndex: 2,
  },
  backOnly: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: STAGE_WIDTH / 3,
    height: 300,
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
