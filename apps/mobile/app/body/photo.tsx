import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Trash } from 'phosphor-react-native/src/icons/Trash';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DaySheet } from '@/components/gym/DaySheet';
import { DayButtons } from '@/components/measures/DayButtons';
import { Photo } from '@/components/measures/Photo';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { InnerHeader } from '@/components/ui/InnerHeader';
import { Screen } from '@/components/ui/Screen';
import { PROGRESS_CAMERA } from '@/constants/body';
import { DELETE_FAILED, PHOTO_FAILED, POSE_LABELS, SAVE_FAILED } from '@/constants/labels';
import { BORDER_WIDTHS, HIT_SLOPS, LAYOUT, SPACE } from '@/constants/layout';
import { BODY_SIZES, ICON_SIZES } from '@/constants/sizes';
import { COLORS, TYPE } from '@/constants/theme';
import { changeBody } from '@/db/body/body';
import { useBodyLog } from '@/hooks/useBodyLog';
import { timeOn } from '@/lib/body/day';
import { dayKey } from '@/lib/date';
import { measureLabel, measureUnit } from '@/lib/domain/measures';
import { shortDate, timeLabel } from '@/lib/format/date';
import { pickProgressPhoto, savePhoto } from '@/lib/progressPhotos';
import { entryNear, photosOf } from '@/lib/stats/bodyStats';
import { deleteMediaFiles, mediaUri } from '@/lib/workoutMedia';
import { useAppUnit } from '@/stores/weightUnits';

// All of one photo, with its weight. Its date moves it to another day.
export default function PhotoScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const unit = useAppUnit();
  const params = useLocalSearchParams<{ id: string }>();
  const { log, reload } = useBodyLog();
  const [id, setId] = useState(params.id);
  const [deleting, setDeleting] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const photo = log?.photos.find((p) => p.id === id);
  const day = photo && dayKey(new Date(photo.takenAt));
  // Two of a side on one day: the page before shows only the newest.
  const sameDay = log && photo ? photosOf(log.photos, photo.pose).filter((p) => dayKey(new Date(p.takenAt)) === day) : [];
  const weight = log && day ? entryNear(log.entries.weight, day) : null;
  const row = photo && { id: photo.id, pose: photo.pose, at: photo.takenAt, file: photo.file };

  async function run(failed: string, change: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await change();
    } catch (e) {
      console.warn('[body] photo change failed', e);
      setError(failed);
    } finally {
      setBusy(false);
    }
  }

  const remove = () =>
    run(DELETE_FAILED, async () => {
      if (!row) return;
      await changeBody([row], []);
      deleteMediaFiles([row.file]);
      router.back();
    });

  // Back on the timeline, on its new day.
  const move = (to: string) =>
    run(SAVE_FAILED, async () => {
      if (!row || to === day) return;
      const [moved] = await changeBody([row], [{ pose: row.pose, file: row.file, at: timeOn(to, row.at, new Date()) }]);
      router.dismissTo({ pathname: '/body', params: { day: to, kind: '', id: moved.id, at: String(Date.now()) } });
    });

  const replace = () =>
    run(PHOTO_FAILED, async () => {
      const uri = photo && (await pickProgressPhoto());
      if (!uri) return;
      setId(await savePhoto(uri, photo.pose, photo.takenAt, photo));
      await reload();
    });

  return (
    <Screen style={{ paddingBottom: insets.bottom }}>
      <Stack.Screen options={{ headerShown: false }} />
      <InnerHeader
        clear
        title={photo ? `${POSE_LABELS[photo.pose]}, ${shortDate(new Date(photo.takenAt))}` : ''}
        onTitlePress={photo && (() => setDateOpen(true))}
        right={
          photo && (
            <Pressable style={styles.trash} onPress={() => setDeleting(true)} hitSlop={HIT_SLOPS.xl} accessibilityRole="button" accessibilityLabel="Delete photo">
              <Trash size={ICON_SIZES.lg} color={COLORS.text} />
            </Pressable>
          )
        }
      />
      {photo && day && (
        <>
          <Photo uri={mediaUri(photo.file)} contain style={styles.photo} />
          {sameDay.length > 1 && (
            <ScrollView horizontal style={styles.strip} contentContainerStyle={styles.stripContent} showsHorizontalScrollIndicator={false}>
              {sameDay.map((p) => (
                <Pressable
                  key={p.id}
                  style={[styles.thumb, p.id === id && styles.thumbOn]}
                  onPress={() => setId(p.id)}
                  accessibilityRole="button"
                  accessibilityLabel={timeLabel(new Date(p.takenAt))}
                  accessibilityState={{ selected: p.id === id }}>
                  <Photo uri={mediaUri(p.file)} thumbnail style={StyleSheet.absoluteFill} />
                </Pressable>
              ))}
            </ScrollView>
          )}
          <Text style={styles.weight}>{weight ? measureLabel(weight.value, measureUnit('weight', unit)) : ''}</Text>
          <DayButtons buttons={[{ label: busy ? 'Saving…' : 'Replace', onPress: replace, disabled: busy }]} error={error} />
          <DaySheet
            visible={dateOpen}
            day={day}
            takenDays={[]}
            onDone={(to) => {
              setDateOpen(false);
              void move(to);
            }}
            onDismiss={() => setDateOpen(false)}
          />
        </>
      )}
      <ConfirmDialog
        visible={deleting}
        message="Delete this photo? It can't be undone."
        confirmLabel="Delete Photo"
        onConfirm={() => {
          setDeleting(false);
          void remove();
        }}
        onCancel={() => setDeleting(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  trash: {
    marginRight: LAYOUT.screenMargin,
  },
  photo: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  strip: {
    flexGrow: 0,
    marginTop: SPACE.md,
  },
  stripContent: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: BODY_SIZES.gap,
  },
  thumb: {
    width: BODY_SIZES.thumb,
    aspectRatio: PROGRESS_CAMERA.aspect,
    borderWidth: BORDER_WIDTHS.thin,
    borderColor: 'transparent',
  },
  thumbOn: {
    borderColor: COLORS.white,
  },
  weight: {
    paddingVertical: SPACE.lg,
    textAlign: 'center',
    ...TYPE.bodySemibold,
  },
});
