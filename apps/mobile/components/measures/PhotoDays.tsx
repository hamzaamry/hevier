import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { POSES, PROGRESS_CAMERA } from '@/constants/body';
import { POSE_LABELS } from '@/constants/labels';
import { LAYOUT, SPACE } from '@/constants/layout';
import { BODY_SIZES } from '@/constants/sizes';
import { COLORS, TYPE } from '@/constants/theme';
import { dateOfDayKey } from '@/lib/date';
import { measureLabel } from '@/lib/domain/measures';
import { shortDate } from '@/lib/format/date';
import { comparablePose, entryNear, photoDays } from '@/lib/stats/bodyStats';
import { mediaUri } from '@/lib/workoutMedia';
import { useAppUnit } from '@/stores/weightUnits';
import { Photo } from './Photo';
import type { BodyTabProps } from './types';

// Every progress photo, a row per day: front, side and back always in the same column.
export function PhotoDays({ log }: BodyTabProps) {
  const router = useRouter();
  const unit = useAppUnit();
  return (
    <FlatList
      data={photoDays(log.photos)}
      keyExtractor={(d) => d.day}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        comparablePose(log.photos) ? <Button label="Compare photos" onPress={() => router.push('/body/compare')} style={styles.compare} /> : null
      }
      ListEmptyComponent={<EmptyState message="No photos yet. Tap Log to add the first ones." />}
      renderItem={({ item }) => {
        const weight = entryNear(log.entries.weight, item.day);
        const date = shortDate(dateOfDayKey(item.day));
        return (
          <View>
            <View style={styles.header}>
              <Text style={TYPE.bodySemibold}>{date}</Text>
              {weight && <Text style={styles.weight}>{measureLabel(weight.value, unit)}</Text>}
            </View>
            <View style={styles.row}>
              {POSES.map((pose) => {
                const photo = item.photos[pose];
                if (!photo) return <View key={pose} style={styles.cell} />;
                return (
                  <Pressable
                    key={pose}
                    style={styles.cell}
                    onPress={() => router.push({ pathname: '/body/photo', params: { id: photo.id } })}
                    accessibilityLabel={`${POSE_LABELS[pose]}, ${date}`}>
                    <Photo uri={mediaUri(photo.file)} thumbnail style={StyleSheet.absoluteFill} />
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: SPACE.xxxl,
  },
  compare: {
    marginTop: LAYOUT.screenMargin,
    marginHorizontal: LAYOUT.screenMargin,
  },
  header: {
    height: BODY_SIZES.tableRow,
    paddingHorizontal: LAYOUT.screenMargin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  weight: {
    ...TYPE.body,
    color: COLORS.textSecondary,
  },
  row: {
    flexDirection: 'row',
    gap: BODY_SIZES.gap,
  },
  cell: {
    flex: 1,
    aspectRatio: PROGRESS_CAMERA.aspect,
  },
});
