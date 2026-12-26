import { FlatList, Pressable, StyleSheet, Text } from 'react-native';

import { POSES, PROGRESS_CAMERA } from '@/constants/body';
import { POSE_LABELS } from '@/constants/labels';
import { COLORS, TYPE } from '@/constants/theme';
import { LAYOUT, SPACE } from '@/constants/layout';
import { BODY_SIZES } from '@/constants/sizes';
import { shortDate } from '@/lib/format/date';
import { mediaUri } from '@/lib/workoutMedia';
import { Photo } from './Photo';
import type { PhotoStripProps } from './types';

// One photo a day, edge to edge, newest first: the front, else the side or back.
export function PhotoStrip({ days, onOpen }: PhotoStripProps) {
  return (
    <FlatList
      horizontal
      style={styles.strip}
      data={days}
      keyExtractor={(d) => d.day}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
      renderItem={({ item }) => {
        const photo = POSES.map((pose) => item.photos[pose]).find((p) => p);
        if (!photo) return null;
        const date = shortDate(new Date(photo.takenAt));
        return (
          <Pressable style={styles.day} onPress={() => onOpen(photo)} accessibilityLabel={`${POSE_LABELS[photo.pose]}, ${date}`}>
            <Photo uri={mediaUri(photo.file)} thumbnail style={styles.photo} />
            <Text style={styles.date}>{date}</Text>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  strip: {
    marginHorizontal: -LAYOUT.screenMargin,
  },
  content: {
    gap: BODY_SIZES.gap,
  },
  day: {
    width: BODY_SIZES.stripPhoto,
  },
  photo: {
    width: BODY_SIZES.stripPhoto,
    aspectRatio: PROGRESS_CAMERA.aspect,
  },
  date: {
    marginTop: SPACE.sm,
    marginLeft: SPACE.sm,
    ...TYPE.caption,
    color: COLORS.textSecondary,
  },
});
