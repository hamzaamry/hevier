import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, PermissionsAndroid, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useFocusEffect } from 'expo-router';
import { CaretRight } from 'phosphor-react-native/src/icons/CaretRight';

import { TimeOfDaySheet } from '@/components/measures/TimeOfDaySheet';
import { BottomSheet, SheetOption } from '@/components/ui/BottomSheet';
import { InnerHeader } from '@/components/ui/InnerHeader';
import { Screen } from '@/components/ui/Screen';
import { Toggle } from '@/components/ui/Toggle';
import { REMINDER_WEEKS } from '@/constants/body';
import { REMINDER_DAYS, REMINDER_WEEK_LABELS } from '@/constants/labels';
import { LAYOUT, RADIUS, SPACE } from '@/constants/layout';
import { ICON_SIZES, REMINDER_SIZES, SETTINGS_SIZES, SIZES } from '@/constants/sizes';
import { COLORS, TYPE } from '@/constants/theme';
import { PRESSED_OPACITY } from '@/constants/ui';
import { getBodyLog } from '@/db/body/body';
import { getReminders, saveReminders } from '@/db/reminders';
import { clockOf, nextLabel, nextReminders } from '@/lib/body/reminders';
import { syncReminders } from '@/lib/body/syncReminders';
import { measuresLater, remindersAllowed } from '@/modules/body-reminders';
import type { BodyLog, MeasureReminder, Reminders, WeighReminder } from '@/types/body';

type Sheet = 'weighTime' | 'measureTime' | 'weeks' | 'day';

interface Loaded {
  reminders: Reminders;
  log: BodyLog;
  later: Date | null;
  allowed: boolean;
  now: Date;
}

