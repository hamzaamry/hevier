import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera } from 'phosphor-react-native/src/icons/Camera';

import { Shade } from '@/components/ui/Shade';
import { SPACE } from '@/constants/layout';
import { ICON_SIZES, PROFILE_TAB_SIZES as S } from '@/constants/sizes';
import { COLORS, FONTS, withAlpha } from '@/constants/theme';
import { homeTextWidth } from '@/lib/home/layout';
import { initials, pillsFit } from '@/lib/profile';
import { daysLeftLabel, monthName } from '@/lib/recap/text';
import { useProfilePhoto, useProfilePhotoRead } from '@/stores/profilePhoto';
import { PhotoPill } from './PhotoPill';
import { RecapButton } from './RecapButton';
import type { ProfilePhotoProps } from './types';

const ADD = 'Add photo';

// The top of Profile: the photo, or the initials on blue. It stays still while the sheet slides over it.
export function ProfilePhoto({ name, width, height, scrollY, recap, onPhoto }: ProfilePhotoProps) {
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const photo = useProfilePhoto();
  const read = useProfilePhotoRead();
  const pinned = useAnimatedStyle(() => ({ transform: [{ translateY: Math.min(height, Math.max(0, scrollY.get())) }] }));
  const letters = initials(name);
  const size = Math.min(height * S.initials, (width - 2 * SPACE.xl) / homeTextWidth(letters || ' ', 1, S.initialsSpacing));
  const fits = !recap || pillsFit([monthName(recap), daysLeftLabel(recap) ?? '', ADD], width - 2 * SPACE.lg, fontScale);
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
            <Shade from="top" width={width} height={insets.top + SPACE.xl} style={styles.shade} />
          </>
        )}
        {read && !photo && (
          <View style={[styles.initials, { top: insets.top }]}>
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              // The size is only a guess for letters the width table doesn't know (Arabic, Chinese, emoji).
              adjustsFontSizeToFit
              minimumFontScale={0.2}
              style={{ fontFamily: FONTS.semibold, fontSize: size, letterSpacing: size * S.initialsSpacing, color: COLORS.white, textAlign: 'center' }}>
              {letters}
            </Text>
          </View>
        )}
      </Pressable>
      <View style={styles.pills} pointerEvents="box-none">
        {read && recap && <RecapButton month={recap} onBlue={!photo} />}
        {read && !photo && (
          <PhotoPill icon={<Camera size={ICON_SIZES.lg} color={COLORS.white} />} label={ADD} iconOnly={!fits} color={withAlpha(COLORS.black, 0.3)} onPress={onPhoto} style={styles.add} />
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
    paddingHorizontal: SPACE.xl,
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
