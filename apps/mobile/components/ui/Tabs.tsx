import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, TYPE } from '@/constants/theme';
import { TABS_SIZES } from '@/constants/sizes';
import type { TabsProps } from './types';

// Equal tabs under the header, grey, a blue line under the open one
// (Summary / History / How to, Front / Side / Back).
export function Tabs<K extends string>({ tabs, labels, tab, onTab }: TabsProps<K>) {
  return (
    <View style={styles.tabs}>
      {tabs.map((key) => (
        <Pressable key={key} style={styles.tab} onPress={() => onTab(key)} accessibilityRole="tab" accessibilityState={{ selected: tab === key }}>
          <Text style={[styles.tabLabel, tab === key && styles.tabLabelOn]}>{labels[key]}</Text>
          {tab === key && <View style={styles.tabLine} />}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
  },
  tab: {
    flex: 1,
    height: TABS_SIZES.height,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    ...TYPE.body,
    color: COLORS.textSecondary,
  },
  tabLabelOn: {
    color: COLORS.primary,
  },
  tabLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: TABS_SIZES.lineHeight,
    backgroundColor: COLORS.primary,
  },
});
