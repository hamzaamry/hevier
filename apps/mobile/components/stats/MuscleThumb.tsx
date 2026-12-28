import { Image, StyleSheet } from 'react-native';

import { RADIUS } from '@/constants/layout';
import { STATISTICS_SIZES } from '@/constants/sizes';
import type { MuscleGroup } from '@/types/muscles';
import type { MuscleThumbProps } from './types';

// Cut once from the body drawing: drawing eleven bodies in a list would stutter.
const PICTURES: Partial<Record<MuscleGroup, number>> = {
  Abdominals: require('@/assets/images/muscles/abdominals.webp'),
  Abductors: require('@/assets/images/muscles/abductors.webp'),
  Adductors: require('@/assets/images/muscles/adductors.webp'),
  Biceps: require('@/assets/images/muscles/biceps.webp'),
  Calves: require('@/assets/images/muscles/calves.webp'),
  Chest: require('@/assets/images/muscles/chest.webp'),
  Forearms: require('@/assets/images/muscles/forearms.webp'),
  Glutes: require('@/assets/images/muscles/glutes.webp'),
  Hamstrings: require('@/assets/images/muscles/hamstrings.webp'),
  Lats: require('@/assets/images/muscles/lats.webp'),
  'Lower Back': require('@/assets/images/muscles/lower-back.webp'),
  Neck: require('@/assets/images/muscles/neck.webp'),
  Quadriceps: require('@/assets/images/muscles/quadriceps.webp'),
  Shoulders: require('@/assets/images/muscles/shoulders.webp'),
  Traps: require('@/assets/images/muscles/traps.webp'),
  Triceps: require('@/assets/images/muscles/triceps.webp'),
  'Upper Back': require('@/assets/images/muscles/upper-back.webp'),
};

export function MuscleThumb({ muscle }: MuscleThumbProps) {
  return <Image source={PICTURES[muscle]} style={styles.picture} />;
}

const styles = StyleSheet.create({
  picture: {
    width: STATISTICS_SIZES.thumb,
    height: STATISTICS_SIZES.thumb,
    borderRadius: RADIUS.md,
  },
});
