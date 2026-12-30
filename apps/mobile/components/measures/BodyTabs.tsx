import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { BODY_PAGE_TABS } from '@/constants/body';
import { BODY_PAGE_TAB_LABELS } from '@/constants/labels';
import { BODY_MOTION } from '@/constants/motion';
import { BODY_PAGE_SIZES as S } from '@/constants/sizes';
import { COLORS, STATS_COLORS, TYPE } from '@/constants/theme';
import type { BodyTabsProps } from './types';

// Scale, Tape, Photos, with what the day holds under each name, or when it was last logged.
export function BodyTabs({ tab, under, onPhoto, onTab }: BodyTabsProps) {
  const { width } = useWindowDimensions();
  const still = useReducedMotion();
  const each = width / BODY_PAGE_TABS.length;
  const at = BODY_PAGE_TABS.indexOf(tab);
  const place = useSharedValue(at);
  useEffect(() => {
    place.set(withTiming(at, { duration: still ? 0 : BODY_MOTION.fadeMs }));
  }, [at, still, place]);
  const line = useAnimatedStyle(() => ({ transform: [{ translateX: place.get() * each }] }));

  return (
    <View style={styles.tabs}>
      {BODY_PAGE_TABS.map((key) => (
        <Pressable key={key} style={styles.tab} onPress={() => onTab(key)} accessibilityRole="tab" accessibilityState={{ selected: key === tab }}>
          <Text style={[styles.name, (key === tab || onPhoto) && styles.on]}>{BODY_PAGE_TAB_LABELS[key]}</Text>
          <Text style={[styles.under, under[key]?.held && styles.held, ((under[key]?.held && key === tab) || onPhoto) && styles.on]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
            {under[key]?.text ?? ''}
          </Text>
        </Pressable>
      ))}
      <Animated.View style={[styles.line, { width: each }, line]} />
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    height: S.tabs,
    flexDirection: 'row',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    ...TYPE.small,
    color: STATS_COLORS.quiet,
  },
  under: {
    ...TYPE.body,
    color: STATS_COLORS.quiet,
  },
  held: {
    ...TYPE.bodySemibold,
    color: STATS_COLORS.quiet,
  },
  on: {
    color: COLORS.text,
  },
  line: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    height: S.tabLine,
    backgroundColor: COLORS.primary,
  },
});
