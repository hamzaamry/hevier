import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { SESSION_WORDS } from '@/constants/afterWorkout';
import { POSTER_COLORS as C } from '@/constants/theme';
import { fitSize } from '@/lib/afterWorkout/text';
import { PosterBody } from './PosterBody';
import { Caps, DROP, EASE, FROM_LEFT, FROM_RIGHT, Move, RISE, STAGE_WIDTH, useStage } from './Stage';
import type { PosterProps } from './types';

// The cover only a great session gets: "BEST UPPER EVER" (the most volume of its kind) or
// "HUGE UPPER DAY" (records on several lifts), in blue flames.

const FLAMES = {
  back: 'M-40 800 L-40 500 C-82 290 38 235 -9 43 C60 137 125 316 70 476 C28 298 149 245 103 61 C171 151 235 323 180 498 C138 291 245 236 199 45 C267 138 345 317 290 473 C248 267 372 204 326 -13 C394 93 455 296 400 471 L400 800Z',
  middle: 'M-40 800 L-40 590 C-73 418 31 374 -6 222 C49 297 92 438 48 574 C15 412 119 366 82 208 C137 285 180 433 136 560 C103 455 209 423 172 311 C227 365 268 470 224 576 C191 432 279 392 242 254 C297 322 356 450 312 563 C279 348 381 282 344 55 C398 166 444 378 400 569 L400 800Z',
  front: 'M-40 800 L-40 670 C-73 568 5 546 -32 469 C22 506 92 578 48 660 C15 566 111 543 74 464 C128 503 180 577 136 653 C103 536 211 503 174 391 C229 446 268 550 224 657 C191 550 296 523 259 426 C313 473 356 563 312 646 C279 560 385 535 348 449 C403 491 444 571 400 669 L400 800Z',
};

// The drawn layers sway and stretch instead of changing shape: a moving picture costs
// the phone nothing, redrawing one 60 times a second does.
const sway = (x: number, stretch: number) => ({
  '0%': { transform: [{ translateX: -x }, { scaleY: 1 }] },
  '35%': { transform: [{ translateX: x * 0.6 }, { scaleY: stretch }] },
  '65%': { transform: [{ translateX: -x * 0.4 }, { scaleY: 1.02 }] },
  '100%': { transform: [{ translateX: x }, { scaleY: stretch * 0.98 }] },
});
const SWAY = { back: sway(9, 1.09), middle: sway(-13, 1.12), front: sway(16, 1.16) };

function Fire({ layer, color, ms }: { layer: keyof typeof FLAMES; color: string; ms: number }) {
  const { h } = useStage();
  return (
    <Move by={SWAY[layer]} ms={ms} ease="ease-in-out" loop="back-and-forth" style={[styles.fire, { height: h }]}>
      <Svg width={STAGE_WIDTH + 60} height={h} viewBox="0 0 360 760" preserveAspectRatio="none">
        <Path d={FLAMES[layer]} fill={color} />
      </Svg>
    </Move>
  );
}

export function Flames({ poster, side, lit }: PosterProps<'flames'>) {
  const { h, top, bottom } = useStage();
  const word = poster.kind === 'other' ? 'RECORD' : SESSION_WORDS[poster.kind]; // "HUGE RECORD DAY"
  const [first, last] = poster.best ? ['BEST', 'EVER'] : ['HUGE', 'DAY'];
  const wordSize = fitSize(word, 326, 132);
  return (
    <View style={styles.fill}>
      <Move by={RISE} ms={700} delay={100} style={StyleSheet.absoluteFill}>
        <Fire layer="back" color={C.deep} ms={1500} />
        <Fire layer="middle" color={C.blue} ms={1100} />
      </Move>
      <Move by={DROP} ms={500} delay={350} ease={EASE.out} style={[styles.line, { top: top + 40 }]}>
        <Caps size={fitSize(first, 316, 192)} color={C.paper}>
          {first}
        </Caps>
      </Move>
      <PosterBody side={side} width={318} centerX={180} top={top + 112} lit={lit} litColor={C.paper} />
      <Move by={RISE} ms={700} delay={100} style={StyleSheet.absoluteFill}>
        <Fire layer="front" color={C.pale} ms={850} />
      </Move>
      <Move by={FROM_LEFT} ms={400} delay={700} style={[styles.line, { top: h - bottom - 26 - 73 - 14 - wordSize * 0.7 }]}>
        <Caps size={wordSize} color={C.ink}>
          {word}
        </Caps>
      </Move>
      <Move by={FROM_RIGHT} ms={400} delay={850} style={[styles.line, { top: h - bottom - 26 - 73 }]}>
        <Caps size={104} color={C.blue}>
          {last}
        </Caps>
      </Move>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
    backgroundColor: C.ink,
  },
  fire: {
    position: 'absolute',
    left: -30,
    bottom: 0,
    transformOrigin: 'bottom',
  },
  line: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
});