// Settings → Reminders: when to weigh in, and to do the tapes and photos.
export default function RemindersScreen() {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [sheet, setSheet] = useState<Sheet | null>(null);

  const load = useCallback(async () => {
    try {
      await syncReminders(); // a weight just typed in one counts
      const [reminders, log] = await Promise.all([getReminders(), getBodyLog()]);
      setLoaded({ reminders, log, later: measuresLater(), allowed: remindersAllowed(), now: new Date() });
    } catch (e) {
      console.warn('[reminders] load failed', e);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );
  // Back from Android's settings.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void load();
    });
    return () => sub.remove();
  }, [load]);

  if (!loaded) {
    return (
      <Screen>
        <Stack.Screen options={{ headerShown: false }} />
        <InnerHeader title="Reminders" />
      </Screen>
    );
  }

  const { reminders, log, later, allowed, now } = loaded;
  const { weigh, measure } = reminders;

  async function save(next: Reminders) {
    setLoaded((l) => l && { ...l, reminders: next, now: new Date() });
    try {
      await saveReminders(next);
      await syncReminders(true);
    } catch (e) {
      console.warn('[reminders] save failed', e);
      void load();
    }
  }
  const changeWeigh = (change: Partial<WeighReminder>) => save({ ...reminders, weigh: { ...weigh, ...change } });
  const changeMeasure = (change: Partial<MeasureReminder>) => save({ ...reminders, measure: { ...measure, ...change } });

  async function ask() {
    if (Platform.OS === 'android' && Platform.Version >= 33) await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS).catch(() => {});
    setLoaded((l) => l && { ...l, allowed: remindersAllowed() });
  }
  const turn = (on: boolean, change: (c: { on: boolean }) => Promise<void>) => {
    void change({ on });
    if (on) void ask();
  };

  // The last day taken off turns the reminder off.
  function toggleDay(day: number) {
    const days = weigh.days.includes(day) ? weigh.days.filter((d) => d !== day) : [...weigh.days, day];
    void changeWeigh(days.length > 0 ? { days } : { on: false });
  }

  const next = nextReminders(reminders, log, now, later);
  const lines = [
    ...(next.weigh ? [{ what: 'Weigh in', at: next.weigh }] : []),
    ...(next.measure ? [{ what: 'Tapes and photos', at: next.measure }] : []),
  ].sort((a, b) => a.at.getTime() - b.at.getTime());

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <InnerHeader title="Reminders" />
      <ScrollView>
        <Text style={styles.section}>Weight</Text>
        <View style={styles.row}>
          <Text style={styles.title}>Remind me to weigh in</Text>
          <Toggle label="Remind me to weigh in" value={weigh.on} onChange={(on) => turn(on, changeWeigh)} />
        </View>
        {weigh.on && (
          <>
            <ValueRow label="Time" value={clockOf(weigh.minutes)} onPress={() => setSheet('weighTime')} />
            <View style={[styles.row, styles.under, styles.days]}>
              {REMINDER_DAYS.map(({ day, letter, name }) => {
                const on = weigh.days.includes(day);
                return (
                  <Pressable key={day} style={[styles.day, on && styles.dayOn]} onPress={() => toggleDay(day)} accessibilityRole="checkbox" accessibilityLabel={name} accessibilityState={{ checked: on }}>
                    <Text style={[styles.letter, on && styles.letterOn]}>{letter}</Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        <Text style={styles.section}>Tapes and photos</Text>
        <View style={styles.row}>
          <Text style={styles.title}>Remind me to measure</Text>
          <Toggle label="Remind me to measure" value={measure.on} onChange={(on) => turn(on, changeMeasure)} />
        </View>
        {measure.on && (
          <>
            <ValueRow label="How often" value={REMINDER_WEEK_LABELS[measure.weeks]} onPress={() => setSheet('weeks')} />
            <ValueRow label="Day" value={REMINDER_DAYS.find((d) => d.day === measure.day)?.name ?? ''} onPress={() => setSheet('day')} />
            <ValueRow label="Time" value={clockOf(measure.minutes)} onPress={() => setSheet('measureTime')} />
          </>
        )}

        <View style={styles.next}>
          {lines.length > 0 && !allowed ? (
            <Text style={styles.small}>
              Android doesn&apos;t let Hevier show notifications.{' '}
              <Text style={styles.link} onPress={() => void Linking.openSettings()} accessibilityRole="button">
                Open settings
              </Text>
            </Text>
          ) : (
            <>
              {lines.map(({ what, at }) => (
                <Text key={what} style={styles.small}>
                  {what}: <Text style={styles.when}>{nextLabel(at, now)}</Text>
                </Text>
              ))}
              {lines.length > 0 && <Text style={styles.small}>Skipped if you already logged it.</Text>}
            </>
          )}
        </View>
      </ScrollView>

      <TimeOfDaySheet
        visible={sheet === 'weighTime' || sheet === 'measureTime'}
        minutes={sheet === 'measureTime' ? measure.minutes : weigh.minutes}
        onDone={(minutes) => {
          setSheet(null);
          void (sheet === 'measureTime' ? changeMeasure({ minutes }) : changeWeigh({ minutes }));
        }}
        onDismiss={() => setSheet(null)}
      />
      <BottomSheet visible={sheet === 'weeks'} title="How often" onDismiss={() => setSheet(null)}>
        {REMINDER_WEEKS.map((weeks, i) => (
          <SheetOption
            key={weeks}
            first={i === 0}
            label={REMINDER_WEEK_LABELS[weeks]}
            selected={weeks === measure.weeks}
            onPress={() => {
              setSheet(null);
              void changeMeasure({ weeks });
            }}
          />
        ))}
      </BottomSheet>
      <BottomSheet visible={sheet === 'day'} title="Day" onDismiss={() => setSheet(null)}>
        <ScrollView>
          {REMINDER_DAYS.map(({ day, name }, i) => (
            <SheetOption
              key={day}
              first={i === 0}
              label={name}
              selected={day === measure.day}
              onPress={() => {
                setSheet(null);
                void changeMeasure({ day });
              }}
            />
          ))}
        </ScrollView>
      </BottomSheet>
    </Screen>
  );
}

function ValueRow({ label, value, onPress }: { label: string; value: string; onPress: () => void }) {
  return (
    <Pressable style={({ pressed }) => [styles.row, styles.under, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button">
      <Text style={styles.title}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
      <CaretRight size={ICON_SIZES.md} color={COLORS.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: {
    height: SETTINGS_SIZES.sectionHeight,
    paddingHorizontal: LAYOUT.screenMargin,
    textAlignVertical: 'center',
    ...TYPE.row,
    color: COLORS.textSecondary,
  },
  row: {
    height: SIZES.settingsRowHeight,
    paddingHorizontal: LAYOUT.screenMargin,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
  },
  under: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.separator,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
  title: {
    flex: 1,
    ...TYPE.row,
  },
  value: {
    marginRight: SPACE.xs,
    ...TYPE.row,
    color: COLORS.textSecondary,
  },
  days: {
    justifyContent: 'space-between',
  },
  day: {
    width: REMINDER_SIZES.day,
    height: REMINDER_SIZES.day,
    borderRadius: RADIUS.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayOn: {
    backgroundColor: COLORS.primary,
  },
  letter: {
    ...TYPE.bodyMedium,
    color: COLORS.textSecondary,
  },
  letterOn: {
    color: COLORS.text,
  },
  next: {
    padding: LAYOUT.screenMargin,
  },
  small: {
    ...TYPE.body,
    color: COLORS.textSecondary,
  },
  when: {
    color: COLORS.text,
  },
  link: {
    color: COLORS.primary,
  },
});
