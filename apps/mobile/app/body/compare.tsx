import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { Columns } from 'phosphor-react-native/src/icons/Columns';

import { ChangeTable } from '@/components/measures/ChangeTable';
import { CompareLine, CompareSideBySide } from '@/components/measures/ComparePhotos';
import { PhotoDateSheet } from '@/components/measures/PhotoDateSheet';
import { SectionTitle } from '@/components/measures/SectionTitle';
import { EmptyState } from '@/components/ui/EmptyState';
import { InnerHeader } from '@/components/ui/InnerHeader';
import { Screen } from '@/components/ui/Screen';
import { Stat } from '@/components/ui/Stat';
import { Tabs } from '@/components/ui/Tabs';
import { COMPARE_NEAR_DAYS, POSES } from '@/constants/body';
import { POSE_LABELS } from '@/constants/labels';
import { HIT_SLOPS, LAYOUT, SPACE } from '@/constants/layout';
import { ICON_SIZES } from '@/constants/sizes';
import { COLORS, TYPE } from '@/constants/theme';
import { getWorkoutSessions } from '@/db/sessions/sessions';
import { useBodyLog } from '@/hooks/useBodyLog';
import { dayKey } from '@/lib/date';
import { measureUnit } from '@/lib/domain/measures';
import { shortDate } from '@/lib/format/date';
import { elapsedLabel } from '@/lib/format/duration';
import { volumeLabel } from '@/lib/format/weight';
import { changeRow, comparablePose, entryNear, photosOf, timeApart, trainingBetween } from '@/lib/stats/bodyStats';
import { useAppUnit } from '@/stores/weightUnits';
import type { BodyLog, CompareView, Pose, ProgressPhoto } from '@/types/body';
import type { WorkoutSession } from '@/types/workout';

// Two photos of a pose, and what changed between them.
export default function CompareScreen() {
  const { log } = useBodyLog();
  const [view, setView] = useState<CompareView>('line');
  const [picked, setPicked] = useState<Pose | null>(null);
  const pose = picked ?? (log && comparablePose(log.photos)) ?? 'front';
  const photos = log ? photosOf(log.photos, pose) : [];

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <InnerHeader
        title="Compare"
        right={
          <Pressable
            style={styles.toggle}
            onPress={() => setView(view === 'line' ? 'side' : 'line')}
            hitSlop={HIT_SLOPS.xl}
            accessibilityRole="switch"
            accessibilityLabel="Side by side"
            accessibilityState={{ checked: view === 'side' }}>
            <Columns size={ICON_SIZES.xl} color={view === 'side' ? COLORS.primary : COLORS.text} />
          </Pressable>
        }
      />
      <Tabs tabs={POSES} labels={POSE_LABELS} tab={pose} onTab={setPicked} />
      {log && photos.length < 2 && (
        <EmptyState message={`Take ${photos.length === 0 ? 'two' : 'one more'} ${POSE_LABELS[pose].toLowerCase()} ${photos.length === 0 ? 'photos' : 'photo'} to compare.`} style={styles.empty} />
      )}
      {log && photos.length > 1 && <Comparison key={pose} log={log} photos={photos} view={view} />}
    </Screen>
  );
}

function Comparison({ log, photos, view }: { log: BodyLog; photos: ProgressPhoto[]; view: CompareView }) {
  const appUnit = useAppUnit();
  const [ids, setIds] = useState({ older: photos[photos.length - 1].id, newer: photos[0].id });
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

  const Photos = view === 'line' ? CompareLine : CompareSideBySide;
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Photos older={older} newer={newer} />
      <View style={styles.inset}>
        <ChangeTable
          lead={timeApart(older.takenAt, newer.takenAt)}
          first={{ label: shortDate(new Date(older.takenAt)), onPress: () => setChoosing('older') }}
          now={{ label: shortDate(new Date(newer.takenAt)), onPress: () => setChoosing('newer') }}
          rows={log.tracked.map((kind) => changeRow(kind, valueAt(older, kind), valueAt(newer, kind), measureUnit(kind, appUnit)))}
        />
        <Text style={styles.help}>Measurements logged within a week of each photo.</Text>
        {training.workouts > 0 && (
          <>
            <SectionTitle title="Training in between" />
            <View style={styles.stats}>
              <Stat label="Workouts" value={String(training.workouts)} style={styles.stat} />
              <Stat label="Time" value={elapsedLabel(training.durationSeconds)} style={styles.stat} />
              <Stat label="Volume" value={volumeLabel(training.volumeKg, appUnit)} style={styles.stat} />
            </View>
          </>
        )}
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
  toggle: {
    marginRight: LAYOUT.screenMargin,
  },
  empty: {
    marginHorizontal: LAYOUT.screenMargin,
  },
  content: {
    paddingBottom: SPACE.xxxl,
  },
  inset: {
    paddingHorizontal: LAYOUT.screenMargin,
  },
  help: {
    marginTop: SPACE.md,
    ...TYPE.caption,
    color: COLORS.textSecondary,
  },
  stats: {
    flexDirection: 'row',
  },
  stat: {
    flex: 1,
  },
});
