import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';

import { BodyOverview } from '@/components/measures/BodyOverview';
import { LogHistory } from '@/components/measures/LogHistory';
import { PhotoDays } from '@/components/measures/PhotoDays';
import { Button } from '@/components/ui/Button';
import { HeaderPillButton, InnerHeader } from '@/components/ui/InnerHeader';
import { Screen } from '@/components/ui/Screen';
import { Tabs } from '@/components/ui/Tabs';
import { BODY_TABS, MEASURE_KINDS } from '@/constants/body';
import { BODY_TAB_LABELS } from '@/constants/labels';
import { LAYOUT, SPACE } from '@/constants/layout';
import { COLORS, LINE_HEIGHTS, TYPE } from '@/constants/theme';
import { useBodyLog } from '@/hooks/useBodyLog';
import type { BodyTab } from '@/types/body';

const TAB_CONTENT = { overview: BodyOverview, photos: PhotoDays, history: LogHistory };

// Profile → Body: where things stand, every photo, and every log to edit.
export default function BodyScreen() {
  const router = useRouter();
  const { log } = useBodyLog();
  const [tab, setTab] = useState<BodyTab>('overview');
  const empty = log !== null && log.photos.length === 0 && MEASURE_KINDS.every((kind) => log.entries[kind].length === 0);
  const openLog = () => router.push('/body/log');
  const Content = TAB_CONTENT[tab];

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <InnerHeader title="Body" right={<HeaderPillButton label="Log" onPress={openLog} />} />
      {empty && (
        <View style={styles.empty}>
          <Text style={TYPE.titleSemibold}>Nothing logged yet</Text>
          <Text style={styles.emptyText}>
            Log your weight, a few tape measurements and photos. Do it every week or two and the changes show up here.
          </Text>
          <Button label="Log measurements" onPress={openLog} />
        </View>
      )}
      {log && !empty && (
        <>
          <Tabs tabs={BODY_TABS} labels={BODY_TAB_LABELS} tab={tab} onTab={setTab} />
          <Content log={log} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: {
    padding: LAYOUT.screenMargin,
    paddingTop: SPACE.xl,
  },
  emptyText: {
    marginTop: SPACE.sm,
    marginBottom: SPACE.xl,
    ...TYPE.body,
    lineHeight: LINE_HEIGHTS.normal,
    color: COLORS.textSecondary,
  },
});
