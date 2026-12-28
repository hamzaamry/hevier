import { Image, StyleSheet, View } from 'react-native';

import { Caps, Move, STAGE_WIDTH, UP, useStage } from '@/components/after-workout/Stage';
import { poster as shared } from '@/components/after-workout/styles';
import { stillUri } from '@/components/exercises/ExerciseThumb';
import { FIRSTS_SHOWN } from '@/constants/recap';
import { POSTER_COLORS as C } from '@/constants/theme';
import { fitSize } from '@/lib/afterWorkout/text';
import { mediaIdFor } from '@/lib/domain/drawings';
import { pictureGrid } from '@/lib/recap/layout';
import { firstsText } from '@/lib/recap/text';
import { mediaUri } from '@/lib/workoutMedia';
import { useDrawings } from '@/stores/drawings';
import { EDGE, HEAD } from './styles';
import type { RecapPageProps } from './types';
import { Words, WORDS_LINE, wordsSize } from './Words';

const WORDS_WIDTH = 186; // beside the number
const FOOT = 3 * WORDS_LINE + 2 * EDGE;

// The exercises never done before this month, one after the other.
export function FirstTimes({ page }: RecapPageProps<'firsts'>) {
  const { h, top, bottom } = useStage();
  const drawings = useDrawings();
  const pictures = page.exercises
    .map((e) => {
      if (e.media) return e.media.kind === 'photo' ? mediaUri(e.media.file) : null;
      return e.catalogueId ? stillUri(mediaIdFor(e.catalogueId, drawings)) : null;
    })
    .filter((uri) => uri !== null)
    .slice(0, FIRSTS_SHOWN);
  const lines = firstsText(page);
  const count = String(page.exercises.length);
  const room = h - top - HEAD - FOOT - bottom - 16;
  const { across, size } = pictureGrid(pictures.length, STAGE_WIDTH, room);
  return (
    <View style={[shared.fill, { backgroundColor: C.paper }]}>
      <View style={[styles.pictures, { top: top + HEAD, height: room, paddingHorizontal: (STAGE_WIDTH - across * size) / 2 }]}>
        {pictures.map((uri, i) => (
          <Move key={i} by={UP} ms={450} delay={300 + i * 70} style={[styles.picture, { width: size, height: size }]}>
            <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="contain" />
          </Move>
        ))}
      </View>
      <View style={[styles.foot, { height: FOOT + bottom, paddingBottom: bottom }]}>
        <Caps size={fitSize(count, 122, 144)} color={C.paper}>
          {count}
        </Caps>
        <View style={styles.words}>
          {lines.map((line) => (
            <Words key={line} color={C.paper} size={wordsSize(lines, WORDS_WIDTH)}>
              {line}
            </Words>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pictures: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignContent: 'center',
    justifyContent: 'center',
  },
  picture: {
    padding: 4,
  },
  foot: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 18,
    backgroundColor: C.blue,
  },
  words: {
    flex: 1,
  },
});
