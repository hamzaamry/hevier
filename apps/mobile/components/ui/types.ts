import type { ReorderItem } from '@/types/ui';
import type { ActiveWorkout } from '@/types/workout';
import type { AnimatedProps, SharedValue } from 'react-native-reanimated';
import type { IconProps } from 'phosphor-react-native';
import type { ComponentType, ReactElement, ReactNode, RefObject } from 'react';
import type { KeyboardTypeOptions, StyleProp, View, ViewProps, ViewStyle } from 'react-native';
import type { BUTTON_SIZES, BUTTON_VARIANTS, STAT_SIZES } from '@/constants/ui';

// Props of the shared screen pieces in components/ui/.

// Screen: a plain View, filled with the app background.
export type ScreenProps = ViewProps;

// Button: its fill (primary blue, secondary grey, neutral lighter grey, outline blue border).
export type ButtonVariant = (typeof BUTTON_VARIANTS)[number];

// Button: its height (normal 44, compact 40).
export type ButtonSize = (typeof BUTTON_SIZES)[number];

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  // Drawn left of the label (a + for Add Set / Add Exercise).
  icon?: ReactNode;
  // Red label, for Discard Workout.
  danger?: boolean;
  disabled?: boolean;
  // A spinner instead of the label, and no taps, while busy.
  busy?: boolean;
  // Its place and width in the screen (margins, flex, position).
  style?: StyleProp<ViewStyle>;
}

export interface EmptyStateProps {
  // The grey sentence: "No workouts yet".
  message: string;
  // A bold line above it: "Can't find squat".
  title?: string;
  // A picture above everything (the routine editor's barbell).
  icon?: ReactNode;
  // A button under the message.
  action?: ReactNode;
  // A small left-aligned note inside a section, instead of a centred block.
  note?: boolean;
  // Its spacing in the screen.
  style?: StyleProp<ViewStyle>;
}

export interface PillProps {
  label: string;
  // Filled blue when on.
  active: boolean;
  clear?: boolean; // see-through when off, for a coloured background
  onPress: () => void;
}

export interface MetricPillsProps<K extends string | number> {
  options: readonly { key: K; label: string }[];
  // The key of the pill that is on.
  value: K;
  onChange: (key: K) => void;
  // Lets the pills go onto a second line (the exercise page has four).
  wrap?: boolean;
  clear?: boolean;
  style?: StyleProp<ViewStyle>;
}

// Stat: small (workout cards, Log Workout), medium (Profile), large (Save Workout).
export type StatSize = (typeof STAT_SIZES)[number];

export interface StatProps {
  label: string;
  value: string;
  size?: StatSize;
  // Blue value (the Duration you can tap).
  blue?: boolean;
  // Drawn before the value (the records flame).
  icon?: ReactNode;
  onPress?: () => void;
  // Its width in the row.
  style?: StyleProp<ViewStyle>;
}

