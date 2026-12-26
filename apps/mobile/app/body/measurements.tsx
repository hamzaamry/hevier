import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';

import { Divider } from '@/components/ui/Divider';
import { InnerHeader } from '@/components/ui/InnerHeader';
import { Screen } from '@/components/ui/Screen';
import { SCREEN_STYLES } from '@/components/ui/screenStyles';
import { Toggle } from '@/components/ui/Toggle';
import { MEASURE_KINDS } from '@/constants/body';
import { MEASURE_LABELS } from '@/constants/labels';
import { SPACE } from '@/constants/layout';
import { SIZES } from '@/constants/sizes';
import { COLORS, TYPE } from '@/constants/theme';
import { getTracked, saveTracked } from '@/db/body/body';
import type { MeasureKind } from '@/types/body';

// Which measurements the Body screens show. Each change is saved at once.
export default function MeasurementsScreen() {
  const [tracked, setTracked] = useState<MeasureKind[] | null>(null);

  useEffect(() => {
    getTracked()
      .then(setTracked)
      .catch((e) => console.warn('[body] load failed', e));
  }, []);

  function toggle(kind: MeasureKind) {
    if (!tracked) return;
    const next = tracked.includes(kind) ? tracked.filter((k) => k !== kind) : [...tracked, kind];
    setTracked(next);
    saveTracked(next).catch((e) => console.warn('[body] save failed', e));
  }

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <InnerHeader title="Measurements" />
      <ScrollView contentContainerStyle={SCREEN_STYLES.content}>
        <Text style={styles.help}>Turning one off hides it. Its history is kept.</Text>
        {tracked &&
          MEASURE_KINDS.filter((kind) => kind !== 'weight').map((kind) => (
            <View key={kind}>
              <View style={styles.row}>
                <Text style={styles.name}>{MEASURE_LABELS[kind]}</Text>
                <Toggle label={MEASURE_LABELS[kind]} value={tracked.includes(kind)} onChange={() => toggle(kind)} />
              </View>
              <Divider />
            </View>
          ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  help: {
    marginTop: SPACE.lg,
    marginBottom: SPACE.xs,
    ...TYPE.caption,
    color: COLORS.textSecondary,
  },
  row: {
    height: SIZES.formRowHeight,
    flexDirection: 'row',
    alignItems: 'center',
  },
  name: {
    flex: 1,
    ...TYPE.body,
  },
});
