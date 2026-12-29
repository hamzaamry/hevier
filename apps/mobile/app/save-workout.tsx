import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { CalendarDots } from 'phosphor-react-native/src/icons/CalendarDots';
import { MapPin } from 'phosphor-react-native/src/icons/MapPin';
import { X } from 'phosphor-react-native/src/icons/X';

import { updateActiveWorkout, useActiveWorkout, useNow } from '@/stores/activeWorkoutStore';
import { FormRow } from '@/components/ui/FormRow';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { NameDialog } from '@/components/ui/NameDialog';
import { DurationSheet } from '@/components/workout/DurationSheet';
import { HeaderPillButton, InnerHeader } from '@/components/ui/InnerHeader';
import { MediaStrip } from '@/components/workout/MediaStrip';
import { elapsedLabel } from '@/lib/format/duration';
import { deleteMediaFiles, pickMedia } from '@/lib/workoutMedia';
import { COLORS, TYPE } from '@/constants/theme';
import { elapsedSeconds, needsBodyWeight, workoutStats } from '@/lib/workout/activeWorkout';
import { parseBodyWeight } from '@/lib/domain/bodyWeight';
import { addBodyWeight } from '@/db/bodyWeight/bodyWeight';
import { useBodyWeight } from '@/hooks/useBodyWeight';
import { HIT_SLOPS, RADIUS, SPACE } from '@/constants/layout';
import { ICON_SIZES, SAVE_WORKOUT_SIZES, SIZES } from '@/constants/sizes';
import { GYM_LABELS } from '@/constants/labels';
import { getGymTimeline } from '@/db/gym/gym';
import { dateTimeLabel } from '@/lib/format/date';
import { gymName, workoutGym } from '@/lib/gym/timeline';
import { openGymPicker } from '@/stores/gymPickRequest';
import type { GymTimeline } from '@/types/gym';
import { volumeLabel } from '@/lib/format/weight';
import { useAppUnit } from '@/stores/weightUnits';
import { Rise } from '@/components/ui/Rise';
import { Screen } from '@/components/ui/Screen';
import { Divider } from '@/components/ui/Divider';
import { SCREEN_STYLES } from '@/components/ui/screenStyles';
import { Stat } from '@/components/ui/Stat';
import { UpdateRoutineSheet } from '@/components/save-workout/UpdateRoutineSheet';
import { useSaveGuard } from '@/hooks/useSaveGuard';

