import type { ReactNode } from 'react';
import type { MuscleGroup } from '@/types/muscles';
import type { BodyDiagram } from '@musclemap/assets';

// Props of the body components (components/body/).

export interface BodyFigureProps {
  shades: Map<MuscleGroup, string>;
  legend: LegendItem[];
  height?: number;
}

export interface LegendProps {
  items: LegendItem[];
}

export interface SideProps {
  diagram: BodyDiagram;
  colorOf: Map<string, string>;
  height: number;
  crop?: { x: number; y: number; w: number; h: number }; // the part shown, in the picture's px (default: the whole body)
  children?: ReactNode; // drawn on top, in the same px
}

export interface MuscleMapBodyProps {
  colorOf: Map<string, string>;
  height: number;
  vertical?: boolean;
}

export interface LegendItem {
  color: string;
  label: string;
  range?: string; // grey, on the right
}
