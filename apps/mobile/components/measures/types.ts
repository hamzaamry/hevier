import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import type { ChangeRow, MeasureEntry, MeasureKind, MeasureUnit, PhotoDay, Pose, ProgressPhoto, StrengthRow, TapeKind } from '@/types/body';

// Props of the Body screens' pieces (app/body/).

export interface SectionTitleProps {
  title: string;
  onTitle?: () => void; // with a › after the title
  action?: string; // blue, on the right
  onAction?: () => void;
}

export interface ChangeColumn {
  label: string;
  onPress?: () => void; // a blue label that opens something
}

export interface ChangeTableProps {
  rows: ChangeRow[];
  first?: ChangeColumn;
  now?: ChangeColumn;
  lead?: string; // over the names
  selected?: string; // the key of the blue row
  onSelect?: (key: string) => void;
}

export interface MeasureHistoryProps {
  kind: MeasureKind;
  entries: MeasureEntry[];
  unit: MeasureUnit;
  failed: boolean; // the last delete
  onDelete: (id: string) => void;
}

export interface PhotoStripProps {
  days: PhotoDay[];
  onOpen: (photo: ProgressPhoto) => void;
}

export interface StrengthListProps {
  rows: StrengthRow[];
}

export interface PhotoProps {
  uri: string;
  // Decoded at the size it is drawn, for small pictures.
  thumbnail?: boolean;
  contain?: boolean;
  style?: StyleProp<ViewStyle>;
}

export interface MeasureRowProps {
  kind: MeasureKind;
  unit: MeasureUnit;
  previous: number | null;
  value: number | undefined; // undefined: untouched, not saved
  hint: number | null; // grey in the box until then, in the unit
  open: boolean;
  onOpen: (kind: MeasureKind) => void;
  onTick: (kind: MeasureKind) => void;
}

export interface MeasurePanelProps {
  kind: MeasureKind;
  unit: MeasureUnit;
  shown: number; // the value on the ruler, in the unit
  entered: boolean; // it will be saved
  last: boolean;
  typing: boolean;
  onTyping: (typing: boolean) => void;
  onChange: (stored: number | undefined) => void;
  onNext: () => void;
}

export interface RulerProps {
  kind: MeasureKind;
  unit: MeasureUnit;
  value: number;
  onChange: (value: number) => void;
}

export interface TapeFigureProps {
  kind: TapeKind;
}

export interface PoseFramesProps {
  drafts: Partial<Record<Pose, string>>;
  previous: PhotoDay['photos'];
  loading: Pose | null; // its new photo is being read
  onPress: (pose: Pose) => void;
}

export interface ProgressCameraProps {
  start: Pose;
  drafts: Partial<Record<Pose, string>>;
  previous: PhotoDay['photos'];
  // Keeps the photo; rejects when it couldn't be read.
  onUse: (pose: Pose, uri: string) => Promise<void>;
  onGallery: (pose: Pose) => void;
  onClose: () => void;
}

export interface CameraReviewProps {
  uri: string;
  pose: Pose;
  previous?: ProgressPhoto;
  busy: boolean;
  error: string | null;
  onRetake: () => void;
  onUse: () => void;
}

export interface CameraActionProps {
  label: string;
  icon?: ReactNode;
  onPress: () => void;
  disabled?: boolean;
}

export interface ComparePhotosProps {
  older: ProgressPhoto;
  newer: ProgressPhoto;
}

export interface PhotoDateSheetProps {
  visible: boolean;
  photos: ProgressPhoto[];
  selected?: string;
  onPick: (id: string) => void;
  onDismiss: () => void;
}
