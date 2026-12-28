import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import Animated, {
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { Reveal } from '@/components/home/Reveal';
import { HOME_MOTION, LAUNCH_MOTION } from '@/constants/motion';
import { COLORS, FONTS } from '@/constants/theme';
import { openerLayout } from '@/lib/home/layout';
import { homeShown } from '@/lib/home/opening';
import { climbPlan } from '@/lib/launch/climb';
import type { HillDate, Launch } from '@/types/launch';

const M = LAUNCH_MOTION;

// The logo, in the pixels of assets/images/splash-icon.png. Android shows it 288 dp wide in the
// middle of the screen (app.json), and this takes over from exactly there.
const DP = 288 / 1024;
const H_PATH =
  'M465 382.5V338C465 326 458 319 447 320C428 322 410 327 397 331C384 335 377.5 343 377.5 357V500C377.5 513 384 520 397 525C412 530 430 534 447 535C458 536 465 528 465 517V468C465 445 478 434 500 423.5L524 411C543 401 552 385 552.5 362V338C553 326 560 319 571 320C590 322 608 327 622 331C635 335 642 343 642 357V500C642 513 635 520 622 525C607 530 589 534 571 535C560 536 552 528 552 517V462';
const H = { x: 509.75, y: 427.5, stroke: 29, box: 300 };
const WORD = { x: 250, y: 580, width: 524, height: 144 };
// In the order they land: the big ones first.
const PLATES = [
  { x: 327, y: 432, height: 141, side: -1 },
  { x: 690.5, y: 432, height: 141, side: 1 },
  { x: 284.5, y: 433.5, height: 87, side: -1 },
  { x: 734.5, y: 433.5, height: 87, side: 1 },
] as const;
const PLATE_FROM = 190; // dp to the side

function part(now: number, from: number, ms: number) {
  'worklet';
  return Math.min(1, Math.max(0, (now - from) / ms));
}

function mix(from: number, to: number, t: number) {
  'worklet';
  return from + (to - from) * t;
}

// The value at a place between two of the list.
function pick(list: number[], at: number) {
  'worklet';
  const i = Math.min(list.length - 2, Math.floor(at));
  return mix(list[i], list[i + 1], at - i);
}

const inOut = Easing.inOut(Easing.cubic);
const pop = Easing.out(Easing.back(1.7));

interface ClimbProps {
  launch: Launch;
  onEnd: () => void;
}

// The launch screen: plates land on the logo, it turns into a ball, climbs out of the dark along
// the user's workouts and lands as Home's START. Drawn over Home, which is loading underneath.
export function Climb({ launch, onEnd }: ClimbProps) {
  const { opener, bluePlates, quick, now } = launch;
  const { width, height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const layout = useMemo(() => openerLayout({ width, height, insets: { top, bottom } }, opener), [width, height, top, bottom, opener]);
  const plan = useMemo(() => climbPlan(layout, opener, now, quick), [layout, opener, now, quick]);
  const { scale, start, line } = layout;
  const { track, stops, under, over, dates } = plan;

  // The moments of the clock.
  const gap = quick ? 0 : M.plateGapMs;
  const ballAt = M.plateAtMs + (PLATES.length - 1) * gap + M.plateFlyMs + (quick ? M.gatherQuickMs : M.gatherMs);
  const goAt = ballAt + M.restMs;
  const pushMs = quick ? M.pushQuickMs : M.pushMs;
  const pushAt = useMemo(() => pushMs.map((_, i) => pushMs.slice(0, i).reduce((a, b) => a + b, goAt)), [pushMs, goAt]);
  const landAt = pushMs.reduce((a, b) => a + b, goAt);
  const endAt = landAt + HOME_MOTION.ringMs;

  const clock = useSharedValue(0);
  const homeReady = useSharedValue(false);
  const skipped = useSharedValue(false);
  const [landed, setLanded] = useState(false);
  // Counts frames, not time, and waits for Home: a slow start pauses it and skips nothing.
  const ticking = useFrameCallback(({ timeSincePreviousFrame }) => {
    const next = clock.get() + Math.min(M.frameMaxMs, timeSincePreviousFrame ?? 0);
    const until = homeReady.get() ? endAt : skipped.get() ? landAt : goAt;
    clock.set(Math.min(until, next));
  }, false);
  useAnimatedReaction(
    () => (clock.get() >= endAt ? 2 : clock.get() > landAt ? 1 : 0),
    (step, before) => {
      if (step === before) return;
      if (step === 1) scheduleOnRN(setLanded, true);
      if (step === 2) scheduleOnRN(onEnd);
    }
  );
  // START tapped as it lands: nothing left over the next page.
  const path = usePathname();
  useEffect(() => {
    if (path !== '/') onEnd();
  }, [path, onEnd]);

  // Two frames after the word is there, everything has been drawn under Android's still logo.
  const begun = useRef(false);
  const begin = useCallback(() => {
    if (begun.current) return;
    begun.current = true;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        SplashScreen.setOptions({ duration: 0 });
        SplashScreen.hide();
        ticking.setActive(true);
      })
    );
  }, [ticking]);
  useEffect(() => {
    const go = () => homeReady.set(true);
    void homeShown.then(go);
    const timer = setTimeout(() => {
      begin(); // should the word never load
      go();
    }, M.homeMaxMs);
    return () => clearTimeout(timer);
  }, [homeReady, begin]);

  const skip = useCallback(() => {
    skipped.set(true);
    clock.set(Math.max(clock.get(), landAt));
  }, [skipped, clock, landAt]);

  const logo = useMemo(() => ({ x: width / 2 + (H.x - 512) * DP, y: height / 2 + (H.y - 512) * DP }), [width, height]);
  const last = track.xs.length - 1;

  // Where the ball is on the track.
  const at = useDerivedValue(() => {
    const ms = clock.get();
    for (let i = 0; i < pushMs.length; i++) {
      if (ms >= pushAt[i] + pushMs[i]) continue;
      const t = part(ms, pushAt[i], pushMs[i]);
      const settle = 1 - (1 - t) ** 2.4;
      const eased = quick ? mix(inOut(t), settle, 0.5) : i === pushMs.length - 1 ? settle : mix(t, inOut(t), 0.72);
      return mix(stops[i], stops[i + 1], eased);
    }
    return last;
  });
  const worldX = useDerivedValue(() => pick(track.xs, at.get()));
  // The ball goes from the logo's place to START's; the world moves behind it.
  const view = useDerivedValue(() => {
    const t = part(clock.get(), goAt, landAt - goAt);
    const x = mix(logo.x, start.x, inOut(t));
    const y = mix(logo.y, start.y, inOut(t)) + Math.sin(t * Math.PI) * 34 * scale;
    return { x, y, camX: worldX.get() - x, camY: pick(track.ys, at.get()) - y };
  });

  const cover = useAnimatedStyle(() => ({ opacity: 1 - part(clock.get(), landAt + M.coverAtMs, M.coverMs) }));
  const sky = useAnimatedStyle(() => ({ transform: [{ translateY: -view.get().camY }] }));
  const world = useAnimatedStyle(() => ({ transform: [{ translateX: -view.get().camX }, { translateY: -view.get().camY }] }));
  const underShown = useDerivedValue(() => worldX.get() - under.left);
  const overShown = useDerivedValue(() => worldX.get() - over.left);

  // A plate landing knocks the whole logo.
  const knock = useDerivedValue(() => {
    let x = 0;
    let turn = 0;
    PLATES.forEach(({ side }, i) => {
      const ms = clock.get() - (M.plateAtMs + i * gap + M.plateFlyMs);
      if (ms <= 0) return;
      const fade = Math.exp(-ms * 0.018);
      x -= side * 5 * fade * Math.cos(ms * 0.042);
      turn += side * 3 * fade * Math.cos(ms * 0.036);
    });
    return { x, turn };
  });
  const logoStyle = useAnimatedStyle(() => ({
    opacity: clock.get() < ballAt + 50 ? 1 : 0,
    transform: [{ translateX: knock.get().x }, { rotate: `${knock.get().turn}deg` }],
  }));
  // Stays behind when the ball leaves.
  const startX = track.xs[stops[0]] - logo.x;
  const startY = track.ys[stops[0]] - logo.y;
  const word = useAnimatedStyle(() => ({
    transform: [
      { translateX: startX - view.get().camX + knock.get().x },
      { translateY: startY - view.get().camY + Easing.out(Easing.cubic)(part(clock.get(), ballAt, 160)) * 34 },
      { rotate: `${knock.get().turn}deg` },
    ],
  }));

  const radius = start.size / 2;
  const ball = useAnimatedStyle(() => ({
    opacity: clock.get() > ballAt ? 1 : 0,
    transform: [{ translateX: view.get().x - radius }, { translateY: view.get().y - radius }, { scale: pop(part(clock.get(), ballAt, 180)) }],
  }));
  const mark = useAnimatedStyle(() => {
    const ms = clock.get();
    const rolled = (at.get() - stops[0]) / (last - stops[0]);
    return {
      opacity: ms > ballAt && ms < landAt ? 1 : 0,
      transform: [
        { translateX: view.get().x - logo.x },
        { translateY: view.get().y - logo.y },
        { rotate: `${rolled * (quick ? 360 : 720)}deg` },
        { scale: mix(1, 0.8 * scale, part(ms, ballAt, 120)) * (1 - part(ms, landAt - 160, 110)) },
      ],
    };
  });
  const label = useAnimatedStyle(() => ({ transform: [{ scale: pop(part(clock.get(), landAt - 100, 160)) }] }));
  const ring = useAnimatedStyle(() => {
    const t = part(clock.get(), landAt, HOME_MOTION.ringMs);
    return { opacity: t === 0 ? 0 : 1 - t, transform: [{ scale: 0.9 + Easing.out(Easing.cubic)(t) }] };
  });

  const hBox = { left: logo.x - (H.box / 2) * DP, top: logo.y - (H.box / 2) * DP, width: H.box * DP, height: H.box * DP };
  const circle = { width: start.size, height: start.size, borderRadius: radius };
  const middle = { x: width / 2, y: height / 2 };
  return (
    <Pressable
      style={StyleSheet.absoluteFill}
      onPressIn={skip}
      pointerEvents={landed ? 'none' : 'auto'}
      accessible={false}
      importantForAccessibility="no-hide-descendants">
      {/* Faded as one picture: layer by layer, the black under the blue would show through. */}
      <Animated.View needsOffscreenAlphaCompositing style={[StyleSheet.absoluteFill, styles.cover, { backgroundColor: layout.nextBackground }, cover]}>
        <Animated.View style={[styles.sky, { top: -height, height: height + layout.height, backgroundColor: layout.background }, sky]} />
        <Animated.View style={[styles.world, world]}>
          <View style={{ position: 'absolute', left: under.left, top: under.top }}>
            <Reveal axis="x" width={under.width} height={under.height} shown={underShown}>
              <Svg width={under.width} height={under.height}>
                <Path d={under.path} fill="none" stroke={COLORS.primary} strokeWidth={line.width} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </Reveal>
          </View>
          {/* Up to the end of the blue, where its fill stops. */}
          <View style={{ position: 'absolute', left: over.left, top: over.top }}>
            <Reveal axis="x" width={over.width} height={layout.height - over.top} shown={overShown}>
              <Svg width={over.width} height={layout.height - over.top}>
                <Path d={over.area} fill={line.fill} />
                <Path d={over.path} fill="none" stroke={line.color} strokeWidth={line.width} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </Reveal>
          </View>
          {dates.map((date) => (
            <DateOnHill key={date.label} date={date} size={36 * scale} at={at} />
          ))}
        </Animated.View>

        <Animated.View
          style={[
            styles.word,
            { left: middle.x + (WORD.x - 512) * DP, top: middle.y + (WORD.y - 512) * DP, transformOrigin: [WORD.width * DP * 0.5, (H.y - WORD.y) * DP, 0] },
            word,
          ]}>
          <Image source={require('@/assets/images/launch-word.png')} style={styles.wordImage} fadeDuration={0} onLoadEnd={begin} />
        </Animated.View>
        <Animated.View style={[styles.box, hBox, logoStyle]}>
          <Logo color={COLORS.white} />
          {PLATES.map((plate, i) => (
            <Plate key={plate.x} plate={plate} leaves={M.plateAtMs + i * gap} gathers={ballAt} blue={i < bluePlates} clock={clock} />
          ))}
        </Animated.View>

        <Animated.View style={[styles.ball, circle, { backgroundColor: start.color }, ball]}>
          <Animated.Text
            allowFontScaling={false}
            style={[{ fontFamily: FONTS.bold, fontSize: start.fontSize, letterSpacing: -0.02 * start.fontSize, color: start.textColor }, label]}>
            {start.label}
          </Animated.Text>
        </Animated.View>
        <Animated.View style={[styles.box, hBox, mark]}>
          <Logo color={start.textColor} />
        </Animated.View>
      </Animated.View>
      <Animated.View style={[styles.ring, circle, { left: start.x - radius, top: start.y - radius, borderColor: line.color }, ring]} />
    </Pressable>
  );
}

