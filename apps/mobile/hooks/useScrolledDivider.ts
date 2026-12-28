import { useCallback, useRef, useState } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import { followTabScroll } from '@/stores/tabBarStore';

// A tab header's divider shows once its list is scrolled down (Home, Workout, Profile).
// It only changes at the top: setState on the flip, not on every scroll event.
// The floating tab bar follows the same scroll.
export function useScrolledDivider() {
  const [scrolled, setScrolled] = useState(false);
  const scrolledRef = useRef(false);
  const lastY = useRef(0);
  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { y } = e.nativeEvent.contentOffset;
    followTabScroll(y, y - lastY.current);
    lastY.current = y;
    const now = y > 0;
    if (now !== scrolledRef.current) {
      scrolledRef.current = now;
      setScrolled(now);
    }
  }, []);
  return { scrolled, onScroll };
}
