import type { ReactNode } from 'react';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import type { DayPosition } from '@/hooks/useDayPosition';
import type { Axis } from '@/lib/body/axis';
import type { WeightUnit } from '@/lib/format/weightUnit';
import type { DayIndex, Reading } from '@/lib/body/day';
import type { Vertex } from '@/lib/body/line';
import type { BodyPageTab, ChangeRow, MeasureKind, MeasureUnit, Pose, ProgressPhoto, ShownDay, TapeKind } from '@/types/body';

// Props of the Body screens' pieces (app/body/).

export interface BodyTabsProps {
  tab: BodyPageTab;
  under: Record<BodyPageTab, { text: string; held: boolean } | null>;
  onPhoto?: boolean; // all white, to read over any photo
  onTab: (tab: BodyPageTab) => void;
}

export interface TimelineProps {
  position: DayPosition;
  stops: string[]; // dayKeys, oldest first
  line: Vertex[];
  day: string;
  today: string;
  held: boolean; // the day has a value on the line
  todayHeld: boolean;
  label: string; // what the line is
  blocked: boolean; // something unsaved: asks before leaving the day
  onBlocked: () => void;
  onDate: () => void;
  onStep: (day: string) => void; // another day, from a button
}

export interface ScaleProps {
  position: DayPosition;
  line: Vertex[];
  readings: Reading[]; // kg, oldest first
  day: string;
  unit: MeasureUnit;
  value: number; // on the scale, in kg
  draft?: number; // not saved yet, in kg
  locked: boolean; // a past day: Edit first
  dropped: boolean; // just saved: its dot falls
  onDraft: (kg: number) => void;
}

export interface ScalePaneProps extends ScaleProps {
  typing: boolean;
  wrong: boolean; // what is typed can't be saved
  onTyping: (typing: boolean) => void;
  onWrong: (wrong: boolean) => void;
}

export interface TapePaneProps {
  position: DayPosition;
  index: DayIndex;
  axis: Axis;
  tapes: TapeKind[];
  selected?: TapeKind;
  day: string;
  today: string;
  appUnit: WeightUnit;
  pinned?: string;
  drafts: Partial<Record<MeasureKind, number>>;
  locked: boolean; // a past day: Edit first
  typing: TapeKind | null;
  wrong: boolean;
  period: number; // index in PERIODS
  onPeriod: (index: number) => void;
  onSelect: (kind: TapeKind) => void;
  onTyping: (kind: TapeKind | null) => void;
  onWrong: (wrong: boolean) => void;
  onDraft: (kind: TapeKind, cm: number) => void;
  onChoose: () => void;
}

export interface TapeProps {
  pos: SharedValue<number>;
  line: Vertex[];
  kind: TapeKind;
  unit: MeasureUnit;
  value: number | null; // cm, of the day or the last before; null: never measured by then
  start: number | null; // cm, on the start line; null: nothing to compare with
  draft?: number;
  selected: boolean;
  locked: boolean;
  typing: boolean;
  wrong: boolean;
  px: SharedValue<number>; // dp a unit, the same for all
  slide: SharedValue<number>; // how far the page follows the tape being pulled
  onPull: (pulling: boolean) => void;
  onSelect: (kind: TapeKind) => void;
  onTyping: (kind: TapeKind | null) => void;
  onWrong: (wrong: boolean) => void;
  onDraft: (kind: TapeKind, cm: number) => void;
}

export interface ValueInputProps {
  kind: MeasureKind;
  unit: MeasureUnit;
  shown: number; // in the unit
  style?: StyleProp<TextStyle>;
  onValue: (stored: number | null) => void; // null: can't be saved
  onDone: () => void;
}

export interface DayButton {
  label: string;
  onPress?: () => void; // none: a line of text
  primary?: boolean;
  small?: boolean;
  disabled?: boolean;
  name?: string; // for a screen reader
  held?: boolean;
  onHold?: (on: boolean) => void; // instead of onPress: while a finger is on it
}

export interface DayButtonsProps {
  buttons: DayButton[];
  onPhoto?: boolean; // dark, to read over any photo
  error: string | null;
}

export interface ChangeColumn {
  label: string;
  onPress?: () => void; // a blue label that opens something
}

export interface ChangeTableProps {
  rows: ChangeRow[];
  first: ChangeColumn;
  now: ChangeColumn;
  lead: string; // over the names
}

export interface PhotoProps {
  uri: string;
  // Decoded at the size it is drawn, for small pictures.
  thumbnail?: boolean;
  contain?: boolean;
  style?: StyleProp<ViewStyle>;
}

export interface PosePillsProps {
  pose: Pose;
  onPose: (pose: Pose) => void;
  style?: StyleProp<ViewStyle>;
}

interface PhotoOfDay {
  index: DayIndex;
  pose: Pose;
  day: string;
  today: string;
  pinned?: string;
  held: boolean; // shows the first photo instead
}

export interface PhotoBackProps extends PhotoOfDay {
  width: number;
  height: number;
}

export interface PhotoShadeProps {
  width: number;
  height: number;
  bottom?: boolean; // under tabs and buttons too
}

export interface PhotoPaneProps extends PhotoOfDay {
  onPose: (pose: Pose) => void;
  onOpen: (id: string) => void;
}

export interface ProgressCameraProps {
  start: Pose;
  taken: ShownDay['photos']; // that day, so it knows the next empty side
  previous: ShownDay['photos'];
  // Saves the photo; rejects when it couldn't.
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
  height: number;
}

export interface PhotoDateSheetProps {
  visible: boolean;
  photos: ProgressPhoto[];
  selected?: string;
  onPick: (id: string) => void;
  onDismiss: () => void;
}

export interface TimeOfDaySheetProps {
  visible: boolean;
  minutes: number; // after midnight
  onDone: (minutes: number) => void;
  onDismiss: () => void;
}