function Logo({ color }: { color: string }) {
  return (
    <Svg width={H.box * DP} height={H.box * DP} viewBox={`${H.x - H.box / 2} ${H.y - H.box / 2} ${H.box} ${H.box}`}>
      <Path d={H_PATH} fill="none" stroke={color} strokeWidth={H.stroke} strokeLinecap="round" />
    </Svg>
  );
}

interface PlateProps {
  plate: (typeof PLATES)[number];
  leaves: number; // the moments of the clock it sets off,
  gathers: number; // and goes into the ball
  blue: boolean;
  clock: SharedValue<number>;
}

function Plate({ plate, leaves, gathers, blue, clock }: PlateProps) {
  const { x, y, height, side } = plate;
  const style = useAnimatedStyle(() => {
    const ms = clock.get();
    const away = 1 - part(ms, leaves, M.plateFlyMs) ** 3;
    const gone = part(ms, gathers - 80, 130) ** 3;
    return {
      opacity: ms > leaves && gone < 1 ? 1 : 0,
      transform: [{ translateX: side * PLATE_FROM * away + (H.x - x) * DP * gone }, { scaleY: 1 - 0.4 * gone }],
    };
  });
  const size = { width: H.stroke * DP, height: height * DP, borderRadius: (H.stroke * DP) / 2 };
  const left = (x - H.x + H.box / 2) * DP - size.width / 2;
  const top = (y - H.y + H.box / 2) * DP - size.height / 2;
  return <Animated.View style={[styles.box, size, { left, top, backgroundColor: blue ? COLORS.primary : COLORS.white }, style]} />;
}

// Appears once the ball is past it.
function DateOnHill({ date, size, at }: { date: HillDate; size: number; at: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pop(part(at.get(), date.at + 7, 19)) }] }));
  return (
    <Animated.Text allowFontScaling={false} style={[styles.date, { left: date.x, top: date.y - size, fontSize: size, letterSpacing: -0.032 * size }, style]}>
      {date.label}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  cover: {
    overflow: 'hidden',
  },
  sky: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  world: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  word: {
    position: 'absolute',
  },
  wordImage: {
    width: WORD.width * DP,
    height: WORD.height * DP,
  },
  box: {
    position: 'absolute',
  },
  ball: {
    position: 'absolute',
    left: 0,
    top: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  date: {
    position: 'absolute',
    fontFamily: FONTS.bold,
    color: COLORS.white,
    transformOrigin: 'left bottom',
  },
  ring: {
    position: 'absolute',
    borderWidth: 1.5,
  },
});
