import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';

import { SummaryCard } from '@/components/import/SummaryCard';
import { Button } from '@/components/ui/Button';
import { InnerHeader } from '@/components/ui/InnerHeader';
import { Screen } from '@/components/ui/Screen';
import { LINE_HEIGHTS, COLORS, TYPE } from '@/constants/theme';
import { SPACE } from '@/constants/layout';
import { IMPORT_HEVY_SIZES } from '@/constants/sizes';
import { IMPORT_FAILED, useHevyImport } from '@/hooks/useHevyImport';
import { fullDate } from '@/lib/format/date';

// How many not-in-the-catalogue names the preview lists before "and N more".
const SHOWN_NAMES = 8;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const day = (iso: string | null) => (iso ? fullDate(new Date(iso)) : '');

// Settings → Data → Import from Hevy: pick the CSV Hevy exported, see what is in it,
// then merge it into the history. Nothing is saved before Import.
export default function ImportHevyScreen() {
  const router = useRouter();
  const { step, preview, progress, summary, message, chooseFile, startImport, retry } = useHevyImport();
  const importing = step === 'importing';

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <InnerHeader title="Import from Hevy" onBack={importing ? () => {} : undefined} />
      <ScrollView contentContainerStyle={styles.body}>
        {(step === 'start' || step === 'reading') && (
          <>
            <Text style={styles.intro}>
              In Hevy, open Settings → Export & Import Data → Export workouts and save the CSV file on this phone.
            </Text>
            <Text style={styles.intro}>Your Hevier history stays as it is: the import only adds to it.</Text>
            <Button label="Choose CSV file" busy={step === 'reading'} onPress={chooseFile} />
          </>
        )}

        {step === 'preview' && preview && (
          <>
            <Text style={styles.intro}>Nothing is saved until you tap Import.</Text>
            <SummaryCard
              rows={[
                ['Workouts', String(preview.workouts)],
                ['From', day(preview.from)],
                ['To', day(preview.to)],
                ['Exercises', String(preview.exercises)],
                ['Not in the catalogue', String(preview.unmatched.length)],
              ]}
            />
            {preview.unmatched.length > 0 && (
              <View style={styles.list}>
                {preview.unmatched.slice(0, SHOWN_NAMES).map((name) => (
                  <Text key={name} style={styles.listItem}>
                    {name}
                  </Text>
                ))}
                {preview.unmatched.length > SHOWN_NAMES && (
                  <Text style={styles.listItem}>and {preview.unmatched.length - SHOWN_NAMES} more</Text>
                )}
                <Text style={[styles.intro, styles.listNote]}>
                  {preview.unmatched.length === 1 ? 'It will be added as your own exercise.' : 'They will be added as your own exercises.'}
                </Text>
              </View>
            )}
            <Button label={`Import ${plural(preview.workouts, 'workout', 'workouts')}`} onPress={startImport} />
            <Button label="Choose another file" variant="outline" size="compact" onPress={chooseFile} />
          </>
        )}

        {importing && progress && (
          <View style={styles.progress}>
            <Text style={styles.progressTitle}>Importing your workouts…</Text>
            <View style={styles.bar}>
              <View style={[styles.fill, { width: `${progress.total ? Math.round((progress.done / progress.total) * 100) : 0}%` }]} />
            </View>
            <Text style={styles.progressText}>
              {progress.done} of {plural(progress.total, 'workout', 'workouts')}
            </Text>
          </View>
        )}

        {step === 'done' && summary && (
          <>
            {summary.added === 0 ? (
              <Text style={styles.intro}>Nothing new. All {plural(summary.alreadyThere, 'workout is', 'workouts are')} already in Hevier.</Text>
            ) : (
              <>
                <Text style={styles.title}>Your Hevy history is in Hevier.</Text>
                <SummaryCard
                  rows={[
                    ['Workouts added', String(summary.added)],
                    ['Already in Hevier', String(summary.alreadyThere)],
                    ['New exercises', String(summary.newExercises)],
                  ]}
                />
              </>
            )}
            <Button label="Done" onPress={() => router.back()} />
          </>
        )}

        {step === 'error' && (
          <>
            <Text style={[styles.intro, styles.error]}>{message}</Text>
            <Button label={message === IMPORT_FAILED ? 'Try again' : 'Choose another file'} variant="outline" size="compact" onPress={retry} />
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    padding: SPACE.lg,
    gap: SPACE.lg,
  },
  intro: {
    ...TYPE.body,
    lineHeight: LINE_HEIGHTS.normal,
    color: COLORS.textSecondary,
  },
  title: {
    ...TYPE.body,
    lineHeight: LINE_HEIGHTS.normal,
  },
  error: {
    color: COLORS.danger,
  },
  list: {
    paddingHorizontal: SPACE.xs,
  },
  listItem: {
    ...TYPE.callout,
    lineHeight: LINE_HEIGHTS.normal,
    color: COLORS.textSecondary,
  },
  listNote: {
    marginTop: SPACE.sm,
  },
  progress: {
    gap: SPACE.lg,
    marginTop: SPACE.xxxl,
    alignItems: 'center',
  },
  progressTitle: {
    ...TYPE.body,
  },
  progressText: {
    ...TYPE.callout,
    color: COLORS.textSecondary,
  },
  bar: {
    alignSelf: 'stretch',
    height: IMPORT_HEVY_SIZES.barHeight,
    borderRadius: IMPORT_HEVY_SIZES.barHeight / 2,
    overflow: 'hidden',
    backgroundColor: COLORS.track,
  },
  fill: {
    height: '100%',
    backgroundColor: COLORS.primary,
  },
});
