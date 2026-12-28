import { StyleSheet } from 'react-native';

// Shared by the posters.
export const poster = StyleSheet.create({
  fill: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  at: {
    position: 'absolute',
  },
  center: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
});
