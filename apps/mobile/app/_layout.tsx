import {
  Figtree_400Regular,
  Figtree_500Medium,
  Figtree_600SemiBold,
  Figtree_700Bold,
  useFonts,
} from '@expo-google-fonts/figtree';
import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Profiler, useEffect } from 'react';
import { AppState } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';

import { setTimerDoneHandler } from '@/stores/clockStore';
import { onPerfRender } from '@/lib/perfProbe';
import { alertTimerDone } from '@/lib/prFeedback';
import { refreshHomeWidgets } from '@/lib/refreshHomeWidgets';
import { syncReminders } from '@/lib/body/syncReminders';
import { quietSync } from '@/lib/sync/client';
import { expoIO } from '@/lib/sync/expoIO';
import { Climb } from '@/components/launch/Climb';
import { DataWaiting } from '@/components/sync/DataWaiting';
import { libraryReady } from '@/db/library/seedLibrary';
import { UpdateDialogs } from '@/components/updates/UpdateDialogs';
import { UpdateProgressBar } from '@/components/updates/UpdateProgressBar';
import { useAutoUpdateCheck } from '@/hooks/useAutoUpdateCheck';
import { useDataWaiting } from '@/hooks/useDataWaiting';
import { useLaunch } from '@/hooks/useLaunch';
import { useWorkoutNotification } from '@/hooks/useWorkoutNotification';
import { STARTUP_DELAYS } from '@/constants/motion';
import { FONTS } from '@/constants/theme';
import { NAVIGATION_THEME } from '@/constants/navigation';

// The Clock sheet's timer buzzes and chimes at zero, wherever the user is.
setTimerDoneHandler(alertTimerDone);

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

// The still logo stays until the fonts are loaded and the launch screen can take over.
SplashScreen.preventAutoHideAsync();

// The app is dark-only; the navigation theme only needs to match it.

// Kept out of RootLayout's render, so it isn't rebuilt on every change.
const stackOptions = { headerTitleStyle: { fontFamily: FONTS.medium } };
// The page before stays visible under it (app/recap.tsx, while its blue grows).
const overOptions = {
  presentation: 'transparentModal',
  animation: 'none',
  headerShown: false,
  contentStyle: { backgroundColor: 'transparent' },
} as const;

// From Finish on Home, which has drawn its header already, it is just there and its rows slide in. See-through, as Android
// shows a new page empty for a moment.
const saveOptions = ({ route }: { route: { params?: object } }) =>
  route.params && 'from' in route.params ? overOptions : ({ headerShown: false } as const);

// The next set and rest countdown in the notification bar. Its own component,
// so a workout change redraws only it, not the whole navigator.
function WorkoutNotification() {
  useWorkoutNotification();
  return null;
}

// A copy goes to the PC whenever the app opens or comes back, if the Hevier
// Sync window is open there. A few seconds late, so Home loads first.
function QuietSync() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const soon = () => {
      clearTimeout(timer);
      timer = setTimeout(() => quietSync(expoIO), STARTUP_DELAYS.quietSyncMs);
    };
    soon();
    const sub = AppState.addEventListener('change', (state) => state === 'active' && soon());
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, []);
  return null;
}

// The exercise library goes into the database at launch (db/library/seedLibrary.ts): a fresh
// install holds none. Not awaited here; the picker and the Hevy import wait for it.
function LibrarySeed() {
  useEffect(() => {
    libraryReady().catch((e) => console.warn('[library] seeding failed', e));
  }, []);
  return null;
}

// Looks for a newer version once a day (hooks/useAutoUpdateCheck.ts). Its own component,
// so nothing else redraws with it.
function UpdateCheck() {
  useAutoUpdateCheck();
  return null;
}

// The home-screen widgets get fresh data when the app opens and each time it
// goes to the background: whatever changed in between (a saved workout, a
// renamed routine, a skipped cycle step) is there before the home screen shows.
function HomeWidgets() {
  useEffect(() => {
    const timer = setTimeout(refreshHomeWidgets, STARTUP_DELAYS.widgetsMs);
    const sub = AppState.addEventListener('change', (state) => state === 'background' && refreshHomeWidgets());
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, []);
  return null;
}

// A weight typed in a reminder is saved when the app opens, and the reminders to come follow what was logged.
function BodyReminders() {
  useEffect(() => {
    void syncReminders();
    const subs = [
      AppState.addEventListener('change', (state) => state !== 'inactive' && syncReminders()),
      // The notifications were pulled down over the app, and closed.
      AppState.addEventListener('focus', () => syncReminders()),
    ];
    return () => subs.forEach((sub) => sub.remove());
  }, []);
  return null;
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
  });

  const { launch, endLaunch } = useLaunch();
  const ready = loaded && launch !== undefined;
  const { message: dataWaiting, trying, retry } = useDataWaiting();

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    // The climb hides it itself, once its first picture is there.
    if (ready && !launch) SplashScreen.hide();
  }, [ready, launch]);

  // The notification runs from the start, fonts or not (a tap on its button
  // can be what opened the app).
  if (!ready) {
    return <WorkoutNotification />;
  }

  if (dataWaiting) {
    return <DataWaiting message={dataWaiting} trying={trying} onRetry={retry} />;
  }

  // The gesture root: dragging routines on the Workout tab (components/routines/RoutineDrag.tsx).
  return (
    <>
      <WorkoutNotification />
      <QuietSync />
      <HomeWidgets />
      <BodyReminders />
      <UpdateCheck />
      <LibrarySeed />
      <GestureHandlerRootView style={{ flex: 1 }}>
        <ThemeProvider value={NAVIGATION_THEME}>
          <StatusBar style="light" />
          {/* The smoothness test's meter (lib/perfProbe.ts); idle unless a ?perf= link turns it on. */}
          <Profiler id="app" onRender={onPerfRender}>
            <Stack screenOptions={stackOptions}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="recap" options={overOptions} />
              <Stack.Screen name="save-workout" options={saveOptions} />
            </Stack>
          </Profiler>
        </ThemeProvider>
        {launch && <Climb launch={launch} onEnd={endLaunch} />}
        <UpdateProgressBar />
        <UpdateDialogs />
      </GestureHandlerRootView>
    </>
  );
}
