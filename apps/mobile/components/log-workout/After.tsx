import { useEffect, useState } from 'react';
import type { AfterProps } from './types';

// Shows its children once `ms` have passed: a baked fire plays from when it appears.
export function After({ ms, children }: AfterProps) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setOn(true), ms);
    return () => clearTimeout(timer);
  }, [ms]);
  return on ? children : null;
}
