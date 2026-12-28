import { StyleSheet, Text, View } from 'react-native';

import { DISTRIBUTION_COLORS, TYPE } from '@/constants/theme';
import { RADIUS, SPACE } from '@/constants/layout';
import { STATISTICS_SIZES } from '@/constants/sizes';
import { balanceLabel } from '@/lib/training/pushPull';
import { STATS_STYLES } from './styles';
import type { PushPullBarProps } from './types';

// Push against pull, in sets a week.
export function PushPullBar({ push, pull }: PushPullBarProps) {
  return (
    <View>
      <Text style={STATS_STYLES.section} accessibilityRole="header">
        Push and pull: {balanceLabel(push, pull).toLowerCase()}
      </Text>
      {push + pull > 0 && (
        <>
          <View style={styles.split}>
            {push > 0 && <View style={[styles.part, { flex: push, backgroundColor: DISTRIBUTION_COLORS.push }]} />}
            {pull > 0 && <View style={[styles.part, { flex: pull, backgroundColor: DISTRIBUTION_COLORS.pull }]} />}
          </View>
          <View style={styles.numbers} accessible>
            <Text style={TYPE.callout}>Push {push.toFixed(1)}</Text>
            <Text style={TYPE.callout}>Pull {pull.toFixed(1)}</Text>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  split: {
    marginTop: SPACE.xs,
    flexDirection: 'row',
    gap: SPACE.xxs,
  },
  part: {
    height: STATISTICS_SIZES.bar,
    borderRadius: RADIUS.xs,
  },
  numbers: {
    marginTop: SPACE.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
