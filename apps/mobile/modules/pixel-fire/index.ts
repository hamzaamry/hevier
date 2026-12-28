import { requireNativeView, requireOptionalNativeModule, type NativeModule } from 'expo';
import type { ComponentType } from 'react';
import type { ViewProps } from 'react-native';

export interface PixelClip {
  sheet: string;
  w: number;
  h: number;
  frames: number;
  columns: number;
  ms: number;
  loop: boolean;
  glow?: number; // ms of one breath of the light behind it
}

declare class PixelFireModule extends NativeModule {
  open(sheets: string[]): Promise<void>;
}

// Missing in builds made before it existed: they just don't burn.
const native = requireOptionalNativeModule<PixelFireModule>('PixelFire');

export const PixelFire: ComponentType<ViewProps & { clip: PixelClip }> | null = native ? requireNativeView('PixelFire') : null;

export function openSheets(sheets: string[]) {
  native?.open(sheets).catch((e) => console.warn('[pixelFire] open failed', e));
}
