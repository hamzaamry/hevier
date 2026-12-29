import { useCallback, useEffect, useMemo } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { usePathname } from 'expo-router';
import { useTabTrigger } from 'expo-router/ui';
import * as Haptics from 'expo-haptics';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import { Barbell } from 'phosphor-react-native/src/icons/Barbell';
import { House } from 'phosphor-react-native/src/icons/House';
import { User } from 'phosphor-react-native/src/icons/User';

import { Glass } from './Glass';
import { WorkoutPill } from './WorkoutPill';
import { TAB_LABELS } from '@/constants/labels';
import { RADIUS, SPACE } from '@/constants/layout';
import { TAB_BAR_MOTION } from '@/constants/motion';
import { TAB_BAR_SIZES } from '@/constants/sizes';
import { COLORS, TYPE, withAlpha } from '@/constants/theme';
import { useTabBarBottom } from '@/hooks/useTabBarSpace';
import { openTabBar, useTabBarAway, useTabBarOverWhite, useTabBarShrunk } from '@/stores/tabBarStore';
import type { GlassTabBarProps, TabButtonProps, TabFaceProps } from './types';

const TABS = [
  { name: 'index', Icon: House },
  { name: 'workout', Icon: Barbell },
  { name: 'profile', Icon: User },
] as const;

const { height: HEIGHT, width: WIDTH, inset: INSET, swell: SWELL } = TAB_BAR_SIZES;
const TAB_WIDTH = (WIDTH - 2 * INSET) / TABS.length;
// The lens this close to a tab's middle covers its whole icon.
const COVERED_SLACK = (TAB_WIDTH - TAB_BAR_SIZES.icon) / 2;

function lerp(from: number, to: number, t: number) {
  'worklet';
  return from + (to - from) * t;
}

