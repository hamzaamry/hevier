import type { WeightUnit } from '@/lib/format/weightUnit';
import { nextSet, setValues } from '@/lib/workout/nextSet';
import type { ActiveWorkout } from '@/types/workout';
import type { NotificationContent } from '@/types/notification';

// What the workout notification says. Between sets it shows the
// next set to do; while resting, the same set as "Next: ..." under a countdown.

export function notificationContent(
  workout: ActiveWorkout,
  perHand: (exerciseId: string) => boolean = () => false,
  unitOf: (exerciseId: string) => WeightUnit = () => 'kg'
): NotificationContent {
  const next = nextSet(workout.exercises, workout.lastTicked);
  const rest = { restEndsAt: workout.restEndsAt, restTotal: workout.restTotal };
  if (!next) {
    return { title: workout.title, setText: 'All sets done', restText: 'All sets done', ...rest, catalogueId: null, next: null };
  }
  const { exercise, set } = next;
  const number = exercise.sets.indexOf(set) + 1;
  const count = exercise.sets.length;
  const values = setValues(exercise, set, perHand(exercise.exerciseId), unitOf(exercise.exerciseId));
  return {
    title: exercise.name,
    setText: `Set ${number}/${count}` + (values ? ` - ${values}` : ''),
    restText: `Next: Set ${number} of ${count}` + (values ? ` (${values})` : ''),
    ...rest,
    catalogueId: exercise.catalogueId,
    next: { exerciseKey: exercise.key, setKey: set.key },
  };
}

// Whether two contents show the same thing, so a change elsewhere in the
// workout (typing in a later set) doesn't redraw the notification.
export function sameNotification(a: NotificationContent | null, b: NotificationContent | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.title === b.title &&
    a.setText === b.setText &&
    a.restText === b.restText &&
    a.restEndsAt === b.restEndsAt &&
    a.restTotal === b.restTotal &&
    a.catalogueId === b.catalogueId &&
    a.next?.exerciseKey === b.next?.exerciseKey &&
    a.next?.setKey === b.next?.setKey
  );
}
