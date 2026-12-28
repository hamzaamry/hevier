import { useCallback, useMemo, useState } from 'react';
import { useWindowDimensions, type FlatList } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import Animated, { useAnimatedRef, useScrollOffset } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProfileBar } from '@/components/profile/ProfileBar';
import { WorkoutCard } from '@/components/workout/WorkoutCard';
import { useWorkoutMenu } from '@/components/workout/WorkoutMenu';
import { Screen } from '@/components/ui/Screen';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { PROFILE_TAB_SIZES } from '@/constants/sizes';
import { LIST_RENDERING } from '@/constants/limits';
import { SCROLL_EVENTS } from '@/constants/motion';
import { getWorkoutCards } from '@/db/feed/cards';
import { getProfile } from '@/db/profile/profile';
import { dayLabel } from '@/lib/format/feed';
import { idKey } from '@/lib/misc';
import { photoHeight } from '@/lib/profile';
import { useScrolledDivider } from '@/hooks/useScrolledDivider';
import { useTabBarSpace } from '@/hooks/useTabBarSpace';
import { useProfilePhotoSheet } from '@/hooks/useProfilePhotoSheet';
import type { WorkoutCardData } from '@/types/feed';
import type { Profile } from '@/types/profile';

// The Profile tab: the photo with the sheet sliding over it, the chart, then every workout.
export default function ProfileTab() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [workouts, setWorkouts] = useState<WorkoutCardData[]>([]);
  const { onPhoto, sheet: photoSheet } = useProfilePhotoSheet();
  const { onScroll } = useScrolledDivider();
  const paddingBottom = useTabBarSpace();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const list = useAnimatedRef<FlatList<WorkoutCardData>>();
  const scrollY = useScrollOffset(list);
  const photo = photoHeight(width, height);
  const covered = photo - PROFILE_TAB_SIZES.corner - PROFILE_TAB_SIZES.bar - insets.top;

  // "Today" and the current week come from this, not from the (cached) data: refreshed on every visit.
  const [now, setNow] = useState(() => Date.now());
  const reload = useCallback(() => {
    setNow(Date.now());
    getProfile().then(setProfile).catch(warn);
    getWorkoutCards().then(setWorkouts).catch(warn);
  }, []);
  useFocusEffect(reload);
  const { openMenu, menu } = useWorkoutMenu(reload);
  const openWorkout = useCallback((id: string) => router.push(`/workout/${id}`), [router]);

  // Same element while nothing in it changes, so the FlatList doesn't redraw its header.
  const top = useMemo(
    () =>
      profile && (
        <ProfileHeader profile={profile} now={now} width={width} photoHeight={photo} scrollY={scrollY} covered={covered} onPhoto={onPhoto} />
      ),
    [profile, now, width, photo, scrollY, covered, onPhoto]
  );

  const renderItem = useCallback(
    ({ item }: { item: WorkoutCardData }) => (
      <WorkoutCard
        workout={item}
        when={dayLabel(item.startTime, new Date(now))}
        onOpen={openWorkout}
        onMenu={openMenu}
      />
    ),
    [now, openWorkout, openMenu]
  );

  return (
    <Screen>
      {profile && (
        <Animated.FlatList
          ref={list}
          data={workouts}
          keyExtractor={idKey}
          ListHeaderComponent={top}
          contentContainerStyle={{ paddingBottom }}
          onScroll={onScroll}
          scrollEventThrottle={SCROLL_EVENTS.throttleMs}
          renderItem={renderItem}
          ListEmptyComponent={empty}
          {...LIST_RENDERING.feed}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews
        />
      )}
      <ProfileBar name={profile?.name ?? ''} scrollY={scrollY} covered={covered} />
      {photoSheet}
      {menu}
    </Screen>
  );
}

const warn = (e: unknown) => console.warn('[profile] load failed', e);

// Built once: an inline element would be a new ListEmptyComponent on every render.
const empty = <EmptyState message="No workouts yet" />;