// The floating tab bar. A piece of blue glass (the lens) marks the open tab: it stretches
// over to a tapped one, or follows a finger sliding along the bar. Icons are filled only
// where it covers them. Scrolling down shrinks the bar to the open tab's icon.
export function GlassTabBar({ page }: GlassTabBarProps) {
  const { getTrigger, switchTab } = useTabTrigger({ name: TABS[0].name });
  const selected = Math.max(0, TABS.findIndex((t) => getTrigger(t.name)?.isFocused));
  const shrunk = useTabBarShrunk();
  const overWhite = useTabBarOverWhite();
  const away = useTabBarAway();
  const bottom = useTabBarBottom();
  const { width: screen } = useWindowDimensions();

  const left = useSharedValue(INSET + selected * TAB_WIDTH);
  const right = useSharedValue(INSET + (selected + 1) * TAB_WIDTH);
  const held = useSharedValue(0); // 1 while a finger slides the lens
  const small = useSharedValue(0); // 1 when shrunk
  const near = useSharedValue(selected); // the tab the lens is on, or heading to
  const hop0 = useSharedValue(0);
  const hop1 = useSharedValue(0);
  const hop2 = useSharedValue(0);
  const hops = useMemo(() => [hop0, hop1, hop2], [hop0, hop1, hop2]);

  // The side facing the new tab leaves first and the other catches up: that is the stretch.
  // Decided on the UI thread, where moves run in order: read from JS, `near` can be a tap behind.
  const moveLens = useCallback(
    (index: number) =>
      scheduleOnUI(() => {
        'worklet';
        if (index === near.get()) return;
        const { lead, trail, hop, hopDelayMs, hopMs } = TAB_BAR_MOTION;
        const goingRight = index > near.get();
        near.set(index);
        left.set(withSpring(INSET + index * TAB_WIDTH, goingRight ? trail : lead));
        right.set(withSpring(INSET + (index + 1) * TAB_WIDTH, goingRight ? lead : trail));
        hops[index].set(withDelay(hopDelayMs, withSequence(withTiming(1, { duration: hopMs }), withSpring(0, hop))));
      }),
    [near, left, right, hops]
  );
  // For a tab opened any other way: back, or a link from another page.
  useEffect(() => {
    moveLens(selected);
  }, [selected, moveLens]);
  // A new page starts with the bar open, or a page too short to scroll could never open it.
  const path = usePathname();
  useEffect(openTabBar, [path]);

  useEffect(() => {
    small.set(withSpring(shrunk ? 1 : 0, TAB_BAR_MOTION.shrink));
  }, [shrunk, small]);

  const gone = useSharedValue(0);
  useEffect(() => {
    gone.set(withTiming(away ? 1 : 0, { duration: TAB_BAR_MOTION.awayMs }));
  }, [away, gone]);

  const landed = useCallback((index: number) => switchTab(TABS[index].name, {}), [switchTab]);

  const slide = useMemo(
    () =>
      Gesture.Pan()
        .enabled(!shrunk)
        .activeOffsetX([-TAB_BAR_MOTION.slideSlack, TAB_BAR_MOTION.slideSlack])
        .onStart(() => {
          held.set(withSpring(1, TAB_BAR_MOTION.swell));
        })
        .onUpdate((e) => {
          const middle = Math.min(WIDTH - INSET - TAB_WIDTH / 2, Math.max(INSET + TAB_WIDTH / 2, e.x));
          left.set(withSpring(middle - TAB_WIDTH / 2, TAB_BAR_MOTION.follow));
          right.set(withSpring(middle + TAB_WIDTH / 2, TAB_BAR_MOTION.follow));
          const index = Math.min(TABS.length - 1, Math.floor((middle - INSET) / TAB_WIDTH));
          if (index === near.get()) return;
          near.set(index);
          scheduleOnRN(tick);
        })
        .onFinalize((_e, success) => {
          held.set(withSpring(0, TAB_BAR_MOTION.swell));
          const index = success ? near.get() : selected;
          near.set(index);
          left.set(withSpring(INSET + index * TAB_WIDTH, TAB_BAR_MOTION.follow));
          right.set(withSpring(INSET + (index + 1) * TAB_WIDTH, TAB_BAR_MOTION.follow));
          if (success && index !== selected) scheduleOnRN(landed, index);
        }),
    [shrunk, selected, landed, near, held, left, right]
  );

  const barStyle = useAnimatedStyle(() => ({
    left: lerp((screen - WIDTH) / 2, SPACE.lg, small.get()),
    width: lerp(WIDTH, HEIGHT, small.get()),
    transform: [{ translateY: gone.get() * (HEIGHT + bottom) }],
  }));
  // The lens thins a little as it stretches, and swells past the bar while held.
  const lens = useDerivedValue(() => {
    const swell = held.get() * SWELL;
    const wide = right.get() - left.get();
    const stretch = Math.max(0, wide - TAB_WIDTH) * (1 - small.get());
    return {
      left: lerp(left.get(), INSET, small.get()) - swell,
      width: lerp(wide, HEIGHT - 2 * INSET, small.get()) + 2 * swell,
      top: INSET + Math.min(stretch * TAB_BAR_MOTION.thinning, INSET * 2) - swell,
    };
  });
  const lensStyle = useAnimatedStyle(() => {
    const { left: x, width, top } = lens.get();
    return { left: x, width, top, height: HEIGHT - 2 * top };
  });
  // Moves against the lens, so the filled icons stay in place while it clips them.
  const filledStyle = useAnimatedStyle(() => ({ left: -lens.get().left, top: -lens.get().top }));

  const faces = (filled: boolean) =>
    TABS.map(({ name, Icon }, i) => (
      <TabFace key={name} Icon={Icon} label={TAB_LABELS[name]} index={i} filled={filled} selected={i === selected} small={small} lens={lens} hop={hops[i]} />
    ));

  return (
    <>
      {!overWhite && <View style={[styles.fade, { height: bottom + HEIGHT + SPACE.xxl }]} pointerEvents="none" />}
      {/* Home shows the workout itself. */}
      <WorkoutPill page={page} small={small} hidden={selected === 0} />
      <GestureDetector gesture={slide}>
        <Animated.View style={[styles.bar, { bottom }, barStyle]}>
          <Glass page={page} />
          <View style={styles.faces} pointerEvents="none" importantForAccessibility="no-hide-descendants">
            {faces(false)}
          </View>
          <Animated.View style={[styles.lens, lensStyle]} pointerEvents="none" importantForAccessibility="no-hide-descendants">
            <Animated.View style={[styles.faces, filledStyle]}>{faces(true)}</Animated.View>
          </Animated.View>
          {shrunk ? (
            <Pressable style={styles.target} onPress={openTabBar} accessibilityRole="button" accessibilityLabel={`${TAB_LABELS[TABS[selected].name]}. ${TAB_LABELS.open}`} />
          ) : (
            TABS.map(({ name }, i) => (
              <TabButton key={name} name={name} index={i} selected={i === selected} onTouch={moveLens} />
            ))
          )}
        </Animated.View>
      </GestureDetector>
    </>
  );
}

