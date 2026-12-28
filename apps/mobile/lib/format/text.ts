// The word for a count: "set" for 1, "sets" otherwise ("1 set", "2 sets", "0 sets").
// Irregular words pass their plural: plural(n, 'match', 'matches').
export function plural(count: number, word: string, many = `${word}s`): string {
  return count === 1 ? word : many;
}

// "chest", "chest and lats", "chest, lats and glutes"
export function sentenceList(words: string[]): string {
  return words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}

// "1st", "2nd", "3rd", "11th", "172nd"
export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
}
