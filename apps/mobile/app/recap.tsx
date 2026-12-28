import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, StyleSheet, useWindowDimensions } from 'react-native';
import { BarlowCondensed_300Light_Italic } from '@expo-google-fonts/barlow-condensed/300Light_Italic';
import { BarlowCondensed_900Black_Italic } from '@expo-google-fonts/barlow-condensed/900Black_Italic';
import { useFonts } from 'expo-font';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { RecapPlayer } from '@/components/recap/RecapPlayer';
import { PROFILE_TAB_SIZES } from '@/constants/sizes';
import { RECAP_MOTION } from '@/constants/motion';
import { COLORS } from '@/constants/theme';
import { getWorkoutCards } from '@/db/feed/cards';
import { getStatSets } from '@/db/stats/statSets';
import { recapMonth } from '@/lib/recap/month';
import { buildRecap } from '@/lib/recap/recap';
import type { RecapMonth, RecapPage } from '@/types/recap';

// The monthly recap, over Profile: the button's blue grows from where it was tapped
// (x, y, width, height), then the month plays.
export default function Recap() {
  const params = useLocalSearchParams<Record<'x' | 'y' | 'width' | 'height', string>>();
  const router = useRouter();
  const window = useWindowDimensions();
  const still = useReducedMotion();
  const [fontsLoaded, fontError] = useFonts({ BarlowCondensed_300Light_Italic, BarlowCondensed_900Black_Italic });
  const [show, setShow] = useState<{ pages: RecapPage[]; month: RecapMonth } | null>(null);
  const [grown, setGrown] = useState(still);
  const [closing, setClosing] = useState(false);
  // Kept: hiding the status bar changes them, and everything on the page would jump.
  const [insets] = useState(useSafeAreaInsets());

  const grow = useSharedValue(still ? 1 : 0);
  const shown = useSharedValue(1);
  useEffect(() => {
    if (still) return;
    grow.set(
      withTiming(1, { duration: RECAP_MOTION.growMs, easing: Easing.bezier(0.2, 0.8, 0.2, 1) }, (done) => {
        if (done) scheduleOnRN(setGrown, true);
      })
    );
  }, [still, grow]);

  // Leaves once: ✕, Android's back and Start can all be tapped while it fades.
  const leaving = useRef(false);
  const leave = useCallback(
    (then: () => void) => {
      if (leaving.current) return;
      leaving.current = true;
      setClosing(true);
      if (still) return then();
      shown.set(withTiming(0, { duration: RECAP_MOTION.fadeMs }, () => scheduleOnRN(then)));
    },
    [still, shown]
  );
  const close = useCallback(() => leave(() => router.back()), [leave, router]);
  const start = useCallback(() => leave(() => router.dismissTo('/workout')), [leave, router]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => sub.remove();
  }, [close]);

  useEffect(() => {
    let left = false;
    (async () => {
      const [cards, sets] = await Promise.all([getWorkoutCards(), getStatSets()]);
      if (left) return;
      const now = new Date();
      const month = recapMonth(cards.map((c) => c.startTime), now);
      if (!month) throw new Error('no month to tell');
      setShow({ pages: buildRecap({ cards, sets, month, now }), month });
    })().catch((e) => {
      console.warn('[recap] failed', e);
      if (!left) close();
    });
    return () => {
      left = true;
    };
  }, [close]);

  const from = {
    left: Number(params.x) || 0,
    top: Number(params.y) || 0,
    width: Number(params.width) || window.width,
    height: Number(params.height) || window.height,
  };
  const blue = useAnimatedStyle(() => {
    const t = grow.get();
    return {
      left: interpolate(t, [0, 1], [from.left, 0]),
      top: interpolate(t, [0, 1], [from.top, 0]),
      width: interpolate(t, [0, 1], [from.width, window.width]),
      height: interpolate(t, [0, 1], [from.height, window.height]),
      borderRadius: interpolate(t, [0, 1], [PROFILE_TAB_SIZES.pill / 2, 0]),
    };
  });
  const fading = useAnimatedStyle(() => ({ opacity: shown.get() }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, fading]}>
      <StatusBar style="light" hidden={grown && !closing} />
      <Animated.View style={[styles.blue, blue]} />
      {grown && show && (fontsLoaded || fontError) && (
        <SafeAreaInsetsContext.Provider value={insets}>
          <RecapPlayer {...show} onClose={close} onStart={start} />
        </SafeAreaInsetsContext.Provider>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  blue: {
    position: 'absolute',
    backgroundColor: COLORS.primary,
  },
});