// The router's press handler also brings the open tab back to its first page. It skips the switch
// when it thinks the tab is open, which is out of date while a page is still being built: two
// quick taps could lose the last one. So the switch is always asked for (a no-op if already there).
function TabButton({ name, index, selected, onTouch }: TabButtonProps) {
  const { triggerProps, switchTab } = useTabTrigger({ name });
  return (
    <Pressable
      style={[styles.target, { left: INSET + index * TAB_WIDTH, width: TAB_WIDTH }]}
      onPress={(e) => {
        onTouch(index);
        triggerProps.onPress?.(e);
        switchTab(name, {});
      }}
      accessibilityRole="tab"
      accessibilityLabel={TAB_LABELS[name]}
      accessibilityState={{ selected }}
    />
  );
}

// One tab's icon and name. Shrinking the bar slides the open tab's icon to its middle and fades the rest.
function TabFace({ Icon, label, index, filled, selected, small, lens, hop }: TabFaceProps) {
  const face = useAnimatedStyle(() => {
    // An outline icon fully under the lens would show around the filled one.
    const middle = lens.get().left + lens.get().width / 2;
    const covered = selected ? small.get() > 0.5 || Math.abs(middle - (INSET + (index + 0.5) * TAB_WIDTH)) < COVERED_SLACK : false;
    return {
      left: lerp(INSET + index * TAB_WIDTH, (HEIGHT - TAB_WIDTH) / 2, small.get()),
      opacity: selected ? (covered && !filled ? 0 : 1) : Math.max(0, 1 - small.get() * 2),
    };
  });
  const icon = useAnimatedStyle(() => {
    const h = hop.get();
    const { lift, turn } = TAB_BAR_MOTION.landings[index];
    return { transform: [{ translateY: small.get() * TAB_BAR_SIZES.shrunkDrop - h * lift }, { rotate: `${h * turn}deg` }] };
  });
  const name = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - small.get() * 2) }));
  return (
    <Animated.View style={[styles.face, face]}>
      <Animated.View style={icon}>
        <Icon size={TAB_BAR_SIZES.icon} color={COLORS.text} weight={filled ? 'fill' : 'bold'} />
      </Animated.View>
      <Animated.Text style={[styles.name, name]} numberOfLines={1} maxFontSizeMultiplier={1}>
        {label}
      </Animated.Text>
    </Animated.View>
  );
}

function tick() {
  Haptics.selectionAsync().catch(() => {});
}

const styles = StyleSheet.create({
  // The page darkens towards the bottom edge, so the bar reads over any content.
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    experimental_backgroundImage: `linear-gradient(transparent, ${withAlpha(COLORS.black, 0.72)})`,
  },
  bar: {
    position: 'absolute',
    height: HEIGHT,
  },
  lens: {
    position: 'absolute',
    overflow: 'hidden',
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.glassLens,
  },
  faces: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: WIDTH,
    height: HEIGHT,
  },
  face: {
    position: 'absolute',
    width: TAB_WIDTH,
    height: HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    ...TYPE.miniMedium,
    color: COLORS.text,
  },
  target: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: HEIGHT,
    height: HEIGHT,
  },
});
