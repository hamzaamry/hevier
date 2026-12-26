import { ScrollView, StyleSheet } from 'react-native';

import { BottomSheet, SheetOption } from '@/components/ui/BottomSheet';
import { BODY_SIZES } from '@/constants/sizes';
import { dayKey } from '@/lib/date';
import { shortDate, timeLabel } from '@/lib/format/date';
import type { PhotoDateSheetProps } from './types';

// The dates a pose has a photo of; two on one day also show their time.
export function PhotoDateSheet({ visible, photos, selected, onPick, onDismiss }: PhotoDateSheetProps) {
  const dayOf = (takenAt: string) => dayKey(new Date(takenAt));
  return (
    <BottomSheet visible={visible} onDismiss={onDismiss}>
      <ScrollView style={styles.list}>
        {photos.map((p, i) => {
          const date = new Date(p.takenAt);
          const twice = photos.some((other) => other.id !== p.id && dayOf(other.takenAt) === dayOf(p.takenAt));
          return (
            <SheetOption
              key={p.id}
              first={i === 0}
              label={twice ? `${shortDate(date)}, ${timeLabel(date)}` : shortDate(date)}
              selected={p.id === selected}
              onPress={() => onPick(p.id)}
            />
          );
        })}
      </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  list: {
    maxHeight: BODY_SIZES.sheetListMaxHeight,
  },
});
