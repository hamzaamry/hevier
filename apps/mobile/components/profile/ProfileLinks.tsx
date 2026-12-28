import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CalendarDots } from 'phosphor-react-native/src/icons/CalendarDots';
import { ChartLineUp } from 'phosphor-react-native/src/icons/ChartLineUp';
import { PersonSimple } from 'phosphor-react-native/src/icons/PersonSimple';

import { WorkoutIcon } from '@/components/ui/WorkoutIcon';
import { SPACE } from '@/constants/layout';
import { ICON_SIZES, PROFILE_TAB_SIZES } from '@/constants/sizes';
import { COLORS, TYPE } from '@/constants/theme';
import { PRESSED_OPACITY } from '@/constants/ui';
import type { ProfileLinkProps } from './types';

const icon = { size: ICON_SIZES.xxl, weight: 'light', color: COLORS.text } as const;

export function ProfileLinks() {
  const router = useRouter();
  return (
    <View style={styles.links}>
      <Link icon={<ChartLineUp {...icon} />} label="Statistics" onPress={() => router.push('/statistics')} />
      <Link icon={<WorkoutIcon color={COLORS.text} />} label="Exercises" onPress={() => router.push('/exercises')} />
      <Link icon={<PersonSimple {...icon} />} label="Body" onPress={() => router.push('/body')} />
      <Link icon={<CalendarDots {...icon} />} label="Calendar" onPress={() => router.push('/calendar')} />
    </View>
  );
}

function Link({ icon: picture, label, onPress }: ProfileLinkProps) {
  return (
    <Pressable style={({ pressed }) => [styles.link, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <View style={styles.icon}>{picture}</View>
      <Text style={[TYPE.captionMedium, styles.label]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.4}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  links: {
    flexDirection: 'row',
    marginTop: SPACE.md,
    marginHorizontal: -SPACE.sm,
  },
  link: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACE.sm,
    gap: SPACE.xs,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
  label: {
    alignSelf: 'stretch',
    textAlign: 'center',
  },
  icon: {
    height: PROFILE_TAB_SIZES.linkIcon,
    justifyContent: 'center',
  },
});
