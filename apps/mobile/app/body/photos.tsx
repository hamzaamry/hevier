import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';

import { Photo } from '@/components/measures/Photo';
import { EmptyState } from '@/components/ui/EmptyState';
import { HeaderTextButton, InnerHeader } from '@/components/ui/InnerHeader';
import { Screen } from '@/components/ui/Screen';
import { POSES, PROGRESS_CAMERA } from '@/constants/body';
import { POSE_LABELS } from '@/constants/labels';
import { LAYOUT } from '@/constants/layout';
import { BODY_SIZES } from '@/constants/sizes';
import { COLORS, TYPE } from '@/constants/theme';
import { useBodyLog } from '@/hooks/useBodyLog';
import { dateOfDayKey } from '@/lib/date';
import { measureLabel } from '@/lib/domain/measures';
import { shortDate } from '@/lib/format/date';
import { mediaUri } from '@/lib/workoutMedia';
import { comparablePose, entryNear, photoDays } from '@/lib/stats/bodyStats';
import { useAppUnit } from '@/stores/weightUnits';

// Every progress photo, a row per day: front, side and back always in the same column.
export default function PhotosScreen() {
  const router = useRouter();
  const unit = useAppUnit();
  const { log } = useBodyLog();
  const canCompare = log !== null && comparablePose(log.photos) !== undefined;

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <InnerHeader title="Photos" right={canCompare && <HeaderTextButton label="Compare" onPress={() => router.push('/body/compare')} />} />
      {log && (
        <FlatList
          data={photoDays(log.photos)}
          keyExtractor={(d) => d.day}
          ListEmptyComponent={<EmptyState message="No photos yet." />}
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
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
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
