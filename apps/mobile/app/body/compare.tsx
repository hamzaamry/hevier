import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Columns } from 'phosphor-react-native/src/icons/Columns';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChangeTable } from '@/components/measures/ChangeTable';
import { CompareLine, CompareSideBySide } from '@/components/measures/ComparePhotos';
import { PhotoDateSheet } from '@/components/measures/PhotoDateSheet';
import { PhotoShade } from '@/components/measures/PhotoPane';
import { PosePills } from '@/components/measures/PosePills';
import { EmptyState } from '@/components/ui/EmptyState';
import { InnerHeader } from '@/components/ui/InnerHeader';
import { Screen } from '@/components/ui/Screen';
import { COMPARE_NEAR_DAYS, PROGRESS_CAMERA } from '@/constants/body';
import { POSE_LABELS } from '@/constants/labels';
import { HIT_SLOPS, LAYOUT, SPACE } from '@/constants/layout';
import { BODY_PAGE_SIZES, ICON_SIZES, INNER_HEADER_SIZES, SHEET_CORNER } from '@/constants/sizes';
import { COLORS, TYPE } from '@/constants/theme';
import { getWorkoutSessions } from '@/db/sessions/sessions';
import { useBodyLog } from '@/hooks/useBodyLog';
import { dayKey } from '@/lib/date';
import { measureUnit } from '@/lib/domain/measures';
import { shortDate } from '@/lib/format/date';
import { elapsedLabel } from '@/lib/format/duration';
import { changeRow, entryNear, photosOf, timeApart, trainingBetween } from '@/lib/stats/bodyStats';
import { useAppUnit } from '@/stores/weightUnits';
import type { BodyLog, CompareView, Pose, ProgressPhoto } from '@/types/body';
import type { WorkoutSession } from '@/types/workout';

// Two photos of a side under a line, and what changed between them. Opens on the photo it came from.
export default function CompareScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { log } = useBodyLog();
  const [view, setView] = useState<CompareView>('line');
  const [picked, setPicked] = useState<Pose | null>(null);
  const pose = picked ?? log?.photos.find((p) => p.id === id)?.pose ?? 'front';
  const photos = log ? photosOf(log.photos, pose) : [];
  const two = photos.length > 1;
  const pills = <PosePills pose={pose} onPose={setPicked} style={two && view === 'line' ? styles.pillsOver : styles.pills} />;

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      {log && two && <Comparison key={pose} log={log} photos={photos} open={id} view={view} pills={pills} />}
      {log && !two && (
        <View style={[styles.none, { paddingTop: insets.top + INNER_HEADER_SIZES.sideHeight }]}>
          <EmptyState message={`Take ${photos.length === 0 ? 'two' : 'one more'} ${POSE_LABELS[pose].toLowerCase()} ${photos.length === 0 ? 'photos' : 'photo'} to compare.`} />
          {pills}
        </View>
      )}
      <View style={styles.bar}>
        {two && view === 'line' && <PhotoShade width={width} height={BODY_PAGE_SIZES.photoShadeBar} />}
        <InnerHeader
          clear
          title="Compare"
          right={
            <Pressable
              style={styles.toggle}
              onPress={() => setView(view === 'line' ? 'side' : 'line')}
              hitSlop={HIT_SLOPS.xl}
              accessibilityRole="switch"
              accessibilityLabel="Side by side"
              accessibilityState={{ checked: view === 'side' }}>
              <Columns size={ICON_SIZES.lg} color={view === 'side' ? COLORS.primary : COLORS.text} />
            </Pressable>
          }
        />
      </View>
    </Screen>
  );
}

