import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Divider } from '@/components/ui/Divider';
import { SheetPage } from '@/components/ui/SheetPage';
import { Toggle } from '@/components/ui/Toggle';
import { MEASURE_KINDS } from '@/constants/body';
import { MEASURE_LABELS } from '@/constants/labels';
import { SIZES } from '@/constants/sizes';
import { STATS_COLORS, TYPE } from '@/constants/theme';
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
    <SheetPage title="Measurements" top={<Text style={styles.help}>Turning one off hides it. Its history is kept.</Text>}>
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
    </SheetPage>
  );
}

const styles = StyleSheet.create({
  help: {
    ...TYPE.body,
    color: STATS_COLORS.quiet,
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
