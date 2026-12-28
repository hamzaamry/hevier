import { useRef } from 'react';
import type { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Play } from 'phosphor-react-native/src/icons/Play';

import { ICON_SIZES } from '@/constants/sizes';
import { COLORS } from '@/constants/theme';
import { daysLeftLabel, monthName } from '@/lib/recap/text';
import { PhotoPill } from './PhotoPill';
import type { RecapButtonProps } from './types';

// "▶ November · 5 days left": plays the month (app/recap.tsx), which grows from here.
export function RecapButton({ month, onBlue }: RecapButtonProps) {
  const router = useRouter();
  const pill = useRef<View>(null);
  const play = () =>
    pill.current?.measureInWindow((x, y, width, height) =>
      // navigate, not push: a double tap opens it once.
      router.navigate({ pathname: '/recap', params: { x, y, width, height } })
    );
  const color = onBlue ? COLORS.primary : COLORS.white;
  return (
    <PhotoPill
      ref={pill}
      icon={<Play size={ICON_SIZES.md} color={color} weight="fill" />}
      label={monthName(month)}
      detail={daysLeftLabel(month)}
      color={onBlue ? COLORS.white : COLORS.primary}
      textColor={color}
      onPress={play}
    />
  );
}
