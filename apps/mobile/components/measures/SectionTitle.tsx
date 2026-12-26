import { StyleSheet, Text } from 'react-native';

import { COLORS, TYPE } from '@/constants/theme';
import { SPACE } from '@/constants/layout';
import type { SectionTitleProps } from './types';

// A grey title over a part of the page.
export function SectionTitle({ title }: SectionTitleProps) {
  return <Text style={styles.title}>{title}</Text>;
}

const styles = StyleSheet.create({
  title: {
    marginTop: SPACE.xxl,
    marginBottom: SPACE.sm,
    ...TYPE.body,
    color: COLORS.textSecondary,
  },
});
