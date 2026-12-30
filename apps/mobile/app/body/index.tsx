import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';
import { List } from 'phosphor-react-native/src/icons/List';
import { Trash } from 'phosphor-react-native/src/icons/Trash';

import { DaySheet } from '@/components/gym/DaySheet';
import { BodyTabs } from '@/components/measures/BodyTabs';
import { DayButtons } from '@/components/measures/DayButtons';
import { PhotoBack, PhotoPane } from '@/components/measures/PhotoPane';
import { ProgressCamera } from '@/components/measures/ProgressCamera';
import { ScalePane } from '@/components/measures/ScalePane';
import { TapePane } from '@/components/measures/TapePane';
import { Timeline } from '@/components/measures/Timeline';
import type { DayButton } from '@/components/measures/types';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { HeaderTextLeft, InnerHeader } from '@/components/ui/InnerHeader';
import { Screen } from '@/components/ui/Screen';
import { Grey } from '@/components/ui/SheetPage';
import { BODY_PAGE_TABS, MEASURE_KINDS, MEASURE_SCALES, POSES } from '@/constants/body';
import { DELETE_FAILED, MEASURE_LABELS, MEASURE_TIPS, PHOTO_FAILED, SAVE_FAILED } from '@/constants/labels';
import { HIT_SLOPS, LAYOUT } from '@/constants/layout';
import { PERIODS } from '@/constants/periods';
import { BODY_PAGE_SIZES, ICON_SIZES, SHEET_CORNER } from '@/constants/sizes';
import { COLORS } from '@/constants/theme';
import { tabOf, useBodyPage } from '@/hooks/useBodyPage';
import { useBodyLog } from '@/hooks/useBodyLog';
import { useDayPosition } from '@/hooks/useDayPosition';
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import { deleteQuestion, photosByDay, photoView, readingsOf, underTab } from '@/lib/body/day';
import { lineOf } from '@/lib/body/line';
import { dateOfDayKey } from '@/lib/date';
import { measureLabel, measureUnit, shownMeasure, stepMeasure, storedMeasure } from '@/lib/domain/measures';
import { shortDate } from '@/lib/format/date';
import { pickProgressPhoto } from '@/lib/progressPhotos';
import { useAppUnit } from '@/stores/weightUnits';
import type { BodyLog, BodyPageTab, MeasureKind, Pose } from '@/types/body';

// Profile → Body: the scale, the tapes and the photos of one day, moved by one timeline.
export default function BodyScreen() {
  const { log, reload } = useBodyLog();
  if (log) return <BodyPage log={log} reload={reload} />;
  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
    </Screen>
  );
}

