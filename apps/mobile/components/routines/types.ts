import type { ReactNode } from 'react';
import type { LayoutChangeEvent, View } from 'react-native';
import type { Gesture } from 'react-native-gesture-handler';
import type Animated from 'react-native-reanimated';
import type { SharedValue, useAnimatedRef } from 'react-native-reanimated';
import type { StartFlight } from '@/types/workout';
import type { DragListItem, RoutineHistory, RoutineSummary } from '@/types/routine';

// Props of the routines components (components/routines/).

export interface DragItemProps {
  drag: RoutineDrag;
  index: number;
  draggable?: boolean;
  folding: boolean; // a folder is opening or closing: slide to the new place
  children: ReactNode;
}

export interface MoreButtonProps {
  onPress?: () => void;
}

export interface FolderHeaderProps {
  title: string;
  collapsed: boolean;
  onToggle: () => void;
  onMore?: () => void;
}

export interface RoutineCardProps {
  routine: RoutineSummary;
  history?: RoutineHistory; // none = never done
  next: boolean; // the cycle's next routine
  highlight: boolean; // a blue Start
  onPress: () => void;
  onStart: (flight: StartFlight | null) => void; // where the card was, for the opening; null = open plainly
  onMore: () => void;
}

export interface AddRoutineBoxProps {
  onPress: () => void;
}

export interface RoutineMenuProps {
  routine: { id: string; name: string } | null;
  onClose: () => void;
  onDuplicated: () => void;
  onDeleted: () => void;
}

export interface Box {
  y: number; // in the list's content
  h: number; // with the card's bottom margin
}

export interface RoutineDrag {
  dragging: SharedValue<number>; // index of the lifted card, -1 = none
  target: SharedValue<number>; // insertion point among the other items
  ghostReady: SharedValue<boolean>; // the copy under the finger is drawn
  boxes: SharedValue<Box[]>;
  onItemLayout: (index: number, e: LayoutChangeEvent) => void;
  pan: (index: number) => ReturnType<typeof Gesture.Pan>;
  // The list's onLayout and onContentSizeChange.
  onListLayout: (e: LayoutChangeEvent) => void;
  onContentSize: (width: number, height: number) => void;
}

// What useRoutineDrag needs: the flat list, what a drop does, and how to draw
// the copy under the finger.
export interface RoutineDragOptions {
  items: DragListItem[];
  covered: number; // how much of the list's bottom the floating tab bar hides
  onDrop: (routineId: string, folderId: string | null, index: number) => void;
  renderGhost: (routineId: string) => ReactNode;
}

export interface RoutineDragResult {
  drag: RoutineDrag; // stable while the number of items stays the same
  overlay: ReactNode;
  scrollRef: ReturnType<typeof useAnimatedRef<Animated.ScrollView>>;
  listRef: ReturnType<typeof useAnimatedRef<View>>;
}

// CardEnter
export type CardEnterProps = { place: number; children: ReactNode };
