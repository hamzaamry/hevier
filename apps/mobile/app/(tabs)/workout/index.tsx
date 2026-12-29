import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AppState, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import Animated, { FadeOut } from 'react-native-reanimated';
import { ArrowsClockwise } from 'phosphor-react-native/src/icons/ArrowsClockwise';
import { ClipboardText } from 'phosphor-react-native/src/icons/ClipboardText';
import { Plus } from 'phosphor-react-native/src/icons/Plus';

import { ActionBar } from '@/components/ui/ActionBar';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FolderAddIcon } from '@/components/ui/Icons';
import { NameDialog } from '@/components/ui/NameDialog';
import { RoutineCard } from '@/components/routines/RoutineCard';
import { AddRoutineBox, FolderHeader } from '@/components/routines/RoutineList';
import { RoutineMenu } from '@/components/routines/RoutineMenu';
import { DragItem, DragScrollView, useRoutineDrag } from '@/components/routines/RoutineDrag';
import { useStartWorkout } from '@/hooks/useStartWorkout';
import { buildDragItems, routinesById } from '@/lib/routineDrop';
import { FolderMenuSheet } from '@/components/workout-tab/FolderMenuSheet';
import { Rise } from '@/components/ui/Rise';
import { HeaderIconButton, TabHeader } from '@/components/ui/TabHeader';
import { COLORS, TYPE } from '@/constants/theme';
import { createFolder, deleteFolder, getRoutineOverview, moveRoutine, renameFolder, setFolderCollapsed } from '@/db/routines/folders';
import { getRoutineHistory } from '@/db/routines/history';
import { getCycle } from '@/db/rotation/cycle';
import { createListSync } from '@/lib/workout/listSync';
import { foldedOverview, movedOverview } from '@/lib/workout/routineOverview';
import { LAYOUT, SPACE } from '@/constants/layout';
import { ACTION_BAR_SIZES, ICON_SIZES, WORKOUT_TAB_SIZES } from '@/constants/sizes';
import { ROUTINE_LIST_MOTION, SCROLL_EVENTS } from '@/constants/motion';
import { noop } from '@/lib/misc';
import type { DragListItem, RoutineFolder, RoutineHistory, RoutineOverview, RoutineSummary } from '@/types/routine';
import { Screen } from '@/components/ui/Screen';
import { useScrolledDivider } from '@/hooks/useScrolledDivider';
import { useTabBarSpace } from '@/hooks/useTabBarSpace';
import { useAfterSheetClose } from '@/hooks/useAfterSheetClose';

const cardLeaves = FadeOut.duration(ROUTINE_LIST_MOTION.leaveMs);
const NO_EXTRAS = { history: new Map<string, RoutineHistory>(), nextId: null };

async function loadExtras() {
  // Each on its own: without the cycle, the cards still say when they were last done.
  const failed = (e: unknown) => {
    console.warn('Routine extras failed', e);
    return null;
  };
  const [history, cycle] = await Promise.all([getRoutineHistory().catch(failed), getCycle().catch(failed)]);
  return { history: history ?? NO_EXTRAS.history, nextId: cycle ? cycle.routines[cycle.next].id : null };
}

// Without a cycle no routine is "next", so every Start is blue.
function cardFacts(routine: RoutineSummary, { history, nextId }: { history: Map<string, RoutineHistory>; nextId: string | null }) {
  return { history: history.get(routine.id), next: routine.id === nextId, highlight: nextId === null || routine.id === nextId };
}

