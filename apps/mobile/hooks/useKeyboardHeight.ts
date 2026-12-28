import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// The on-screen keyboard's height, 0 when it's closed. Android draws the app
// edge to edge, so the window no longer shrinks for the keyboard
// (adjustResize): screens pad their bottom by this instead, and a scroll view
// then brings the field being typed in above the keyboard.
export function useKeyboardHeight(): number {
  const { bottom } = useSafeAreaInsets();
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => setHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  // React Native leaves the navigation bar out of the height, but the app draws behind it.
  return height && height + bottom;
}
