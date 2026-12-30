import { useEffect } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { POSES, PROGRESS_CAMERA } from '@/constants/body';
import { POSE_LABELS } from '@/constants/labels';
import { BORDER_WIDTHS, LAYOUT, RADIUS, SPACE } from '@/constants/layout';
import { BODY_MOTION as M } from '@/constants/motion';
import { BODY_PAGE_SIZES as S } from '@/constants/sizes';
import { COLORS, LINE_HEIGHTS, PHOTO_COLORS, TYPE } from '@/constants/theme';
import { photosByDay, photoView } from '@/lib/body/day';
import { shortDate } from '@/lib/format/date';
import { mediaUri } from '@/lib/workoutMedia';
import { PosePills } from './PosePills';
import type { PhotoBackProps, PhotoPaneProps, PhotoShadeProps } from './types';

// The side's photo of the day behind the whole top of the page. Today before the new one: the last, faded.
export function PhotoBack({ index, pose, day, today, pinned, held, width, height }: PhotoBackProps) {
  const { own, last, first } = photoView(index, pose, day, pinned);
  const shown = held ? first : (own ?? (day === today ? last : undefined));
  // The ones a step away are ready behind it, so sliding and holding never show an empty box.
  const all = photosByDay(index, pose, pinned);
  const at = all.findIndex((p) => p.id === (own ?? last)?.id);
  const near = [first, ...all.slice(Math.max(0, at - 1), at + 2), ...POSES.map((p) => photoView(index, p, day, pinned)).map((v) => v.own ?? v.last)];
  const ready = [...new Map(near.flatMap((p) => (p ? [[p.id, p]] : []))).values()];
  return (
    <View style={[styles.back, { width, height }]} pointerEvents="none">
      {ready.map((p) => (
        <Fading key={p.id} uri={mediaUri(p.file)} opacity={p.id !== shown?.id ? 0 : own || held ? 1 : PROGRESS_CAMERA.overlayOpacity} />
      ))}
      {shown && <PhotoShade width={width} height={height} bottom />}
    </View>
  );
}

function Fading({ uri, opacity }: { uri: string; opacity: number }) {
  const still = useReducedMotion();
  const now = useSharedValue(opacity);
  useEffect(() => {
    now.set(withTiming(opacity, { duration: still ? 0 : M.fadeMs }));
  }, [opacity, still, now]);
  const style = useAnimatedStyle(() => ({ opacity: now.get() }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" resizeMethod="resize" fadeDuration={0} />
    </Animated.View>
  );
}

// Darkens a photo under the bar, and under the buttons, so white text reads on a white wall.
export function PhotoShade({ width, height, bottom }: PhotoShadeProps) {
  return (
    <Svg style={StyleSheet.absoluteFill} width={width} height={height} pointerEvents="none">
      <Defs>
        <LinearGradient id="top" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={COLORS.black} stopOpacity="0.75" />
          <Stop offset="0.7" stopColor={COLORS.black} stopOpacity="0.65" />
          <Stop offset="1" stopColor={COLORS.black} stopOpacity="0" />
        </LinearGradient>
        <LinearGradient id="bottom" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={COLORS.black} stopOpacity="0" />
          <Stop offset="1" stopColor={COLORS.black} stopOpacity="0.6" />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={bottom ? S.photoShadeTop : S.photoShadeBar} fill="url(#top)" />
      {bottom && <Rect y={height - S.photoShadeBottom} width={width} height={S.photoShadeBottom} fill="url(#bottom)" />}
    </Svg>
  );
}

// Over the photo: what is missing, and the three sides. Tap the photo for all of it.
export function PhotoPane({ index, pose, day, today, pinned, held, onPose, onOpen }: PhotoPaneProps) {
  const { own, last } = photoView(index, pose, day, pinned);
  const side = POSE_LABELS[pose].toLowerCase();
  const none = photosByDay(index, pose, pinned).length === 0;
  const words = own || held ? null : day !== today ? `No ${side} photo this day` : last ? `Line up with ${shortDate(new Date(last.takenAt))}` : null;
  return (
    <View style={styles.pane}>
      <Pressable
        style={styles.photo}
        onPress={() => own && onOpen(own.id)}
        disabled={!own}
        accessibilityRole={own ? 'imagebutton' : undefined}
        accessibilityLabel={own ? `${POSE_LABELS[pose]} photo, ${shortDate(new Date(own.takenAt))}` : undefined}
        accessibilityHint={own ? 'Shows all of it' : undefined}>
        {none && day === today && (
          <View style={styles.frame}>
            <Text style={[styles.words, styles.inFrame]}>{'Front, side and back.\nSame light, same distance.'}</Text>
          </View>
        )}
        {words && <Text style={[styles.words, styles.low]}>{words}</Text>}
      </Pressable>
      <PosePills pose={pose} onPose={onPose} />
    </View>
  );
}

const styles = StyleSheet.create({
  back: {
    position: 'absolute',
    left: 0,
    top: 0,
    overflow: 'hidden',
  },
  pane: {
    flex: 1,
    paddingBottom: SPACE.lg,
  },
  photo: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  frame: {
    flexShrink: 1,
    height: S.photoFrame,
    aspectRatio: PROGRESS_CAMERA.aspect,
    borderWidth: BORDER_WIDTHS.thin,
    borderStyle: 'dashed',
    borderColor: COLORS.iconMuted,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  words: {
    paddingHorizontal: LAYOUT.screenMargin,
    textAlign: 'center',
    ...TYPE.callout,
    lineHeight: LINE_HEIGHTS.normal,
    textShadowColor: PHOTO_COLORS.button,
    textShadowRadius: 6,
  },
  inFrame: {
    paddingHorizontal: 0,
  },
  low: {
    position: 'absolute',
    bottom: SPACE.md,
  },
});
