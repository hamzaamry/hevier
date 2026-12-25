import * as Application from 'expo-application';

import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { closePrompt, installUpdate, readyPromptVisible, startDownload, useUpdate } from '@/stores/updateStore';
import { useActiveWorkoutSelect } from '@/stores/activeWorkoutStore';
import type { ActiveWorkout } from '@/types/workout';

const hasWorkout = (workout: ActiveWorkout | null) => workout !== null;

// The two prompts of an update: "Update available" when a newer version is found, and
// "Ready to install" when its download is done (held while a workout is running).
export function UpdateDialogs() {
  const update = useUpdate();
  const workoutActive = useActiveWorkoutSelect(hasWorkout);
  return (
    <>
      <ConfirmDialog
        visible={update.phase === 'available' && update.promptOpen}
        message={`Update available\nHevier ${update.version} is out. You have ${Application.nativeApplicationVersion}.`}
        confirmLabel="Update"
        cancelLabel="Not now"
        tone="primary"
        onConfirm={() => void startDownload()}
        onCancel={closePrompt}
      />
      <ConfirmDialog
        visible={readyPromptVisible(update, workoutActive)}
        message={`Ready to install\nHevier ${update.version} has downloaded. The app closes while it installs.`}
        confirmLabel="Install"
        cancelLabel="Later"
        tone="primary"
        onConfirm={() => void installUpdate()}
        onCancel={closePrompt}
      />
    </>
  );
}
