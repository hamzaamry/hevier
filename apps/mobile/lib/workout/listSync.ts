// A list that shows a change before it is saved (the Workout tab's folds and drops). Loads and
// saves overlap, so a load is shown only if nothing changed since it began, and none runs during a save.
export function createListSync<T>(load: () => Promise<T>, show: (data: T) => void) {
  let newest = 0;
  let saving = 0;
  let outdated = false; // the screen may not show what is saved

  function reload() {
    outdated = true;
    if (saving > 0) return; // the last save reloads
    const mine = ++newest;
    load()
      .then((data) => {
        if (mine !== newest) return;
        outdated = false;
        show(data);
      })
      .catch((e) => console.warn('Routines failed to load', e));
  }

  // A change already on screen. Saved = nothing to reload, so the list isn't redrawn while it still moves.
  function save(write: Promise<void>) {
    newest++;
    saving++;
    const saved = () => {
      saving--;
      if (outdated && saving === 0) reload();
    };
    write.then(saved).catch((e) => {
      console.warn('Routine list change failed', e);
      outdated = true;
      saved();
    });
  }

  return { reload, save };
}