export interface ActionBarProps {
  icon: ReactNode;
  label: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export interface AvatarProps {
  name: string;
  size: number;
}

export interface BottomSheetProps {
  visible: boolean;
  // Without a title (the range picker) the card sits right under the grab bar.
  title?: string;
  onDismiss: () => void;
  onClosed?: () => void;
  // Content straight on the sheet, without the rounded card (Duration sheet).
  bare?: boolean;
  children: ReactNode;
}

export interface SheetItemProps {
  icon: ReactNode;
  label: string;
  destructive?: boolean;
  first?: boolean;
  onPress: () => void;
}

export interface SheetOptionProps {
  label: string;
  // A blue ✓ on the chosen one; pickers with no current choice leave it out.
  selected?: boolean;
  first?: boolean;
  onPress: () => void;
}

export interface ConfirmDialogProps {
  visible: boolean;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  // 'danger' = red label (Delete…); 'primary' = blue button (Resume…)
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
  onDismiss?: () => void; // a tap outside or Back, when it isn't the same as Cancel (default onCancel)
}

export interface DialogButtonProps {
  label: string;
  destructive?: boolean;
  primary?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

export interface FolderAddIconProps {
  color: string;
  size?: number;
}

export interface InnerHeaderProps {
  title: string;
  onTitlePress?: () => void; // a ⌄ after the title (the Calendar's Month / Year / Multi-year)
  onBack?: () => void;
  left?: ReactNode; // replaces the ← (e.g. "Cancel" in the routine editor)
  right?: ReactNode;
  clear?: boolean; // no background, for a page with its own (SheetPage)
}

export interface RoundedSheetProps {
  scrollY: SharedValue<number>;
  covered: number; // the scroll at which it reaches the bar and goes square
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

export interface SheetPageProps<T> {
  title: string;
  right?: ReactNode;
  top: ReactNode; // on the grey
  children?: ReactNode; // on the sheet
  // A long list at the end of the sheet.
  list?: { data: T[]; keyExtractor: (item: T) => string; renderItem: (row: { item: T; index: number }) => ReactElement };
}

export interface DropdownProps {
  open: boolean;
  onToggle: () => void;
  label: string; // the row for a screen reader
  header: (arrow: ReactNode) => ReactNode;
  children: ReactNode;
}

export interface HeaderPillButtonProps {
  label: string;
  disabled?: boolean;
  onPress: () => void;
}

export interface HeaderTextLeftProps {
  label: string;
  onPress: () => void;
}

export interface HeaderTextButtonProps {
  label: string;
  onPress: () => void;
}

export interface NameDialogProps {
  visible: boolean;
  title: string;
  placeholder: string;
  onSave: (name: string) => void;
  onCancel: () => void;
  message?: string; // a line under the title
  keyboardType?: KeyboardTypeOptions; // e.g. decimal-pad for the body weight
  isValid?: (text: string) => boolean; // Save stays grey until true (default: something typed)
  cancelLabel?: string;
  onDismiss?: () => void; // a tap outside or Back, when it isn't the same as Cancel (default onCancel)
}

export interface ReorderListProps {
  items: ReorderItem[];
  onChange: (items: ReorderItem[]) => void;
}

export interface DragHandleProps {
  onStart: () => void;
  onMove: (dy: number) => void;
  onEnd: () => void;
}

export interface SwipeToDeleteProps {
  onDelete: () => void;
  rowStyle?: ViewStyle | (ViewStyle | false | null | undefined)[];
  children: ReactNode;
}

export interface GlassProps {
  page: RefObject<View | null>; // what the glass blurs (a BlurTargetView)
}

export type GlassTabBarProps = GlassProps;

export interface TabButtonProps {
  name: 'index' | 'workout' | 'profile';
  index: number;
  selected: boolean;
  onTouch: (index: number) => void;
}

export interface TabFaceProps {
  Icon: ComponentType<IconProps>;
  label: string;
  index: number;
  filled: boolean;
  selected: boolean;
  small: SharedValue<number>; // 1 when the bar is shrunk to one button
  lens: SharedValue<{ left: number; width: number; top: number }>;
  hop: SharedValue<number>; // 1 at the top of the icon's little move
}

export interface RiseProps {
  place: number;
  off?: boolean;
  exiting?: AnimatedProps<ViewProps>['exiting'];
  children: ReactNode;
}

export interface WorkoutPillProps extends GlassProps {
  small: SharedValue<number>;
  hidden: boolean;
}

export interface PillTimeProps {
  workout: ActiveWorkout;
  resting: boolean;
}

export interface TabHeaderProps {
  title: string;
  onTitlePress?: () => void;
  right?: ReactNode;
  divider?: boolean;
}

export interface HeaderIconButtonProps {
  children: ReactNode;
  onPress?: () => void;
}

export interface ToggleProps {
  label: string; // for screen readers
  value: boolean;
  onChange: (value: boolean) => void;
}

export interface WheelPickerProps {
  items: string[];
  index: number;
  onChange: (index: number) => void;
  width?: number;
  flex?: number;
}

export interface SearchFieldProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  autoFocus?: boolean;
  maxLength?: number;
}

export interface FormRowProps {
  icon: ReactNode;
  label: string;
  value: string;
  disabled?: boolean;
  onPress: () => void;
}

export interface TabsProps<K extends string> {
  tabs: readonly K[];
  labels: Record<K, string>;
  tab: K;
  onTab: (tab: K) => void;
}
