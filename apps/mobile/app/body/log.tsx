import { useCallback, useRef, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Camera } from 'phosphor-react-native/src/icons/Camera';
import { ImageSquare } from 'phosphor-react-native/src/icons/ImageSquare';
import { Trash } from 'phosphor-react-native/src/icons/Trash';

import { DaySheet } from '@/components/gym/DaySheet';
import { MeasurePanel } from '@/components/measures/MeasurePanel';
import { MeasureRow, MeasureRowHeader } from '@/components/measures/MeasureRow';
import { PoseFrames } from '@/components/measures/PoseFrames';
import { ProgressCamera } from '@/components/measures/ProgressCamera';
import { SectionTitle } from '@/components/measures/SectionTitle';
import { Button } from '@/components/ui/Button';
import { BottomSheet, SheetItem, sheetIcon } from '@/components/ui/BottomSheet';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Divider } from '@/components/ui/Divider';
import { EmptyState } from '@/components/ui/EmptyState';
import { HeaderPillButton, HeaderTextLeft, InnerHeader } from '@/components/ui/InnerHeader';
import { Screen } from '@/components/ui/Screen';
import { MEASURE_KINDS, MEASURE_STARTS } from '@/constants/body';
import { DELETE_FAILED, POSE_LABELS } from '@/constants/labels';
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
import { bodyLogs, entryBefore, lastPhotos, rowIds } from '@/lib/stats/bodyStats';
import { useAppUnit } from '@/stores/weightUnits';
import type { BodyLog, LoggedTogether, MeasureKind, Pose } from '@/types/body';

// Log Measurements: weight, tape and photos in one go, every part optional.
// `id` (any row of a saved log) edits that log; `open` starts on that measurement.
export default function LogMeasurementsScreen() {
  const params = useLocalSearchParams<{ id?: string; open?: string }>();
  const { log } = useBodyLog();
  const saved = log && params.id ? bodyLogs(log).find((l) => rowIds(l).includes(params.id!)) : undefined;
  if (log && (saved || !params.id)) return <LogForm log={log} saved={saved} start={MEASURE_KINDS.find((k) => k === params.open)} />;
  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <InnerHeader title={params.id ? 'Edit Log' : 'Log Measurements'} />
      {log && <EmptyState message="This log was deleted." />}
    </Screen>
  );
}

