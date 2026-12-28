import { StyleSheet } from 'react-native';

import { COLORS, LINE_HEIGHTS, STATS_COLORS, TYPE } from '@/constants/theme';
import { SPACE } from '@/constants/layout';

// Text the Statistics pages share.
export const STATS_STYLES = StyleSheet.create({
  title: {
    ...TYPE.headingSemibold,
    lineHeight: LINE_HEIGHTS.loose,
  },
  section: {
    marginTop: SPACE.xxl,
    marginBottom: SPACE.sm,
    ...TYPE.headingSemibold,
    lineHeight: LINE_HEIGHTS.loose,
  },
  quiet: {
    ...TYPE.small,
    lineHeight: LINE_HEIGHTS.snug,
    color: COLORS.textSecondary,
  },
  // On the grey top.
  quietTop: {
    ...TYPE.small,
    lineHeight: LINE_HEIGHTS.snug,
    color: STATS_COLORS.quiet,
  },
  value: {
    ...TYPE.calloutSemibold,
  },
});
