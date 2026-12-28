import type { ReactNode } from 'react';
import type { BodyDiagram } from '@musclemap/assets';

// Props of the body components (components/body/).

export interface SideProps {
  diagram: BodyDiagram;
  colorOf: Map<string, string>;
  height: number;
  crop?: { x: number; y: number; w: number; h: number }; // the part shown, in the picture's px (default: the whole body)
  children?: ReactNode; // drawn on top, in the same px
  focus?: BodyFocus | null;
  onPress?: (group: string) => void;
}

// The muscles that stand out: the others fade, or these get a white edge.
export interface BodyFocus {
  groups: ReadonlySet<string>;
  fade: boolean;
}
