import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View, type FlatList } from 'react-native';
import { Stack } from 'expo-router';
import Animated, { interpolate, useAnimatedRef, useAnimatedStyle, useScrollOffset } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { InnerHeader } from './InnerHeader';
import { RoundedSheet } from './RoundedSheet';
import { Screen } from './Screen';
import { LAYOUT, SPACE } from '@/constants/layout';
import { SHEET_CORNER } from '@/constants/sizes';
import { COLORS, STATS_COLORS } from '@/constants/theme';
import type { SheetPageProps } from './types';

// A page whose top sits on a still grey, with its details on a black sheet that slides up to the bar.
export function SheetPage<T>({ title, right, top, children, list }: SheetPageProps<T>) {
  const { width, height } = useWindowDimensions();
  const [bar, setBar] = useState(0);
  const [covered, setCovered] = useState(height / 2); // a guess until the top is measured
  const ref = useAnimatedRef<FlatList<T>>();
  const scrollY = useScrollOffset(ref);
  const black = useAnimatedStyle(() => ({ opacity: interpolate(scrollY.get(), [covered - SPACE.lg, covered], [0, 1], 'clamp') }));

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <Grey width={width} height={bar + covered + SHEET_CORNER} />
      <View onLayout={(e) => setBar(e.nativeEvent.layout.height)}>
        <Animated.View style={[styles.black, black]} />
        <InnerHeader title={title} right={right} clear />
      </View>
      <Animated.FlatList
        ref={ref}
        data={list?.data ?? []}
        keyExtractor={list?.keyExtractor}
        renderItem={list?.renderItem ?? null}
        ListHeaderComponent={
          <>
            <View style={styles.top} onLayout={(e) => setCovered(e.nativeEvent.layout.height)}>
              {top}
            </View>
            <RoundedSheet scrollY={scrollY} covered={covered} style={styles.sheet}>
              {children}
            </RoundedSheet>
          </>
        }
        ListFooterComponent={<View style={styles.end} />}
        ListFooterComponentStyle={styles.footer}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      />
    </Screen>
  );
}

// The still grey behind the top of a page.
export function Grey({ width, height }: { width: number; height: number }) {
  const [from, middle, to] = STATS_COLORS.top;
  return (
    <Svg style={styles.grey} width={width} height={height}>
      <Defs>
        <LinearGradient id="grey" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={from} />
          <Stop offset="0.45" stopColor={middle} />
          <Stop offset="1" stopColor={to} />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#grey)" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  grey: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  black: {
    ...StyleSheet.absoluteFill,
    backgroundColor: COLORS.background,
  },
  top: {
    paddingHorizontal: LAYOUT.screenMargin,
    paddingBottom: SPACE.xl,
  },
  sheet: {
    minHeight: SHEET_CORNER,
    paddingTop: SPACE.xl,
    paddingHorizontal: LAYOUT.screenMargin,
  },
  // The sheet goes on to the bottom of the screen, however short the page.
  content: {
    flexGrow: 1,
  },
  footer: {
    flexGrow: 1,
    backgroundColor: COLORS.background,
  },
  end: {
    height: SPACE.xxxl,
  },
});
