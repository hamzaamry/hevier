import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera } from 'phosphor-react-native/src/icons/Camera';

import { SPACE } from '@/constants/layout';
import { ICON_SIZES, PROFILE_TAB_SIZES as S } from '@/constants/sizes';
import { COLORS, FONTS, withAlpha } from '@/constants/theme';
import { homeTextWidth } from '@/lib/home/layout';
import { initials } from '@/lib/profile';
import { useProfilePhoto, useProfilePhotoRead } from '@/stores/profilePhoto';
import { PhotoPill } from './PhotoPill';
import type { ProfilePhotoProps } from './types';

// The top of Profile: the photo, or the initials on blue. It stays still while the sheet slides over it.
export function ProfilePhoto({ name, width, height, scrollY, onPhoto }: ProfilePhotoProps) {
  const insets = useSafeAreaInsets();
  const photo = useProfilePhoto();
  const read = useProfilePhotoRead();
  const pinned = useAnimatedStyle(() => ({ transform: [{ translateY: Math.min(height, Math.max(0, scrollY.get())) }] }));
  const letters = initials(name);
  const size = Math.min(height * S.initials, (width - 2 * SPACE.xl) / homeTextWidth(letters || ' ', 1, S.initialsSpacing));
  return (
    <Animated.View style={[{ width, height, backgroundColor: read && !photo ? COLORS.primary : COLORS.surface }, pinned]}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onPhoto}
        accessibilityRole="button"
        accessibilityLabel={photo ? 'Profile photo' : 'Add a profile photo'}>
        {photo && (
          <>
            <Image source={{ uri: photo }} style={{ width, height: width }} />
            {/* The clock stays readable on a bright photo. */}
            <Svg style={styles.shade} width={width} height={insets.top + SPACE.xl}>
              <Defs>
                <LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={COLORS.black} stopOpacity={0.45} />
                  <Stop offset="1" stopColor={COLORS.black} stopOpacity={0} />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height="100%" fill="url(#shade)" />
            </Svg>
          </>
        )}
        {read && !photo && (
          <View style={[styles.initials, { top: insets.top }]}>
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              style={{ fontFamily: FONTS.semibold, fontSize: size, letterSpacing: size * S.initialsSpacing, color: COLORS.white }}>
              {letters}
            </Text>
          </View>
        )}
      </Pressable>
      <View style={styles.pills} pointerEvents="box-none">
        {read && !photo && (
          <PhotoPill icon={<Camera size={ICON_SIZES.lg} color={COLORS.white} />} label="Add photo" color={withAlpha(COLORS.black, 0.3)} onPress={onPhoto} style={styles.add} />
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shade: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  initials: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: S.corner + SPACE.lg + S.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pills: {
    position: 'absolute',
    left: SPACE.lg,
    right: SPACE.lg,
    bottom: S.corner + SPACE.lg,
    flexDirection: 'row',
    gap: SPACE.sm,
  },
  add: {
    marginLeft: 'auto',
  },
});
