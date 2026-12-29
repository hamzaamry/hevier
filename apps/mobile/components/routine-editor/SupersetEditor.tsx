import { Fragment } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Plus } from 'phosphor-react-native/src/icons/Plus';

import { SetBadge } from '@/components/set-table/SetBadge';
import { SET_COLUMNS } from '@/components/set-table/columns';
import { PreviousCell, SetInputs } from '@/components/set-table/SetInputs';
import { columnsOf, sharedColumns } from '@/components/superset/columns';
import { Link, MissingSet, RoundExercise, RoundGap, RoundTitle, SupersetHeading } from '@/components/superset/Round';
import { Button } from '@/components/ui/Button';
import { LAYOUT, SPACE } from '@/constants/layout';
import { ICON_SIZES, LOG_WORKOUT_SIZES, SIZES } from '@/constants/sizes';
import { COLORS } from '@/constants/theme';
import { useWeightShown } from '@/hooks/useWeightShown';
import { restLabel } from '@/lib/format/duration';
import { letterOf } from '@/lib/workout/supersets';
import type { SupersetEditorProps } from './types';

// A superset in the routine editor: the same rounds as in Log Workout, all open.
export function SupersetEditor({ exercises, onNotes, onRest, onMenu, onSetMenu, onSetChange, onAddSet, onAddRound }: SupersetEditorProps) {
  const shownOf = useWeightShown();
  const lastExercise = exercises[exercises.length - 1];
  const count = Math.max(1, ...exercises.map((e) => e.sets.length));
  const columns = exercises.map((e) => columnsOf(e.type, shownOf(e.exerciseId), 'editor'));
  const shared = sharedColumns(columns);
  return (
    <View style={styles.block}>
      <SupersetHeading rest={onRest && restLabel(lastExercise.restSeconds)} onRest={onRest && (() => onRest(lastExercise.key))} />
      {Array.from({ length: count }, (_, r) => {
        // The first round names them all, with or without a set.
        const members = exercises.map((_, i) => i).filter((i) => r === 0 || exercises[i].sets[r]);
        return (
          <Fragment key={r}>
            {r > 0 && <RoundGap done={false} />}
            <RoundTitle title={`Round ${r + 1} of ${count}`} columns={shared} />
            {members.map((i, at) => {
              const e = exercises[i];
              const set = e.sets[r];
              const last = at === members.length - 1;
              return (
                <RoundExercise
                  key={set?.key ?? `none-${e.key}`}
                  letter={letterOf(i)}
                  name={e.name}
                  state="later"
                  first={at === 0}
                  last={last}
                  beforeDone={false}
                  hasSet={!!set}
                  notes={e.notes ?? ''}
                  onNotes={r === 0 ? (notes) => onNotes(e.key, notes) : undefined}
                  columns={shared ? null : columns[i]}
                  onBadge={set && (() => onSetMenu(e.key, set.key))}
                  onMenu={() => onMenu(e.key)}>
                  {set && (
                    <View style={styles.row}>
                      {!last && <Link on={false} step={1} top={0} bottom={0} />}
                      {set.setType !== 'normal' && (
                        <Pressable style={[styles.mark, SET_COLUMNS.editor.set]} onPress={() => onSetMenu(e.key, set.key)}>
                          <SetBadge setType={set.setType} label={set.setType === 'warmup' ? 'W' : 'F'} />
                        </Pressable>
                      )}
                      <View style={styles.inner}>
                        <PreviousCell type={e.type} previous={e.previous[r]} {...shownOf(e.exerciseId)} layout="editor" inRound />
                        <SetInputs type={e.type} set={set} {...shownOf(e.exerciseId)} layout="editor" onChange={(change) => onSetChange(e.key, set.key, change)} />
                      </View>
                    </View>
                  )}
                </RoundExercise>
              );
            })}
            {exercises.map((e) => e.sets.length === r && <MissingSet key={e.key} name={e.name} onPress={() => onAddSet(e.key)} />)}
          </Fragment>
        );
      })}
      <Button
        label="Add Round"
        variant="secondary"
        size="compact"
        icon={<Plus size={ICON_SIZES.lg} color={COLORS.text} />}
        style={styles.add}
        onPress={() => lastExercise.supersetId && onAddRound(lastExercise.supersetId)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    paddingTop: SPACE.sm,
  },
  row: {
    height: LOG_WORKOUT_SIZES.setRowHeight,
  },
  inner: {
    marginTop: SPACE.xs,
    height: SIZES.setRowHeight,
  },
  mark: {
    top: SPACE.xs,
    height: SIZES.setRowHeight,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  add: {
    marginTop: SPACE.xl,
    marginHorizontal: LAYOUT.screenMargin,
  },
});
