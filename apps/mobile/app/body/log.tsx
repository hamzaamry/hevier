import { useCallback, useRef, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { Camera } from 'phosphor-react-native/src/icons/Camera';
import { ImageSquare } from 'phosphor-react-native/src/icons/ImageSquare';
import { Trash } from 'phosphor-react-native/src/icons/Trash';

import { DaySheet } from '@/components/gym/DaySheet';
import { MeasurePanel } from '@/components/measures/MeasurePanel';
import { MeasureRow, MeasureRowHeader } from '@/components/measures/MeasureRow';
import { PoseFrames } from '@/components/measures/PoseFrames';
import { ProgressCamera } from '@/components/measures/ProgressCamera';
import { SectionTitle } from '@/components/measures/SectionTitle';
import { BottomSheet, SheetItem, sheetIcon } from '@/components/ui/BottomSheet';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Divider } from '@/components/ui/Divider';
import { HeaderPillButton, HeaderTextLeft, InnerHeader } from '@/components/ui/InnerHeader';
import { Screen } from '@/components/ui/Screen';
import { MEASURE_STARTS } from '@/constants/body';
import { POSE_LABELS } from '@/constants/labels';
import { HIT_SLOPS, LAYOUT, SPACE } from '@/constants/layout';
import { LOG_WORKOUT_SIZES, SIZES } from '@/constants/sizes';
import { COLORS, TYPE } from '@/constants/theme';
import { useAfterSheetClose } from '@/hooks/useAfterSheetClose';
import { useBodyDraft } from '@/hooks/useBodyDraft';
import { useBodyLog } from '@/hooks/useBodyLog';
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import { dateOfDayKey, dayKey } from '@/lib/date';
import { measureUnit, shownMeasure, snapMeasure, storedMeasure } from '@/lib/domain/measures';
import { shortDate } from '@/lib/format/date';
import { pickProgressPhoto, scaledPhoto } from '@/lib/progressPhotos';
import { entryBefore, lastPhotos } from '@/lib/stats/bodyStats';
import { useAppUnit } from '@/stores/weightUnits';
import type { MeasureKind, Pose } from '@/types/body';

