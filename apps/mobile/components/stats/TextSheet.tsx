import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { LINE_HEIGHTS, STATS_COLORS, TYPE } from '@/constants/theme';
import { HIT_SLOPS, RADIUS, SPACE } from '@/constants/layout';
import { STATISTICS_SIZES } from '@/constants/sizes';
import type { HelpButtonProps, TextSheetProps } from './types';

// The ? in the bar, and the sheet it opens: what a page counts.
export function HelpButton({ onPress }: HelpButtonProps) {
  return (
    <Pressable style={styles.help} onPress={onPress} hitSlop={HIT_SLOPS.lg} accessibilityRole="button" accessibilityLabel="What is counted">
      <Text style={styles.mark} allowFontScaling={false}>
        ?
      </Text>
    </Pressable>
  );
}

export function TextSheet({ visible, title, lines, onDismiss }: TextSheetProps) {
  return (
    <BottomSheet visible={visible} title={title} onDismiss={onDismiss}>
      <View style={styles.body}>
        {lines.map((line) => (
          <Text key={line} style={styles.line}>
            {line}
          </Text>
        ))}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  help: {
    width: STATISTICS_SIZES.help,
    height: STATISTICS_SIZES.help,
    marginRight: SPACE.lg,
    borderRadius: RADIUS.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: STATS_COLORS.chip,
  },
  mark: {
    ...TYPE.smallMedium,
  },
  body: {
    padding: SPACE.lg,
    gap: SPACE.md,
  },
  line: {
    ...TYPE.body,
    lineHeight: LINE_HEIGHTS.normal,
  },
});