function BodyPage({ log, reload }: { log: BodyLog; reload: () => Promise<void> }) {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const keyboard = useKeyboardHeight();
  const still = useReducedMotion();
  const appUnit = useAppUnit();
  const params = useLocalSearchParams<{ day?: string; kind?: string; id?: string; at?: string }>();
  const page = useBodyPage(log, reload, !params.at && !still);
  const { today, tab, day, isToday, index, axis, stops, shown, shownRows, drafts, editing, to, done, tape } = page;
  const position = useDayPosition({ axis, stops, day, jump: page.jump, still, onDay: page.openDay });
  const [asking, setAsking] = useState<'leave' | 'cancel' | 'slide' | 'open' | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  // The number being typed; `wrong`: what is typed can't be saved.
  const [typing, setTyping] = useState<MeasureKind | null>(null);
  const [wrong, setWrong] = useState(false);
  const stopTyping = () => {
    setTyping(null);
    setWrong(false);
  };
  const [period, setPeriod] = useState(() => PERIODS.length - 1); // of the tapes: all time
  const [pose, setPose] = useState<Pose>('front');
  const [held, setHeld] = useState(false); // the first photo is shown
  const [camera, setCamera] = useState(false);
  const [visit, setVisit] = useState<Date | null>(null); // the first photo kept since the camera opened: all of them get its time
  const [adding, setAdding] = useState(false); // a photo from the gallery
  const [photoFailed, setPhotoFailed] = useState(false);

  // From History, or a photo that was moved: that one, on its day. From a reminder: today.
  const opened = useRef<string | undefined>(undefined);
  const { play } = position;
  const started = useRef(false);
  const openGiven = () => {
    if (!params.at) return;
    const kind = MEASURE_KINDS.find((k) => k === params.kind);
    if (kind && kind !== 'weight') page.setTape(kind);
    page.jumpTo(params.day ?? today, true, { tab: kind ? tabOf(kind) : 'photos', pinned: params.id });
  };
  const askToOpen = useEffectEvent(() => {
    stopTyping();
    if (page.tapesDrafted) setAsking('open');
    else openGiven();
  });
  useEffect(() => {
    if (params.at && params.at !== opened.current) {
      opened.current = params.at;
      askToOpen();
    } else if (!started.current) play();
    started.current = true;
  }, [params.at, play]);

  const lineKind = tab === 'tape' && tape ? tape : 'weight';
  const line = useMemo(() => lineOf(readingsOf(index, lineKind, page.pinned), axis), [index, lineKind, page.pinned, axis]);
  const weights = useMemo(() => readingsOf(index, 'weight', page.pinned), [index, page.pinned]);
  const weightLine = useMemo(() => lineOf(weights, axis), [weights, axis]);
  const under = useMemo(
    () => Object.fromEntries(BODY_PAGE_TABS.map((t) => [t, underTab(index, t, day, appUnit, page.pinned)])) as Record<BodyPageTab, ReturnType<typeof underTab>>,
    [index, day, appUnit, page.pinned]
  );

  const unit = measureUnit('weight', appUnit);
  const weight = drafts.weight ?? page.base('weight');
  const weightChanged = drafts.weight !== undefined && shownMeasure(drafts.weight, unit) !== shownMeasure(page.base('weight'), unit);
  const dirty = page.tapesDrafted || weightChanged || to !== undefined;
  const changing = editing || (!isToday && Object.keys(drafts).some((k) => tabOf(k as keyof typeof drafts) === tab));
  const date = isToday ? 'today' : shortDate(dateOfDayKey(day));

  const leave = useCallback(() => {
    if (dirty) setAsking('leave');
    else router.back();
  }, [dirty, router]);
  const cancel = () => (dirty ? setAsking('cancel') : page.discard());

  const { discard } = page;
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (dirty) setAsking(changing ? 'cancel' : 'leave');
        else if (changing) discard();
        else return false;
        return true;
      });
      return () => sub.remove();
    }, [dirty, changing, discard])
  );

  const toDay = (next: string) => {
    if (page.tapesDrafted) setAsking('slide');
    else if (next !== day) page.jumpTo(next);
  };

  function scaleButtons(): DayButton[] {
    const entry = shown.entries.weight;
    if (done && drafts.weight === undefined) return [{ label: `${done.word}. Undo`, onPress: page.undo }];
    if (entry && !changing && drafts.weight === undefined && typing !== 'weight') return [{ label: `Edit ${date}`, onPress: page.edit }];
    const { step } = MEASURE_SCALES[unit];
    const nudge = (direction: 1 | -1) => page.setDraft('weight', storedMeasure(stepMeasure(shownMeasure(weight, unit), direction, 'weight', unit), unit));
    return [
      { label: `−${step}`, onPress: () => nudge(-1), small: true, name: `${step} ${unit} less` },
      { label: `Save ${shownMeasure(weight, unit)} ${unit}`, onPress: page.save, primary: true, disabled: wrong || (entry !== undefined && !weightChanged && to === undefined) },
      { label: `+${step}`, onPress: () => nudge(1), small: true, name: `${step} ${unit} more` },
    ];
  }

  function tapeButtons(): DayButton[] {
    const changed = page.tapes.filter((kind) => drafts[kind] !== undefined);
    if (done && changed.length === 0) return [{ label: `${done.word}. Undo`, onPress: page.undo }];
    if (changed.length > 0 || to) {
      const [first] = changed;
      const words = changed.length === 1 ? `${MEASURE_LABELS[first].toLowerCase()}, ${measureLabel(drafts[first]!, measureUnit(first, appUnit))}` : changed.length > 1 ? `${changed.length} tapes` : '';
      return [{ label: `Save ${words}`.trim(), onPress: page.save, primary: true, disabled: wrong }];
    }
    if (!tape) return [];
    // A day already measured is changed on purpose; today's other tapes can still be added.
    if (!changing && (isToday ? shown.entries[tape] !== undefined : shownRows.length > 0)) return [{ label: `Edit ${date}`, onPress: page.edit }];
    return [{ label: MEASURE_TIPS[tape] }];
  }

  async function fromGallery(side: Pose) {
    if (adding) return;
    setAdding(true);
    setPhotoFailed(false);
    try {
      const uri = await pickProgressPhoto();
      if (uri) await page.keepPhoto(side, uri, new Date());
    } catch (e) {
      console.warn('[body] photo failed', e);
      setPhotoFailed(true);
    } finally {
      setAdding(false);
    }
  }

  const openCamera = () => {
    setPhotoFailed(false);
    setVisit(null);
    setCamera(true);
  };

  function photoButtons(): DayButton[] {
    const { own, first } = photoView(index, pose, day, page.pinned);
    if (!own) {
      return [
        { label: 'Gallery', onPress: () => fromGallery(pose), small: true, disabled: adding },
        { label: adding ? 'Saving…' : 'Take photo', onPress: openCamera, primary: true, disabled: adding },
      ];
    }
    const firstDay = first && shortDate(new Date(first.takenAt));
    const hold: DayButton[] = firstDay ? [{ label: held ? firstDay : `Hold to see ${firstDay}`, held, onHold: setHeld }] : [];
    if (isToday) return [...hold, { label: 'Retake', onPress: openCamera, small: hold.length > 0 }];
    if (photosByDay(index, pose).length > 1) return [...hold, { label: 'Compare', onPress: () => router.push({ pathname: '/body/compare', params: { id: own.id } }), small: hold.length > 0 }];
    return [{ label: 'Tap the photo to see all of it' }];
  }

  const buttons = tab === 'scale' ? scaleButtons() : tab === 'tape' ? tapeButtons() : photoButtons();
  const error = tab === 'photos' && photoFailed ? PHOTO_FAILED : page.failed === 'save' ? SAVE_FAILED : page.failed === 'delete' ? DELETE_FAILED : null;

  const holding = held && shown.photos[pose] !== undefined;
  const top = height - BODY_PAGE_SIZES.dock + SHEET_CORNER;
  return (
    <Screen style={{ paddingBottom: keyboard }}>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: !dirty }} />
      <Grey width={width} height={top} />
      {tab === 'photos' && <PhotoBack index={index} pose={pose} day={day} today={today} pinned={page.pinned} held={holding} width={width} height={top} />}
      <View
        style={styles.page}
        onTouchStart={() => {
          if (position.playing.get()) page.jumpTo(today);
        }}>
        <InnerHeader
          clear
          title={changing ? `Edit ${date}` : 'Body'}
          onBack={leave}
          left={changing ? <HeaderTextLeft label="Cancel" onPress={cancel} /> : undefined}
          right={
            changing ? (
              shownRows.length > 0 && (
                <Pressable style={styles.icon} onPress={() => setDeleting(true)} hitSlop={HIT_SLOPS.xl} accessibilityRole="button" accessibilityLabel="Delete">
                  <Trash size={ICON_SIZES.lg} color={COLORS.text} />
                </Pressable>
              )
            ) : (
              <Pressable style={styles.icon} onPress={() => router.push('/body/history')} hitSlop={HIT_SLOPS.xl} accessibilityRole="button" accessibilityLabel="History">
                <List size={ICON_SIZES.xl} color={COLORS.text} />
              </Pressable>
            )
          }
        />
        <BodyTabs
          tab={tab}
          under={under}
          onPhoto={tab === 'photos' && index.size > 0}
          onTab={(next) => {
            stopTyping(); // its field goes away without saying so
            page.openTab(next);
          }}
        />
        <View style={styles.pane}>
          {tab === 'scale' && (
            <ScalePane
              position={position}
              line={weightLine}
              readings={weights}
              day={day}
              unit={unit}
              value={weight}
              draft={drafts.weight}
              locked={!isToday && !changing && shown.entries.weight !== undefined}
              dropped={done?.word === 'Saved'}
              typing={typing === 'weight'}
              wrong={wrong}
              onTyping={(on) => {
                setTyping(on ? 'weight' : null);
                if (!on) setWrong(false);
              }}
              onDraft={(kg) => page.setDraft('weight', kg)}
              onWrong={setWrong}
            />
          )}
          {tab === 'tape' && (
            <TapePane
              position={position}
              index={index}
              axis={axis}
              tapes={page.tapes}
              selected={tape}
              day={day}
              today={today}
              appUnit={appUnit}
              pinned={page.pinned}
              drafts={drafts}
              locked={!isToday && !changing && shownRows.length > 0}
              typing={typing === 'weight' ? null : typing}
              wrong={wrong}
              period={period}
              onPeriod={setPeriod}
              onSelect={page.setTape}
              onTyping={(kind) => {
                setTyping(kind);
                if (!kind) setWrong(false);
              }}
              onWrong={setWrong}
              onDraft={page.setDraft}
              onChoose={() => router.push('/body/measurements')}
            />
          )}
          {tab === 'photos' && (
            <PhotoPane
              index={index}
              pose={pose}
              day={day}
              today={today}
              pinned={page.pinned}
              held={holding}
              onPose={setPose}
              onOpen={(id) => router.push({ pathname: '/body/photo', params: { id } })}
            />
          )}
        </View>
        <DayButtons buttons={buttons} error={error} onPhoto={tab === 'photos'} />
        {keyboard === 0 && (
          <Timeline
            position={position}
            stops={stops}
            line={line}
            day={day}
            today={today}
            held={shown.entries[lineKind] !== undefined}
            todayHeld={index.get(today)?.entries[lineKind] !== undefined}
            label={to ? `Moves to ${to === today ? 'today' : shortDate(dateOfDayKey(to))}` : MEASURE_LABELS[lineKind]}
            blocked={page.tapesDrafted}
            onBlocked={() => setAsking('slide')}
            onDate={() => (page.tapesDrafted && !changing ? setAsking('slide') : setDateOpen(true))}
            onStep={toDay}
          />
        )}
      </View>

      {camera && (
        <ProgressCamera
          start={pose}
          taken={shown.photos}
          previous={Object.fromEntries(POSES.map((p) => [p, photoView(index, p, day).last]))}
          onUse={(side, uri) => {
            const at = visit ?? new Date();
            setVisit(at);
            return page.keepPhoto(side, uri, at);
          }}
          onGallery={(side) => {
            setCamera(false);
            setPose(side);
            void fromGallery(side);
          }}
          onClose={() => setCamera(false)}
        />
      )}
      <DaySheet
        visible={dateOpen}
        day={to ?? day}
        takenDays={[]}
        onDone={(next) => {
          setDateOpen(false);
          if (changing) page.moveTo(next);
          else if (next !== day) page.jumpTo(next, true);
        }}
        onDismiss={() => setDateOpen(false)}
      />
      <ConfirmDialog
        visible={asking !== null}
        message="Discard what you entered?"
        confirmLabel="Discard"
        onConfirm={() => {
          setAsking(null);
          if (asking === 'leave') router.back();
          else page.discard(asking !== 'cancel');
          if (asking === 'open') openGiven();
        }}
        onCancel={() => setAsking(null)}
      />
      <ConfirmDialog
        visible={deleting}
        message={shownRows.length > 0 ? deleteQuestion(shownRows, day, appUnit) : ''}
        confirmLabel="Delete"
        onConfirm={() => {
          setDeleting(false);
          void page.remove();
        }}
        onCancel={() => setDeleting(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
  },
  icon: {
    marginRight: LAYOUT.screenMargin,
  },
  pane: {
    flex: 1,
  },
});
