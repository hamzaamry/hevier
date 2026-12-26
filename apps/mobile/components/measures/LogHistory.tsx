import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CaretRight } from 'phosphor-react-native/src/icons/CaretRight';

import { MEASURE_KINDS, POSES, PROGRESS_CAMERA } from '@/constants/body';
import { MEASURE_LABELS } from '@/constants/labels';
import { LAYOUT, RADIUS, SPACE } from '@/constants/layout';
import { BODY_SIZES, ICON_SIZES } from '@/constants/sizes';
import { COLORS, TYPE } from '@/constants/theme';
import { PRESSED_OPACITY } from '@/constants/ui';
import { measureLabel, measureUnit } from '@/lib/domain/measures';
import { shortDate } from '@/lib/format/date';
import { bodyLogs, rowIds } from '@/lib/stats/bodyStats';
import { mediaUri } from '@/lib/workoutMedia';
import { useAppUnit } from '@/stores/weightUnits';
import { Photo } from './Photo';
import type { BodyTabProps } from './types';

// One card per log, newest first, with everything it holds; a tap edits it.
export function LogHistory({ log }: BodyTabProps) {
  const router = useRouter();
  const appUnit = useAppUnit();
  return (
    <FlatList
      data={bodyLogs(log)}
      keyExtractor={(l) => rowIds(l)[0]}
      contentContainerStyle={styles.content}
      renderItem={({ item }) => (
        <Pressable
          style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          onPress={() => router.push({ pathname: '/body/log', params: { id: rowIds(item)[0] } })}
          accessibilityRole="button"
          accessibilityHint="Edits this log">
          <View style={styles.top}>
            <Text style={styles.date}>{shortDate(new Date(item.at))}</Text>
            {POSES.map((pose) => {
              const photo = item.photos[pose];
              return photo && <Photo key={pose} uri={mediaUri(photo.file)} thumbnail style={styles.photo} />;
            })}
            <CaretRight size={ICON_SIZES.sm} color={COLORS.textSecondary} />
          </View>
          <View style={styles.values}>
            {MEASURE_KINDS.map((kind) => {
              const entry = item.entries[kind];
              if (!entry) return null;
              return (
                <View key={kind} style={styles.value}>
                  <Text style={styles.name}>{MEASURE_LABELS[kind]}</Text>
                  <Text style={TYPE.smallMedium}>{measureLabel(entry.value, measureUnit(kind, appUnit))}</Text>
                </View>
              );
            })}
          </View>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    padding: LAYOUT.screenMargin,
    paddingBottom: SPACE.xxxl,
    gap: SPACE.sm,
  },
  card: {
    padding: SPACE.md,
    gap: SPACE.sm,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.surface,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
  },
  date: {
    flex: 1,
    ...TYPE.bodySemibold,
  },
  values: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: SPACE.sm,
  },
  value: {
    width: '46%',
    flexDirection: 'row',
    alignItems: 'center',
  },
  name: {
    flex: 1,
    ...TYPE.small,
    color: COLORS.textSecondary,
  },
  photo: {
    width: BODY_SIZES.logThumb,
    aspectRatio: PROGRESS_CAMERA.aspect,
    borderRadius: RADIUS.sm,
  },
});
