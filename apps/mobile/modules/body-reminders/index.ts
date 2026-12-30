import { requireOptionalNativeModule, type NativeModule } from 'expo';
import type { ReminderPlan, WeightReply } from '@/types/body';

// The Body reminders (android/.../Reminders.kt). The phone shows them with the app closed, and keeps a weight
// typed in one until the app takes it. Missing in builds made before it existed, so every call is optional.

declare class BodyRemindersModule extends NativeModule {
  plan(json: string, fresh: boolean): void;
  replies(): string;
  clearReplies(until: number): boolean;
  later(): string | null;
  allowed(): boolean;
}

const native = requireOptionalNativeModule<BodyRemindersModule>('BodyReminders');

// `fresh`: just changed in Settings, so a time already past today is not shown late.
export function planReminders(plan: ReminderPlan, fresh: boolean) {
  native?.plan(JSON.stringify(plan), fresh);
}

export function weightReplies(): WeightReply[] {
  return JSON.parse(native?.replies() ?? '[]') as WeightReply[];
}

// Takes away the ones up to that time, and their "Saved" notification. False: the one of that time was undone.
export function clearWeightReplies(until: number): boolean {
  return native?.clearReplies(until) ?? true;
}

// When "Tomorrow instead" put the measures.
export function measuresLater(): Date | null {
  const at = native?.later();
  return at ? new Date(at) : null;
}

export function remindersAllowed(): boolean {
  return native?.allowed() ?? false;
}