// Save Workout after Finish: title, Duration / Volume / Sets, photos /
// videos, description, date, Discard. The clock stands still while here and runs on
// again if the user goes back to Log Workout (hooks/useSaveGuard.ts). Nothing
// is saved before Save. With a body weight exercise done and no body weight
// logged yet, Save asks for it first (Skip saves without).
export default function SaveWorkout() {
  const unit = useAppUnit();
  const router = useRouter();
  const off = useLocalSearchParams<{ from?: string }>().from !== 'home'; // from Log Workout the whole page slides in
  const workout = useActiveWorkout();
  const now = useNow(false);
  const [timeOpen, setTimeOpen] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const { update, closeUpdate, save, finish, discard, gymAsk, answerGym, closeGymAsk } = useSaveGuard(workout);
  // For the Gym row: the gym of the workout's day, when the user has changed gym.
  const [timeline, setTimeline] = useState<GymTimeline | null>(null);
  useEffect(() => {
    getGymTimeline()
      .then(setTimeline)
      .catch((e) => console.warn('[saveWorkout] gym load failed', e));
  }, []);
  const { bodyWeight, reload: reloadBodyWeight } = useBodyWeight();
  const [askingBodyWeight, setAskingBodyWeight] = useState(false);

  if (!workout) return <Screen />;
  const stats = workoutStats(workout, bodyWeight);

  function onSave() {
    if (workout && needsBodyWeight(workout, bodyWeight)) setAskingBodyWeight(true);
    else void save(); // never rejects: useSaveGuard logs a failed save
  }
  const start = new Date(workout.startTime);
  const gymValue =
    workout.gym?.name ??
    (timeline && timeline.changes.length > 0 ? gymName(timeline, workoutGym(timeline, workout.startTime, null)) : GYM_LABELS.select);

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <InnerHeader title="Save Workout" right={<HeaderPillButton label="Save" onPress={onSave} />} />
      <ScrollView contentContainerStyle={SCREEN_STYLES.content} keyboardShouldPersistTaps="handled">
        <Rise place={0} off={off}>
          <View style={styles.titleRow}>
            <TextInput
              style={styles.title}
              value={workout.title}
              onChangeText={(title) => updateActiveWorkout((w) => ({ ...w, title }))}
              placeholder="Workout title"
              placeholderTextColor={COLORS.textSecondary}
            />
            {workout.title.length > 0 && (
              <Pressable style={styles.clear} onPress={() => updateActiveWorkout((w) => ({ ...w, title: '' }))} hitSlop={HIT_SLOPS.md}>
                <X size={ICON_SIZES.xs} weight="bold" color={COLORS.text} />
              </Pressable>
            )}
          </View>
        </Rise>
        <Rise place={1} off={off}>
          <View style={styles.stats}>
            <Stat
              label="Duration"
              value={elapsedLabel(elapsedSeconds(workout, now))}
              size="large"
              blue
              onPress={() => setTimeOpen(true)}
              style={styles.stat}
            />
            <Stat label="Volume" value={volumeLabel(stats.volumeKg, unit)} size="large" style={styles.stat} />
            <Stat label="Sets" value={String(stats.sets)} size="large" style={styles.stat} />
          </View>
          <Divider />
        </Rise>
        <Rise place={2} off={off}>
          <View style={styles.media}>
            <MediaStrip
              media={workout.media ?? []}
              onAdd={async () => {
                try {
                  const picked = await pickMedia();
                  if (picked) updateActiveWorkout((w) => ({ ...w, media: [...(w.media ?? []), ...picked] }));
                } catch (e) {
                  console.warn('[media] pick failed', e);
                }
              }}
              onRemove={(file) => {
                deleteMediaFiles([file]);
                updateActiveWorkout((w) => ({ ...w, media: (w.media ?? []).filter((m) => m.file !== file) }));
              }}
            />
          </View>
        </Rise>
        <Rise place={3} off={off}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={styles.description}
            value={workout.description ?? ''}
            onChangeText={(description) => updateActiveWorkout((w) => ({ ...w, description }))}
            placeholder="How did your workout go? Leave some notes here..."
            placeholderTextColor={COLORS.textSecondary}
            multiline
          />
          <Divider />
        </Rise>
        <Rise place={4} off={off}>
          <FormRow
            icon={<CalendarDots size={ICON_SIZES.xxl} color={COLORS.text} />}
            label="Date"
            value={dateTimeLabel(start)}
            onPress={() => setTimeOpen(true)}
          />
        </Rise>
        <Rise place={5} off={off}>
          <FormRow
            icon={<MapPin size={ICON_SIZES.xxl} color={COLORS.text} />}
            label={GYM_LABELS.formGym}
            value={gymValue}
            onPress={() => openGymPicker(router, (gym) => updateActiveWorkout((w) => ({ ...w, gym })))}
          />
        </Rise>
        <Rise place={6} off={off}>
          <Pressable style={styles.discard} onPress={() => setDiscarding(true)} hitSlop={HIT_SLOPS.md}>
            <Text style={styles.discardLabel}>Discard Workout</Text>
          </Pressable>
        </Rise>
      </ScrollView>

      <DurationSheet workout={workout} visible={timeOpen} onDismiss={() => setTimeOpen(false)} noPause />
      <ConfirmDialog
        visible={gymAsk !== null}
        tone="primary"
        message={gymAsk?.message ?? ''}
        confirmLabel={GYM_LABELS.changedGym}
        cancelLabel={GYM_LABELS.justThisWorkout}
        onConfirm={() => answerGym(true)}
        onCancel={() => answerGym(false)}
        onDismiss={closeGymAsk}
      />
      <UpdateRoutineSheet update={update} onUpdate={(routine) => finish(routine)} onKeep={() => finish()} onDismiss={closeUpdate} />
      <NameDialog
        visible={askingBodyWeight}
        title={`Your body weight (${unit})`}
        message="Pull-ups, dips and other body weight exercises count it as weight lifted."
        placeholder={unit === 'lb' ? 'e.g. 175' : 'e.g. 80'}
        keyboardType="decimal-pad"
        isValid={(text) => parseBodyWeight(text, unit) !== null}
        cancelLabel="Skip"
        onSave={async (text) => {
          const kg = parseBodyWeight(text, unit);
          setAskingBodyWeight(false);
          try {
            if (kg !== null) await addBodyWeight(kg);
            await reloadBodyWeight();
          } catch (e) {
            console.warn('[body weight] save failed', e);
          }
          void save();
        }}
        onCancel={() => {
          setAskingBodyWeight(false);
          void save();
        }}
        onDismiss={() => setAskingBodyWeight(false)}
      />
      <ConfirmDialog
        visible={discarding}
        message="Are you sure you want to discard the workout in progress?"
        confirmLabel="Discard Workout"
        cancelLabel="Cancel"
        onConfirm={() => {
          setDiscarding(false);
          discard();
        }}
        onCancel={() => setDiscarding(false)}
      />
    </Screen>
  );
}

// Measured on save-workout.jpg (2.625 px/dp).
const styles = StyleSheet.create({
  titleRow: {
    marginTop: SPACE.lg,
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    flex: 1,
    padding: 0,
    ...TYPE.headlineBold,
  },
  clear: {
    width: SIZES.smallButton,
    height: SIZES.smallButton,
    borderRadius: RADIUS.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.separator,
  },
  stats: {
    marginTop: SPACE.xl,
    paddingBottom: SPACE.lg,
    flexDirection: 'row',
  },
  stat: {
    width: SAVE_WORKOUT_SIZES.statWidth,
  },
  media: {
    marginTop: SPACE.lg,
  },
  label: {
    marginTop: SPACE.xl,
    ...TYPE.caption,
    color: COLORS.textSecondary,
  },
  description: {
    marginTop: SPACE.xs,
    marginBottom: SPACE.md,
    padding: 0,
    minHeight: SAVE_WORKOUT_SIZES.descriptionMinHeight,
    ...TYPE.body,
  },
  discard: {
    marginTop: SPACE.xl,
    alignSelf: 'center',
  },
  discardLabel: {
    ...TYPE.row,
    color: COLORS.danger,
  },
});
