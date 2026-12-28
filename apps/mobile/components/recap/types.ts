import type { StyleProp, TextStyle } from 'react-native';

import type { RecapMonth, RecapPage } from '@/types/recap';

// Props of the monthly recap's pages (components/recap/).

export interface RecapPageProps<K extends RecapPage['key']> {
  page: Extract<RecapPage, { key: K }>;
  month: RecapMonth;
}

export interface WordsProps {
  children: string;
  color: string;
  size?: number; // smaller, to stay on one line (wordsSize); without it the sentence wraps
  style?: StyleProp<TextStyle>;
}

export interface GoalProps extends RecapPageProps<'goal'> {
  onStart: () => void;
}

export interface RecapPlayerProps {
  pages: RecapPage[];
  month: RecapMonth;
  onClose: () => void;
  onStart: () => void;
}
