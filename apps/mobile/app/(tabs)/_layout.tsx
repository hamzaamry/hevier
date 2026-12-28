import { useRef } from 'react';
import { StyleSheet, type View } from 'react-native';
import { BlurTargetView } from 'expo-blur';
import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';

import { GlassTabBar } from '@/components/ui/GlassTabBar';
import { COLORS } from '@/constants/theme';

// The page runs to the bottom edge and the glass bar floats over it, blurring what it covers.
export default function TabLayout() {
  const page = useRef<View>(null);
  return (
    <Tabs style={styles.tabs}>
      <BlurTargetView ref={page} style={styles.page}>
        <TabSlot />
      </BlurTargetView>
      {/* Only declares the routes; GlassTabBar draws them. */}
      <TabList style={styles.routes}>
        <TabTrigger name="index" href="/" />
        <TabTrigger name="workout" href="/workout" />
        <TabTrigger name="profile" href="/profile" />
      </TabList>
      <GlassTabBar page={page} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  page: {
    flex: 1,
  },
  routes: {
    display: 'none',
  },
});
