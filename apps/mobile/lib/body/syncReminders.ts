import { changeBody, getBodyLog } from '@/db/body/body';
import { getReminders } from '@/db/reminders';
import { getUnitSettings } from '@/db/weightUnits/weightUnits';
import { clearWeightReplies, measuresLater, planReminders, weightReplies } from '@/modules/body-reminders';
import { indexDays } from './day';
import { reminderPlan, replyRows } from './reminders';

const listeners = new Set<() => void>();

// Runs when weights typed in a reminder went into the database.
export function onRepliesSaved(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

let queue: Promise<void> = Promise.resolve();

// Saves the weights typed in a reminder, then hands the phone the reminders to come. One run at a time.
// `fresh`: the settings were just changed.
export function syncReminders(fresh = false): Promise<void> {
  queue = queue.then(() => run(fresh)).catch((e) => console.warn('[reminders] sync failed', e));
  return queue;
}

async function run(fresh: boolean): Promise<void> {
  const replies = weightReplies();
  for (const reply of replies) {
    const { remove, add } = replyRows(indexDays(await getBodyLog()), reply);
    const added = await changeBody(remove, add);
    // Only once it is saved. Gone already: "Undo" was tapped meanwhile.
    if (!clearWeightReplies(reply.at)) await changeBody(added, remove);
  }
  if (replies.length > 0) listeners.forEach((listener) => listener());
  const [reminders, log, units] = await Promise.all([getReminders(), getBodyLog(), getUnitSettings()]);
  planReminders(reminderPlan(reminders, log, units.app, new Date(), measuresLater()), fresh);
}
