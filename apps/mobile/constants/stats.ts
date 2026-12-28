// The sides of Push / Pull (lib/training/pushPull.ts): arms are kept apart.
// The PushPullSide type (types/stats.ts) is built from this list.
export const PUSH_PULL_SIDES = ['push', 'pull', 'armPush', 'armPull'] as const;

// A muscle's state on the recovery body map (lib/training/effort.ts), from best to worst.
// The RecoveryState type (types/stats.ts) is built from this list.
export const RECOVERY_STATES = ['ready', 'recovering', 'fatigued'] as const;

// The two views of the Statistics body map, as its pills show them.
export const BODY_VIEWS = [
  { key: 'hard', label: 'Sets' },
  { key: 'recovery', label: 'Recovery' },
] as const;

// Main exercises' pills.
export const RANKING_PERIODS = [
  { key: 'month', label: '30 days', days: 30 },
  { key: 'quarter', label: '3 months', days: 91 },
  { key: 'year', label: 'Year', days: 365 },
  { key: 'all', label: 'All time', days: null },
] as const;
