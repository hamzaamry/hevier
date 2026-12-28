import type { ReactNode, Ref } from 'react';
import type { StyleProp, View, ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import type { Profile, ProfileSession } from '@/types/profile';
import type { RecapMonth } from '@/types/recap';

// Props and local types of the Profile tab pieces (components/profile/).

// The scroll position that moves the photo, the sheet's corners and the bar.
interface Scrolled {
  scrollY: SharedValue<number>;
  covered: number; // the scroll at which the sheet reaches the bar
}

export interface ProfileHeaderProps extends Scrolled {
  profile: Profile;
  now: number; // "today", refreshed on every visit
  width: number;
  photoHeight: number;
  onPhoto: () => void;
}

export interface ProfilePhotoProps extends Pick<Scrolled, 'scrollY'> {
  name: string;
  width: number;
  height: number;
  recap: RecapMonth | null; // no button while there is nothing to tell
  onPhoto: () => void;
}

export interface RecapButtonProps {
  month: RecapMonth;
  onBlue: boolean; // on the page without a photo
}

export interface ProfileBarProps extends Scrolled {
  name: string;
}

export interface PhotoPillProps {
  ref?: Ref<View>;
  icon: ReactNode;
  label: string;
  detail?: string | null; // lighter, after the label
  iconOnly?: boolean; // no room for the label: only a screen reader gets it
  color: string;
  textColor?: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

export interface ProfileLinkProps {
  icon: ReactNode;
  label: string;
  onPress: () => void;
}

export interface ProfileChartProps {
  sessions: ProfileSession[];
  now: number;
}