// The Workout tab: start a workout, the cycle, and the routines by folder.
export default function WorkoutTab() {
  const router = useRouter();
  const { start, dialog: startDialog } = useStartWorkout();
  const [overview, setOverview] = useState<RoutineOverview | null>(null);
  // What the cards add to the list: when each routine was done, and the cycle's next one (null = no cycle).
  const [extras, setExtras] = useState<{ history: Map<string, RoutineHistory>; nextId: string | null }>(NO_EXTRAS);
  const { scrolled, onScroll } = useScrolledDivider();
  const paddingBottom = useTabBarSpace();
  const { fontScale } = useWindowDimensions();
  const half = [styles.halfWidth, { minWidth: ACTION_BAR_SIZES.iconWidth + SPACE.sm + WORKOUT_TAB_SIZES.newRoutineLabel * fontScale }];
  // Routine whose ⋯ sheet is open.
  const [menuRoutine, setMenuRoutine] = useState<RoutineSummary | null>(null);
  // Folder whose ⋯ sheet is open, the one waiting for delete confirmation, and the Create/Rename dialog.
  const [menuFolder, setMenuFolder] = useState<RoutineFolder | null>(null);
  const [deletingFolder, setDeletingFolder] = useState<RoutineFolder | null>(null);
  const [nameDialog, setNameDialog] = useState<{ folder: RoutineFolder | null } | null>(null);
  // Runs once the sheet has slid away (e.g. open the delete confirmation).
  const afterSheet = useAfterSheetClose();

  const [{ reload, save }] = useState(() =>
    createListSync(
      // Together, so the cards don't change height right after they appear. The list never waits on a failed extra.
      () => Promise.all([getRoutineOverview(), loadExtras()]),
      ([list, more]) => {
        setOverview(list);
        setExtras(more);
      }
    )
  );
  useFocusEffect(
    useCallback(() => {
      reload();
      // Left open overnight, "Today" would still say today.
      const sub = AppState.addEventListener('change', (state) => state === 'active' && reload());
      return () => sub.remove();
    }, [reload])
  );

  // Hold a routine and drag it to another folder or spot (components/routines/RoutineDrag.tsx).
  // The list is one flat run: folder name, its cards (or the empty box), next folder…
  const items = useMemo(() => (overview ? buildDragItems(overview) : []), [overview]);
  const routineById = useMemo(() => (overview ? routinesById(overview) : new Map<string, RoutineSummary>()), [overview]);
  const { drag, overlay, scrollRef, listRef } = useRoutineDrag({
    items,
    covered: paddingBottom,
    // Shown in its new place at once, then saved.
    onDrop: (routineId, folderId, index) => {
      setOverview((o) => (o ? movedOverview(o, routineId, folderId, index) : o));
      save(moveRoutine(routineId, folderId, index));
    },
    renderGhost: (id) => {
      const routine = routineById.get(id);
      return routine ? <RoutineCard routine={routine} {...cardFacts(routine, extras)} onPress={noop} onStart={noop} onMore={noop} /> : null;
    },
  });

  // While a folder opens or closes, the items below slide to their new place.
  const [folding, setFolding] = useState(false);
  useEffect(() => {
    if (!folding) return;
    const timer = setTimeout(() => setFolding(false), ROUTINE_LIST_MOTION.foldMs * 2);
    return () => clearTimeout(timer);
  }, [folding, overview]);
  const toggleFolder = useCallback(
    (folderId: string | null, collapsed: boolean) => {
      setFolding(true);
      // One frame later: the slide must be set on the items before they move.
      requestAnimationFrame(() => setOverview((o) => o && foldedOverview(o, folderId, !collapsed)));
      save(setFolderCollapsed(folderId, !collapsed));
    },
    [save]
  );

  // The routine editor in create mode; nothing is saved before its Save.
  // A folder's "Add New Routine" / empty-folder box puts it in that folder.
  const newRoutine = useCallback(
    (folderId: string | null = null) => {
      router.push({ pathname: '/routine-editor', params: folderId ? { folder: folderId } : {} });
    },
    [router]
  );
  // start is new on every render (useStartWorkout); the list below reads the latest through a ref.
  const startRef = useRef(start);
  useLayoutEffect(() => {
    startRef.current = start;
  });

  // A folder menu option runs once its sheet has slid away.
  function fromFolderMenu(action: () => void) {
    afterSheet.later(action);
    setMenuFolder(null);
  }

  // A double tap on the dialogs' buttons would delete or create twice.
  const busy = useRef(false);
  async function confirmDeleteFolder() {
    if (!deletingFolder || busy.current) return;
    busy.current = true;
    try {
      await deleteFolder(deletingFolder.id);
    } catch (e) {
      console.warn('Delete folder failed', e);
    } finally {
      busy.current = false;
    }
    setDeletingFolder(null);
    reload();
  }

  async function saveFolderName(name: string) {
    if (busy.current) return;
    busy.current = true;
    const folder = nameDialog?.folder;
    try {
      if (folder) await renameFolder(folder.id, name);
      else await createFolder(name);
    } catch (e) {
      console.warn('Save folder failed', e);
    } finally {
      busy.current = false;
    }
    setNameDialog(null);
    reload();
  }

  // The whole list, rebuilt only when the routines change: opening a sheet or a
  // dialog, or the scroll divider, no longer redraws every card.
  const rows = useMemo(() => {
    const folderOf = (id: string | null) => overview?.folders.find((f) => f.id === id) ?? null;
    const renderItem = (item: DragListItem, i: number) => {
      if (item.kind === 'header') {
        const folder = folderOf(item.folderId);
        if (!folder) {
          return (
            <FolderHeader
              title="My Routines"
              collapsed={!!item.collapsed}
              onToggle={() => toggleFolder(null, !!item.collapsed)}
            />
          );
        }
        // No count on an empty folder: "Test", not "Test (0)".
        return (
          <FolderHeader
            title={folder.routines.length > 0 ? `${folder.name} (${folder.routines.length})` : folder.name}
            collapsed={folder.collapsed}
            onToggle={() => toggleFolder(folder.id, folder.collapsed)}
            onMore={() => setMenuFolder(folder)}
          />
        );
      }
      if (item.kind === 'box') {
        return item.folderId ? (
          <View style={styles.emptyFolder}>
            <AddRoutineBox onPress={() => newRoutine(item.folderId)} />
          </View>
        ) : (
          <AddRoutineBox onPress={() => newRoutine()} />
        );
      }
      const routine = routineById.get(item.key);
      if (!routine) return null;
      const place = i - items.findLastIndex((other, j) => j < i && other.kind === 'header') - 1;
      return (
        // Its own view: DragItem already moves the one around it.
        <Rise place={place} exiting={cardLeaves}>
          <RoutineCard
            routine={routine}
            {...cardFacts(routine, extras)}
            onPress={() => router.push(`/workout/routine/${routine.id}`)}
            onStart={() => startRef.current(routine.id)}
            onMore={() => setMenuRoutine(routine)}
          />
        </Rise>
      );
    };
    return items.map(renderItem);
  }, [overview, extras, items, routineById, toggleFolder, newRoutine, router]);
  const list = items.map((item, i) => (
    <DragItem key={item.key} drag={drag} index={i} draggable={item.kind === 'card'} folding={folding}>
      {rows[i]}
    </DragItem>
  ));

  return (
    <Screen>
      <TabHeader title="Workout" onTitlePress={noop} divider={scrolled} />
      <Animated.View ref={listRef} style={styles.list} collapsable={false} onLayout={drag.onListLayout}>
        <DragScrollView
          ref={scrollRef}
          contentContainerStyle={{ paddingBottom }}
          onContentSizeChange={drag.onContentSize}
          onScroll={onScroll}
          scrollEventThrottle={SCROLL_EVENTS.throttleMs}>
          <ActionBar
            style={styles.startEmpty}
            icon={<Plus size={ICON_SIZES.lg} color={COLORS.text} />}
            label="Start Empty Workout"
            onPress={() => start(null)}
          />

          <View style={styles.routinesRow}>
            <Text style={TYPE.titleSemibold}>Routines</Text>
            <HeaderIconButton onPress={() => setNameDialog({ folder: null })}>
              <FolderAddIcon color={COLORS.text} />
            </HeaderIconButton>
          </View>

          {/* Half-width New Routine; Cycle takes the right half, or goes below when large text or a narrow phone leaves no room. */}
          <View style={styles.newRoutineRow}>
            <ActionBar
              style={half}
              icon={<ClipboardText size={ICON_SIZES.xxl} color={COLORS.text} />}
              label="New Routine"
              onPress={() => newRoutine()}
            />
            <ActionBar
              style={half}
              icon={<ArrowsClockwise size={ICON_SIZES.xl} color={COLORS.text} />}
              label="Cycle"
              onPress={() => router.push('/cycle')}
            />
          </View>

          {list}
        </DragScrollView>
        {overlay}
      </Animated.View>

      {startDialog}

      <RoutineMenu routine={menuRoutine} onClose={() => setMenuRoutine(null)} onDuplicated={reload} onDeleted={reload} />

      <FolderMenuSheet
        folder={menuFolder}
        onDismiss={() => setMenuFolder(null)}
        onClosed={afterSheet.onClosed}
        onReorder={() => fromFolderMenu(() => router.push('/reorder-folders'))}
        onRename={(folder) => fromFolderMenu(() => setNameDialog({ folder }))}
        onAddRoutine={(folder) => fromFolderMenu(() => newRoutine(folder.id))}
        onDelete={(folder) => fromFolderMenu(() => setDeletingFolder(folder))}
      />

      <ConfirmDialog
        visible={deletingFolder !== null}
        message="Deleting this folder will move all its routines into the 'My Routines' folder."
        confirmLabel="Delete"
        onConfirm={confirmDeleteFolder}
        onCancel={() => setDeletingFolder(null)}
      />

      <NameDialog
        visible={nameDialog !== null}
        title={nameDialog?.folder ? 'Rename Folder' : 'Create New Folder'}
        placeholder={nameDialog?.folder?.name ?? 'New Folder'}
        onSave={saveFolderName}
        onCancel={() => setNameDialog(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },

  startEmpty: {
    marginTop: SPACE.sm,
    marginHorizontal: LAYOUT.screenMargin,
  },
  routinesRow: {
    height: WORKOUT_TAB_SIZES.routinesRowHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: SPACE.lg,
    paddingRight: SPACE.sm,
  },
  newRoutineRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACE.lg,
    marginHorizontal: LAYOUT.screenMargin,
  },
  halfWidth: {
    flex: 1,
  },
  // Space under an empty folder's dashed box before the next folder.
  emptyFolder: {
    marginTop: SPACE.xxs,
    marginBottom: SPACE.xl,
  },
});
