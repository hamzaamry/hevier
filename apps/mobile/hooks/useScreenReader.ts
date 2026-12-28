import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

// Is a screen reader on? Null until the phone has answered.
export function useScreenReader(): boolean | null {
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => {
    let left = false;
    AccessibilityInfo.isScreenReaderEnabled().then(
      (is) => !left && setOn(is),
      () => !left && setOn(false)
    );
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setOn);
    return () => {
      left = true;
      sub.remove();
    };
  }, []);
  return on;
}
