import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Application from 'expo-application';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { ArrowsClockwise } from 'phosphor-react-native/src/icons/ArrowsClockwise';
import { Bell } from 'phosphor-react-native/src/icons/Bell';
import { CaretRight } from 'phosphor-react-native/src/icons/CaretRight';
import { Clock } from 'phosphor-react-native/src/icons/Clock';
import { Desktop } from 'phosphor-react-native/src/icons/Desktop';
import { FileArrowDown } from 'phosphor-react-native/src/icons/FileArrowDown';
import { Info } from 'phosphor-react-native/src/icons/Info';
import { MapPin } from 'phosphor-react-native/src/icons/MapPin';
import { PersonSimple } from 'phosphor-react-native/src/icons/PersonSimple';
import { Scales } from 'phosphor-react-native/src/icons/Scales';
import { setAppUnit, useAppUnit } from '@/stores/weightUnits';

import { InnerHeader } from '@/components/ui/InnerHeader';
import { COLORS, TYPE } from '@/constants/theme';
import { LAYOUT, SPACE } from '@/constants/layout';
import { ICON_SIZES, SETTINGS_SIZES, SIZES } from '@/constants/sizes';
import { Screen } from '@/components/ui/Screen';
import { Toggle } from '@/components/ui/Toggle';
import { GYM_LABELS } from '@/constants/labels';
import { getGymTimeline } from '@/db/gym/gym';
import { getAutoCheck, setAutoCheck } from '@/db/updatePrefs';
import { currentGym } from '@/lib/gym/timeline';
import { setDrawings, useDrawings } from '@/stores/drawings';
import { checkForUpdate, reopenPrompt, useUpdate } from '@/stores/updateStore';

// What the Check for updates row says after a tap that found nothing to offer.
const CHECK_RESULT = { checking: 'Checking…', current: 'Up to date', failed: "Couldn't check" };

// Settings, opened from the gear on Profile: which figure the exercise
// pictures show (a tap switches it), Sync with PC, and About (the version and
// the check for a newer one).
export default function SettingsScreen() {
  const router = useRouter();
  const unit = useAppUnit();
  const drawings = useDrawings();
  // The gym you train at now (a change made on the Gym screen shows on return).
  const [gym, setGym] = useState<string | null>(null);
  useFocusEffect(
    useCallback(() => {
      getGymTimeline()
        .then((t) => setGym(currentGym(t, new Date())?.name ?? null))
        .catch((e) => console.warn('[settings] gym load failed', e));
    }, [])
  );
  const update = useUpdate();
  const [autoCheck, setAuto] = useState(true);
  const [checkResult, setCheckResult] = useState<keyof typeof CHECK_RESULT | null>(null);
  useEffect(() => {
    getAutoCheck()
      .then(setAuto)
      .catch((e) => console.warn('[settings] update switch load failed', e));
  }, []);
  const toggleAutoCheck = (on: boolean) => {
    setAuto(on);
    setAutoCheck(on).catch((e) => console.warn('[settings] update switch save failed', e));
  };
  // A finished download offers its install again; an offered update opens its prompt.
  const checkNow = async () => {
    if (checkResult === 'checking' || update.phase === 'downloading') return;
    if (update.phase === 'ready') return reopenPrompt();
    setCheckResult('checking');
    const result = await checkForUpdate();
    setCheckResult(result === 'new' ? null : result);
  };
  const checkText =
    update.phase === 'downloading' ? 'Downloading…' : update.phase === 'ready' ? 'Ready to install' : checkResult && CHECK_RESULT[checkResult];
  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <InnerHeader title="Settings" />
      <ScrollView>
        <Text style={styles.section}>Exercises</Text>
        <Pressable
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          onPress={() => setDrawings(drawings === 'male' ? 'female' : 'male')}>
          <PersonSimple size={ICON_SIZES.xxl} color={COLORS.text} />
          <Text style={styles.title}>Exercise pictures</Text>
          <Text style={styles.value}>{drawings === 'male' ? 'Male' : 'Female'}</Text>
        </Pressable>
        <Pressable style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={() => setAppUnit(unit === 'lb' ? 'kg' : 'lb')}>
          <Scales size={ICON_SIZES.xxl} color={COLORS.text} />
          <Text style={styles.title}>Weight unit</Text>
          <Text style={styles.value}>{unit === 'lb' ? 'lbs' : 'kg'}</Text>
        </Pressable>
        <Pressable style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={() => router.push('/gym')}>
          <MapPin size={ICON_SIZES.xxl} color={COLORS.text} />
          <Text style={styles.title}>{GYM_LABELS.settingsRow}</Text>
          <Text style={styles.value} numberOfLines={1}>
            {gym ?? GYM_LABELS.notSet}
          </Text>
          <CaretRight size={ICON_SIZES.md} color={COLORS.textSecondary} style={styles.caret} />
        </Pressable>
        <Text style={styles.section}>Body</Text>
        <Pressable style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={() => router.push('/reminders')}>
          <Bell size={ICON_SIZES.xxl} color={COLORS.text} />
          <Text style={styles.title}>Reminders</Text>
          <CaretRight size={ICON_SIZES.md} color={COLORS.textSecondary} />
        </Pressable>
        <Text style={styles.section}>Data</Text>
        <Pressable style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={() => router.push('/import-hevy')}>
          <FileArrowDown size={ICON_SIZES.xxl} color={COLORS.text} />
          <Text style={styles.title}>Import from Hevy</Text>
          <CaretRight size={ICON_SIZES.md} color={COLORS.textSecondary} />
        </Pressable>
        <Pressable style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={() => router.push('/sync')}>
          <Desktop size={ICON_SIZES.xxl} color={COLORS.text} />
          <Text style={styles.title}>Sync with PC</Text>
          <CaretRight size={ICON_SIZES.md} color={COLORS.textSecondary} />
        </Pressable>
        <Text style={styles.section}>About</Text>
        <View style={styles.row}>
          <Info size={ICON_SIZES.xxl} color={COLORS.text} />
          <Text style={styles.title}>Version</Text>
          <Text style={styles.value}>{Application.nativeApplicationVersion}</Text>
        </View>
        <Pressable style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={checkNow}>
          <ArrowsClockwise size={ICON_SIZES.xxl} color={COLORS.text} />
          <Text style={styles.title}>Check for updates</Text>
          {checkText ? <Text style={styles.value}>{checkText}</Text> : <CaretRight size={ICON_SIZES.md} color={COLORS.textSecondary} />}
        </Pressable>
        <View style={styles.row}>
          <Clock size={ICON_SIZES.xxl} color={COLORS.text} />
          <Text style={styles.title}>Check automatically</Text>
          <Toggle label="Check automatically" value={autoCheck} onChange={toggleAutoCheck} />
        </View>
      </ScrollView>
    </Screen>
  );
}

// Measured on settings.jpg (2.625 px/dp): black 53dp section band with a grey
// label, 60dp grey rows, icon at 16, title at 57.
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
  pressed: {
    opacity: 0.7,
  },
  title: {
    flex: 1,
    marginLeft: SPACE.lg,
    ...TYPE.row,
  },
  value: {
    flexShrink: 1,
    ...TYPE.row,
    color: COLORS.textSecondary,
  },
  caret: {
    marginLeft: SPACE.sm,
  },
});