function Comparison({ log, photos, open, view, pills }: { log: BodyLog; photos: ProgressPhoto[]; open?: string; view: CompareView; pills: ReactNode }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const appUnit = useAppUnit();
  const [ids, setIds] = useState(() => {
    const older = photos[photos.length - 1].id;
    return { older, newer: photos.find((p) => p.id === open && p.id !== older)?.id ?? photos[0].id };
  });
  const [choosing, setChoosing] = useState<'older' | 'newer' | null>(null);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);

  useEffect(() => {
    getWorkoutSessions()
      .then(setSessions)
      .catch((e) => console.warn('[compare] workouts load failed', e));
  }, []);

  const older = photos.find((p) => p.id === ids.older) ?? photos[photos.length - 1];
  const newer = photos.find((p) => p.id === ids.newer) ?? photos[0];
  const training = trainingBetween(sessions, older.takenAt, newer.takenAt);
  const valueAt = (photo: ProgressPhoto, kind: BodyLog['tracked'][number]) =>
    entryNear(log.entries[kind], dayKey(new Date(photo.takenAt)), COMPARE_NEAR_DAYS)?.value ?? null;

  // The older one always goes on the left, whichever date was changed.
  function pick(id: string) {
    if (!choosing) return; // a second tap while the sheet closes
    const two = [id, choosing === 'older' ? newer.id : older.id];
    const [first, second] = photos.filter((p) => two.includes(p.id));
    setIds({ older: second.id, newer: first.id });
    setChoosing(null);
  }

  const bar = insets.top + INNER_HEADER_SIZES.sideHeight;
  return (
    <ScrollView contentContainerStyle={styles.content}>
      {view === 'line' ? (
        // From the top of the screen, behind the bar.
        <CompareLine older={older} newer={newer} height={width / PROGRESS_CAMERA.aspect + insets.top} />
      ) : (
        <View style={{ paddingTop: bar }}>
          <CompareSideBySide older={older} newer={newer} height={width / 2 / PROGRESS_CAMERA.aspect} />
        </View>
      )}
      {pills}
      <View style={styles.sheet}>
        <ChangeTable
          lead={timeApart(older.takenAt, newer.takenAt)}
          first={{ label: shortDate(new Date(older.takenAt)), onPress: () => setChoosing('older') }}
          now={{ label: shortDate(new Date(newer.takenAt)), onPress: () => setChoosing('newer') }}
          rows={log.tracked.map((kind) => changeRow(kind, valueAt(older, kind), valueAt(newer, kind), measureUnit(kind, appUnit))).filter((r) => r.first !== r.now || r.change !== '-')}
        />
        {training.workouts > 0 && (
          <Text style={styles.training}>
            <Text style={TYPE.bodySemibold}>
              {training.workouts} {training.workouts === 1 ? 'workout' : 'workouts'}
            </Text>{' '}
            in between, {elapsedLabel(training.durationSeconds)}
          </Text>
        )}
        <Text style={styles.help}>Measurements logged within a week of each photo.</Text>
      </View>
      <PhotoDateSheet
        visible={choosing !== null}
        photos={photos.filter((p) => p.id !== (choosing === 'older' ? newer.id : older.id))}
        selected={choosing === 'older' ? older.id : newer.id}
        onPick={pick}
        onDismiss={() => setChoosing(null)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
  },
  toggle: {
    marginRight: LAYOUT.screenMargin,
  },
  none: {
    paddingHorizontal: LAYOUT.screenMargin,
    gap: SPACE.lg,
  },
  // On the photo, just above the sheet that covers its end.
  pillsOver: {
    marginTop: -(BODY_PAGE_SIZES.posePill + SPACE.lg + SHEET_CORNER),
    marginBottom: SPACE.lg + SHEET_CORNER,
  },
  pills: {
    marginTop: SPACE.lg,
    marginBottom: SPACE.lg + SHEET_CORNER,
  },
  content: {
    flexGrow: 1,
  },
  sheet: {
    flexGrow: 1,
    marginTop: -SHEET_CORNER,
    paddingBottom: SPACE.xxxl,
    paddingHorizontal: LAYOUT.screenMargin,
    borderTopLeftRadius: SHEET_CORNER,
    borderTopRightRadius: SHEET_CORNER,
    backgroundColor: COLORS.background,
  },
  training: {
    marginTop: SPACE.lg,
    ...TYPE.body,
    color: COLORS.textSecondary,
  },
  help: {
    marginTop: SPACE.md,
    ...TYPE.caption,
    color: COLORS.textSecondary,
  },
});
