import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BarlowCondensed_300Light_Italic } from '@expo-google-fonts/barlow-condensed/300Light_Italic';
import { BarlowCondensed_900Black_Italic } from '@expo-google-fonts/barlow-condensed/900Black_Italic';
import { useFonts } from 'expo-font';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { PosterPlayer } from '@/components/after-workout/PosterPlayer';
import type { PosterData } from '@/components/after-workout/types';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { SPACE } from '@/constants/layout';
import { TYPE } from '@/constants/theme';
import { getWorkoutCards } from '@/db/feed/cards';
import { getPostersSeen, savePostersSeen } from '@/db/postersSeen';
import { getProfile } from '@/db/profile/profile';
import { getStatSets } from '@/db/stats/statSets';
import { workedMuscles } from '@/lib/afterWorkout/muscles';
import { buildPosters, markSeen } from '@/lib/afterWorkout/posters';
import { streakWeeks } from '@/lib/stats/profileCharts';
import { useAppUnit } from '@/stores/weightUnits';
import type { Poster } from '@/types/afterWorkout';

// After Save: this workout as full-screen posters to tap through
// (lib/afterWorkout/posters.ts picks them), a special show when it was a great one.
export default function NiceWork() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const unit = useAppUnit();
  // Loaded here, not at launch: only the posters use them.
  const [fontsLoaded, fontError] = useFonts({ BarlowCondensed_300Light_Italic, BarlowCondensed_900Black_Italic });
  const [show, setShow] = useState<{ posters: Poster[]; data: Omit<PosterData, 'unit'> } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!id) return;
    let left = false;
    (async () => {
      const [cards, profile, sets, seen] = await Promise.all([getWorkoutCards(), getProfile(), getStatSets(), getPostersSeen()]);
      if (left) return;
      const now = Date.now();
      const posters = buildPosters(id, { cards, sets, streak: streakWeeks(profile.sessions), seen, now, random: Math.random });
      const workout = cards.find((w) => w.id === id);
      if (!workout) throw new Error('workout not found');
      setShow({ posters, data: { workout, ...workedMuscles(sets.filter((s) => s.workoutId === id)) } });
      await savePostersSeen(markSeen(seen, posters, now));
    })().catch((e) => {
      console.warn('[niceWork] posters failed', e);
      setFailed(true);
    });
    return () => {
      left = true;
    };
  }, [id]);

  // Done once: a double tap went back twice.
  const leaving = useRef(false);
  const done = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    router.back();
  }, [router]);

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
      <StatusBar hidden />
      {show && (fontsLoaded || fontError) ? (
        <PosterPlayer posters={show.posters} data={{ ...show.data, unit }} onDone={done} />
      ) : (
        failed && (
          // The workout is saved: never leave the user on a black screen.
          <View style={styles.saved}>
            <Text style={TYPE.largeTitleBold}>Workout saved</Text>
            <Button label="Done" onPress={done} />
          </View>
        )
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  saved: {
    flex: 1,
    justifyContent: 'center',
    padding: SPACE.xl,
    gap: SPACE.xl,
  },
});
