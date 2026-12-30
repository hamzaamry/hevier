import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { WheelPicker } from '@/components/ui/WheelPicker';
import { LAYOUT, SPACE } from '@/constants/layout';
import { DURATION_SHEET_SIZES, REMINDER_SIZES } from '@/constants/sizes';
import { COLORS, TYPE } from '@/constants/theme';
import { HOURS_PER_DAY, MINUTES_PER_HOUR } from '@/constants/time';
import { clockOf } from '@/lib/body/reminders';
import { pad2 } from '@/lib/format/duration';
import type { TimeOfDaySheetProps } from './types';

const MINUTE_STEP = 5;
const HOURS = Array.from({ length: HOURS_PER_DAY }, (_, h) => pad2(h));
const MINUTES = Array.from({ length: MINUTES_PER_HOUR / MINUTE_STEP }, (_, i) => pad2(i * MINUTE_STEP));

// A time of day on the Duration sheet's wheels. Done saves it.
export function TimeOfDaySheet({ visible, minutes, onDone, onDismiss }: TimeOfDaySheetProps) {
  const [picked, setPicked] = useState(minutes);
  // Each opening starts from the time it is given.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setPicked(minutes);
  }
  const hour = Math.floor(picked / MINUTES_PER_HOUR);
  const minute = picked % MINUTES_PER_HOUR;
  return (
    <BottomSheet visible={visible} title="Time" bare onDismiss={onDismiss}>
      <Text style={styles.value}>{clockOf(picked)}</Text>
      <View style={styles.wheels}>
        <WheelPicker items={HOURS} index={hour} width={REMINDER_SIZES.timeWheel} onChange={(h) => setPicked(h * MINUTES_PER_HOUR + minute)} />
        <Text style={styles.colon}>:</Text>
        <WheelPicker items={MINUTES} index={Math.floor(minute / MINUTE_STEP)} width={REMINDER_SIZES.timeWheel} onChange={(i) => setPicked(hour * MINUTES_PER_HOUR + i * MINUTE_STEP)} />
      </View>
      <Button label="Done" style={styles.done} onPress={() => onDone(picked)} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  value: {
    height: DURATION_SHEET_SIZES.rowHeight,
    marginTop: SPACE.lg,
    textAlign: 'center',
    textAlignVertical: 'center',
    ...TYPE.body,
    color: COLORS.primary,
  },
  wheels: {
    marginVertical: SPACE.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.lg,
  },
  colon: {
    ...TYPE.heading,
  },
  done: {
    marginHorizontal: LAYOUT.screenMargin,
    marginBottom: SPACE.lg,
  },
});
