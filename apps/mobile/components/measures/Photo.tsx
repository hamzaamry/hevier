import { Image, StyleSheet, View } from 'react-native';

import { COLORS } from '@/constants/theme';
import type { PhotoProps } from './types';

// A progress photo filling its box.
export function Photo({ uri, thumbnail, contain, style }: PhotoProps) {
  return (
    <View style={[styles.box, style]}>
      <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode={contain ? 'contain' : 'cover'} resizeMethod={thumbnail ? 'resize' : 'auto'} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    overflow: 'hidden',
    backgroundColor: COLORS.surface,
  },
});