function LogForm({ log, saved, start }: { log: BodyLog; saved?: LoggedTogether; start?: MeasureKind }) {
  const router = useRouter();
  const appUnit = useAppUnit();
  const keyboard = useKeyboardHeight();
  const [editing] = useState(saved);
  // A log keeps what it holds even when that measurement is turned off now.
  const kinds = MEASURE_KINDS.filter((kind) => log.tracked.includes(kind) || editing?.entries[kind]);
  const draft = useBodyDraft(kinds, editing);
  const { setPhoto, setValue } = draft;
  const list = useRef<ScrollView>(null);
  const leaving = useRef(false);
  const afterSheet = useAfterSheetClose();
  const [opened, setOpen] = useState<MeasureKind | null>(start ?? null);
  const open = opened && kinds.includes(opened) ? opened : null;
  const [typing, setTyping] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [poseMenu, setPoseMenu] = useState<Pose | null>(null);
  const [camera, setCamera] = useState<Pose | null>(null);
  const [discarding, setDiscarding] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [loading, setLoading] = useState<Pose | null>(null);

  const previousOf = (kind: MeasureKind) => entryBefore(log.entries[kind], draft.time, editing?.entries[kind]?.id)?.value ?? null;
  const previousPhotos = lastPhotos(log.photos, draft.time, editing);
  // Grey in the box while unticked: what this log had, else the last value.
  const hintOf = (kind: MeasureKind) => editing?.entries[kind]?.value ?? previousOf(kind);

  // The ruler's place: what was entered, else the grey value, else a usual one.
  function rulerValue(kind: MeasureKind): number {
    const unit = measureUnit(kind, appUnit);
    const known = draft.values[kind] ?? hintOf(kind);
    return known === null ? snapMeasure(shownMeasure(MEASURE_STARTS[kind], unit), kind, unit) : shownMeasure(known, unit);
  }

  const rowTop = (kind: MeasureKind) => Math.max(0, kinds.indexOf(kind) - 1) * LOG_WORKOUT_SIZES.setRowHeight;

  function openRow(kind: MeasureKind) {
    setOpen(kind);
    list.current?.scrollTo({ y: rowTop(kind) });
  }

  // Ticking keeps the grey value; with none the ruler opens to give one.
  function tick(kind: MeasureKind) {
    const grey = hintOf(kind);
    if (draft.values[kind] !== undefined) setValue(kind, undefined);
    else if (grey !== null) setValue(kind, grey);
    else if (open === kind) setValue(kind, storedMeasure(rulerValue(kind), measureUnit(kind, appUnit)));
    else openRow(kind);
  }

  function next() {
    const following = open && kinds[kinds.indexOf(open) + 1];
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

  async function remove() {
    setDeleting(false);
    if (await draft.remove()) leave();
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
  const saveError = draft.failed === 'delete' ? DELETE_FAILED : draft.failed && "Couldn't save. Try again.";
  const error = saveError ? saveError : photoFailed ? "Couldn't open that photo. Try another one." : null;

  return (
    <Screen style={{ paddingBottom: keyboard }}>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: !draft.dirty && !loading }} />
      <InnerHeader
        title={editing ? 'Edit Log' : 'Log Measurements'}
        left={<HeaderTextLeft label="Cancel" onPress={cancel} />}
        right={<HeaderPillButton label="Save" disabled={!draft.dirty || draft.empty || loading !== null} onPress={save} />}
      />
      <ScrollView
        ref={list}
        contentOffset={{ x: 0, y: start ? rowTop(start) : 0 }}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        <View style={styles.inset}>
          <Pressable style={styles.date} onPress={() => setDateOpen(true)} accessibilityRole="button">
            <Text style={TYPE.body}>Date</Text>
            <Text style={styles.link}>{draft.day === today ? 'Today' : shortDate(dateOfDayKey(draft.day))}</Text>
          </Pressable>
          <Divider />
          {error && <Text style={styles.error}>{error}</Text>}
        </View>
        <MeasureRowHeader />
        {kinds.map((kind) => (
          <MeasureRow
            key={kind}
            kind={kind}
            unit={measureUnit(kind, appUnit)}
            previous={previousOf(kind)}
            value={draft.values[kind]}
            hint={open === kind || hintOf(kind) !== null ? rulerValue(kind) : null}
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
          {editing && <Button label="Delete Log" danger variant="secondary" onPress={() => setDeleting(true)} style={styles.delete} />}
        </View>
      </ScrollView>

      {open && (
        <MeasurePanel
          key={open}
          kind={open}
          unit={measureUnit(open, appUnit)}
          shown={rulerValue(open)}
          entered={draft.values[open] !== undefined}
          last={open === kinds[kinds.length - 1]}
          typing={typing}
          onTyping={setTyping}
          // A cleared or half typed box keeps the saved value: only unticking removes it.
          onChange={(value) => setValue(open, value ?? editing?.entries[open]?.value)}
          onNext={next}
        />
      )}

      <DaySheet
        visible={dateOpen}
        day={draft.day}
        takenDays={[]}
        onDone={(day) => {
          draft.setDay(day);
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
      <ConfirmDialog
        visible={deleting}
        message={`Delete this log${editing && Object.keys(editing.photos).length > 0 ? ' and its photos' : ''}? It can't be undone.`}
        confirmLabel="Delete Log"
        onConfirm={remove}
        onCancel={() => setDeleting(false)}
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
  delete: {
    marginTop: SPACE.xxl,
  },
  choose: {
    alignSelf: 'flex-start',
    marginTop: SPACE.lg,
  },
});
