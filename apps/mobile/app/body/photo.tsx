import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Trash } from 'phosphor-react-native/src/icons/Trash';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Photo } from '@/components/measures/Photo';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { InnerHeader } from '@/components/ui/InnerHeader';
import { Screen } from '@/components/ui/Screen';
import { BODY_LIMITS, PROGRESS_CAMERA } from '@/constants/body';
import { DELETE_FAILED, POSE_LABELS } from '@/constants/labels';
import { BORDER_WIDTHS, HIT_SLOPS, LAYOUT, SPACE } from '@/constants/layout';
import { BODY_SIZES, ICON_SIZES } from '@/constants/sizes';
import { COLORS, TYPE } from '@/constants/theme';
import { deleteProgressPhoto } from '@/db/body/body';
import { useBodyLog } from '@/hooks/useBodyLog';
import { dayKey } from '@/lib/date';
import { measureLabel } from '@/lib/domain/measures';
import { shortDate } from '@/lib/format/date';
import { deleteMediaFiles, mediaUri } from '@/lib/workoutMedia';
import { entryNear, photosOf } from '@/lib/stats/bodyStats';
import { useAppUnit } from '@/stores/weightUnits';

// One photo full screen, with the same pose over time under it.
export default function PhotoScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const unit = useAppUnit();
  const params = useLocalSearchParams<{ id: string }>();
  const { log, reload } = useBodyLog();
  const [id, setId] = useState(params.id);
  const [deleting, setDeleting] = useState(false);
  const [failed, setFailed] = useState(false);

  const photo = log?.photos.find((p) => p.id === id);
  const samePose = log && photo ? photosOf(log.photos, photo.pose).reverse() : [];
  const at = samePose.findIndex((p) => p.id === id);
  const weight = log && photo ? entryNear(log.entries.weight, dayKey(new Date(photo.takenAt))) : null;

  // Then shows the next photo of the pose, or goes back when it was the only one.
  async function remove() {
    setDeleting(false);
    if (!photo) return;
    setFailed(false);
    try {
      await deleteProgressPhoto(photo.id);
    } catch (e) {
      console.warn('[body] delete failed', e);
      setFailed(true);
      return;
    }
    deleteMediaFiles([photo.file]);
    const next = samePose[at + 1] ?? samePose[at - 1];
    if (!next) return router.back();
    setId(next.id);
    await reload();
  }

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <InnerHeader
        title={photo ? shortDate(new Date(photo.takenAt)) : ''}
        right={
          photo && (
            <Pressable style={styles.trash} onPress={() => setDeleting(true)} hitSlop={HIT_SLOPS.xl} accessibilityRole="button" accessibilityLabel="Delete photo">
              <Trash size={ICON_SIZES.xl} color={COLORS.text} />
            </Pressable>
          )
        }
      />
      {photo && (
        <>
          {failed && <Text style={styles.error}>{DELETE_FAILED}</Text>}
          <Photo uri={mediaUri(photo.file)} contain style={styles.photo} />
          {samePose.length > 1 && (
            <ScrollView
              horizontal
              style={styles.strip}
              contentOffset={{ x: Math.max(0, at - BODY_LIMITS.stripBefore) * STRIP_ITEM, y: 0 }}
              showsHorizontalScrollIndicator={false}>
              {samePose.map((p) => (
                <Pressable
                  key={p.id}
                  style={[styles.thumb, p.id === id && styles.thumbOn]}
                  onPress={() => setId(p.id)}
                  accessibilityLabel={shortDate(new Date(p.takenAt))}
                  accessibilityState={{ selected: p.id === id }}>
                  <Photo uri={mediaUri(p.file)} thumbnail style={[StyleSheet.absoluteFill, p.id !== id && styles.dimmed]} />
                </Pressable>
              ))}
            </ScrollView>
          )}
          <View style={[styles.footer, { marginBottom: insets.bottom }]}>
            <Text style={TYPE.body}>{POSE_LABELS[photo.pose]}</Text>
            {weight && <Text style={styles.weight}>{measureLabel(weight.value, unit)}</Text>}
          </View>
        </>
      )}
      <ConfirmDialog
        visible={deleting}
        message="Delete this photo? It can't be undone."
        confirmLabel="Delete Photo"
        onConfirm={remove}
        onCancel={() => setDeleting(false)}
      />
    </Screen>
  );
}

const STRIP_ITEM = BODY_SIZES.thumb + BODY_SIZES.gap;

const styles = StyleSheet.create({
  trash: {
    marginRight: LAYOUT.screenMargin,
  },
  error: {
    padding: LAYOUT.screenMargin,
    ...TYPE.callout,
    color: COLORS.danger,
  },
  photo: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  strip: {
    flexGrow: 0,
    marginTop: BODY_SIZES.gap,
  },
  thumb: {
    width: BODY_SIZES.thumb,
    marginRight: BODY_SIZES.gap,
    aspectRatio: PROGRESS_CAMERA.aspect,
    borderWidth: BORDER_WIDTHS.thin,
    borderColor: 'transparent',
  },
  thumbOn: {
    borderColor: COLORS.white,
  },
  dimmed: {
    opacity: 0.5,
  },
  footer: {
    paddingHorizontal: LAYOUT.screenMargin,
    paddingVertical: SPACE.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  weight: {
    ...TYPE.body,
    color: COLORS.textSecondary,
  },
});
