import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CaretRight } from 'phosphor-react-native/src/icons/CaretRight';

import { COLORS, TYPE } from '@/constants/theme';
import { HIT_SLOPS, SPACE } from '@/constants/layout';
import { ICON_SIZES } from '@/constants/sizes';
import type { SectionTitleProps } from './types';

// A grey title over a part of the page, maybe with a blue action on the right.
export function SectionTitle({ title, onTitle, action, onAction }: SectionTitleProps) {
  return (
    <View style={styles.row}>
      <Pressable style={styles.title} onPress={onTitle} disabled={!onTitle} hitSlop={HIT_SLOPS.md}>
        <Text style={styles.titleText}>{title}</Text>
        {onTitle && <CaretRight size={ICON_SIZES.xs} color={COLORS.textSecondary} />}
      </Pressable>
      {action && (
        <Pressable onPress={onAction} hitSlop={HIT_SLOPS.md}>
          <Text style={styles.action}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    marginTop: SPACE.xxl,
    marginBottom: SPACE.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs,
  },
  titleText: {
    ...TYPE.body,
    color: COLORS.textSecondary,
  },
  action: {
    ...TYPE.body,
    color: COLORS.primary,
  },
});
