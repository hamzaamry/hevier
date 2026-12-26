import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Divider } from '@/components/ui/Divider';
import { SwipeToDelete } from '@/components/ui/SwipeToDelete';
import { BODY_LIMITS } from '@/constants/body';
import { DELETE_FAILED, MEASURE_LABELS } from '@/constants/labels';
import { COLORS, TYPE } from '@/constants/theme';
import { SPACE } from '@/constants/layout';
import { SIZES } from '@/constants/sizes';
import { measureLabel } from '@/lib/domain/measures';
import { fullDate } from '@/lib/format/date';
import { SectionTitle } from './SectionTitle';
import type { MeasureHistoryProps } from './types';

// Every value of one measurement, newest first; swipe left to delete.
export function MeasureHistory({ kind, entries, unit, failed, onDelete }: MeasureHistoryProps) {
  const [all, setAll] = useState(false);
  const shown = all ? entries : entries.slice(0, BODY_LIMITS.historyRows);
  return (
    <>
      <SectionTitle title={`${MEASURE_LABELS[kind]} history`} />
      {failed && <Text style={styles.error}>{DELETE_FAILED}</Text>}
      {entries.length === 0 && <Text style={styles.empty}>Nothing logged yet.</Text>}
      {shown.map((e) => (
        <View key={e.id}>
          <SwipeToDelete rowStyle={styles.row} onDelete={() => onDelete(e.id)}>
            <Text style={TYPE.body}>{fullDate(new Date(e.loggedAt))}</Text>
            <Text style={TYPE.bodySemibold}>{measureLabel(e.value, unit)}</Text>
          </SwipeToDelete>
          <Divider />
        </View>
      ))}
      {shown.length < entries.length && (
        <Pressable style={styles.more} onPress={() => setAll(true)}>
          <Text style={styles.moreLabel}>Show {entries.length - shown.length} more</Text>
        </Pressable>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  empty: {
    ...TYPE.caption,
    color: COLORS.textSecondary,
  },
  error: {
    ...TYPE.caption,
    color: COLORS.danger,
  },
  row: {
    height: SIZES.formRowHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
  },
  more: {
    paddingVertical: SPACE.lg,
  },
  moreLabel: {
    ...TYPE.body,
    color: COLORS.primary,
  },
});
