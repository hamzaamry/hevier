import { StyleSheet } from 'react-native';

export const EDGE = 21;
export const HEAD = 64; // the line and the ✕, from the camera cut-out down

// Shared by the recap's pages.
export const recap = StyleSheet.create({
  at: {
    position: 'absolute',
    left: EDGE,
    right: EDGE,
  },
});