// Log Measurements: weight, tape and photos in one go, every part optional.
export default function LogMeasurementsScreen() {
  const router = useRouter();
  const appUnit = useAppUnit();
  const keyboard = useKeyboardHeight();
  const { log } = useBodyLog();
  const tracked = log?.tracked ?? [];
  const draft = useBodyDraft(tracked);
  const { setPhoto, setValue } = draft;
  const list = useRef<ScrollView>(null);
  const leaving = useRef(false);
  const afterSheet = useAfterSheetClose();
  const [opened, setOpen] = useState<MeasureKind | null>(null);
  const open = opened && tracked.includes(opened) ? opened : null;
  const [typing, setTyping] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [poseMenu, setPoseMenu] = useState<Pose | null>(null);
  const [camera, setCamera] = useState<Pose | null>(null);
  const [discarding, setDiscarding] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [loading, setLoading] = useState<Pose | null>(null);

  const previousOf = (kind: MeasureKind) => (log && entryBefore(log.entries[kind], draft.day)?.value) ?? null;
  const previousPhotos = log ? lastPhotos(log.photos, draft.day) : {};

  // The ruler's place: what was entered, else the last value, else a usual one.
  function rulerValue(kind: MeasureKind): number {
    const unit = measureUnit(kind, appUnit);
    const known = draft.values[kind] ?? previousOf(kind);
    return known === null ? snapMeasure(shownMeasure(MEASURE_STARTS[kind], unit), kind, unit) : shownMeasure(known, unit);
  }

  function openRow(kind: MeasureKind) {
    setOpen(kind);
    list.current?.scrollTo({ y: Math.max(0, tracked.indexOf(kind) - 1) * LOG_WORKOUT_SIZES.setRowHeight });
  }

  // Ticking keeps the grey value; with none the ruler opens to give one.
  function tick(kind: MeasureKind) {
    const previous = previousOf(kind);
    if (draft.values[kind] !== undefined) setValue(kind, undefined);
    else if (previous !== null) setValue(kind, previous);
    else if (open === kind) setValue(kind, storedMeasure(rulerValue(kind), measureUnit(kind, appUnit)));
    else openRow(kind);
  }

  function next() {
    const following = open && tracked[tracked.indexOf(open) + 1];
    if (following) openRow(following);
    else setOpen(null);
  }

  const leave = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    router.back();
  }, [router]);

  const cancel = useCallback(() => {
    if (draft.dirty || loading) setDiscarding(true);
    else leave();
  }, [draft.dirty, loading, leave]);

  // Android's Back: closes the panel first, then asks before losing anything.
  // Only while this screen shows: it stays mounted under Choose measurements.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (open) setOpen(null);
        else cancel();
        return true;
      });
      return () => sub.remove();
    }, [open, cancel])
  );

  async function save() {
    if (await draft.save()) leave();
  }

  function fromGallery(pose: Pose) {
    setPhotoFailed(false);
    setLoading(pose);
    pickProgressPhoto()
      .then((uri) => uri && setPhoto(pose, uri))
      .catch((e) => {
        console.warn('[body] pick failed', e);
        setPhotoFailed(true);
      })
      .finally(() => setLoading(null));
  }

  function choose(action: (pose: Pose) => void) {
    const pose = poseMenu;
    if (pose) afterSheet.later(() => action(pose));
    setPoseMenu(null);
  }

  const today = dayKey(new Date());
  const error = draft.failed ? "Couldn't save. Try again." : photoFailed ? "Couldn't open that photo. Try another one." : null;

  return (
    <Screen style={{ paddingBottom: keyboard }}>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: !draft.dirty && !loading }} />
      <InnerHeader
        title="Log Measurements"
        left={<HeaderTextLeft label="Cancel" onPress={cancel} />}
        right={<HeaderPillButton label="Save" disabled={!draft.dirty || loading !== null} onPress={save} />}
      />
      <ScrollView ref={list} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.inset}>
          <Pressable style={styles.date} onPress={() => setDateOpen(true)} accessibilityRole="button">
            <Text style={TYPE.body}>Date</Text>
            <Text style={styles.link}>{draft.day === today ? 'Today' : shortDate(dateOfDayKey(draft.day))}</Text>
          </Pressable>
          <Divider />
          {error && <Text style={styles.error}>{error}</Text>}
        </View>
        <MeasureRowHeader />
        {tracked.map((kind) => (
          <MeasureRow
            key={kind}
            kind={kind}
            unit={measureUnit(kind, appUnit)}
            previous={previousOf(kind)}
            value={draft.values[kind]}
            hint={open === kind || previousOf(kind) !== null ? rulerValue(kind) : null}
            open={open === kind}
            onOpen={openRow}
            onTick={tick}
          />
        ))}
        <View style={styles.inset}>
          <Pressable style={styles.choose} onPress={() => router.push('/body/measurements')} hitSlop={HIT_SLOPS.sm}>
            <Text style={styles.link}>Choose measurements</Text>
          </Pressable>
          <SectionTitle title="Photos" />
          <PoseFrames drafts={draft.photos} previous={previousPhotos} loading={loading} onPress={setPoseMenu} />
        </View>
      </ScrollView>

      {open && log && (
        <MeasurePanel
          key={open}
          kind={open}
          unit={measureUnit(open, appUnit)}
          shown={rulerValue(open)}
          entered={draft.values[open] !== undefined}
          last={open === tracked[tracked.length - 1]}
          typing={typing}
          onTyping={setTyping}
          onChange={(value) => setValue(open, value)}
          onNext={next}
        />
      )}

      <DaySheet
        visible={dateOpen}
        day={draft.day}
        takenDays={[]}
        onDone={(day) => {
          draft.setDay(day === today ? null : day);
          setDateOpen(false);
        }}
        onDismiss={() => setDateOpen(false)}
      />
      <BottomSheet visible={poseMenu !== null} title={poseMenu ? POSE_LABELS[poseMenu] : undefined} onDismiss={() => setPoseMenu(null)} onClosed={afterSheet.onClosed}>
        <SheetItem first icon={<Camera {...sheetIcon} />} label="Camera" onPress={() => choose(setCamera)} />
        <SheetItem icon={<ImageSquare {...sheetIcon} />} label="Gallery" onPress={() => choose(fromGallery)} />
        {poseMenu && draft.photos[poseMenu] && (
          <SheetItem
            icon={<Trash {...sheetIcon} color={COLORS.danger} />}
            label="Remove Photo"
            destructive
            onPress={() => choose((pose) => setPhoto(pose, undefined))}
          />
        )}
      </BottomSheet>
      {camera && (
        <ProgressCamera
          start={camera}
          drafts={draft.photos}
          previous={previousPhotos}
          onUse={async (pose, uri) => setPhoto(pose, await scaledPhoto(uri))}
          onGallery={(pose) => {
            setCamera(null);
            fromGallery(pose);
          }}
          onClose={() => setCamera(null)}
        />
      )}
      <ConfirmDialog
        visible={discarding}
        message="Discard what you entered?"
        confirmLabel="Discard"
        onConfirm={() => {
          setDiscarding(false);
          leave();
        }}
        onCancel={() => setDiscarding(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: SPACE.xxxl,
  },
  inset: {
    paddingHorizontal: LAYOUT.screenMargin,
  },
  date: {
    height: SIZES.formRowHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  link: {
    ...TYPE.body,
    color: COLORS.primary,
  },
  error: {
    marginTop: SPACE.md,
    ...TYPE.callout,
    color: COLORS.danger,
  },
  choose: {
    alignSelf: 'flex-start',
    marginTop: SPACE.lg,
  },
});
