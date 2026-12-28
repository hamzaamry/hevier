import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';

// The buzzes and sounds of progress. All ours: scripts/design/make-pr-chime.py and make-win-sounds.py.
// Music already playing is lowered for them, not stopped.

const SOUNDS = {
  chime: require('@/assets/sounds/pr.wav'),
  hit: require('@/assets/sounds/hit.wav'),
  record: require('@/assets/sounds/record.wav'),
  heaviest: require('@/assets/sounds/heaviest.wav'),
};
type Sound = keyof typeof SOUNDS;

const players: Partial<Record<Sound, AudioPlayer>> = {};

function playerOf(sound: Sound): AudioPlayer {
  if (Object.keys(players).length === 0) setAudioModeAsync({ interruptionMode: 'duckOthers', playsInSilentMode: false }).catch(() => {});
  return (players[sound] ??= createAudioPlayer(SOUNDS[sound]));
}

// Opens the sounds of a better set, so the first one isn't late.
export function loadWinSounds() {
  playerOf('hit').shouldCorrectPitch = false;
  playerOf('record');
  playerOf('heaviest');
}

export function playSound(sound: Sound) {
  start(playerOf(sound)).catch((e) => console.warn(`[sound] ${sound} failed`, e));
}

export function stopSound(sound: Sound) {
  players[sound]?.pause();
}

// hit.wav is a C5: its speed makes the other notes.
const NOTES = [392, 440, 523.3, 587.3, 659.3, 784, 880, 1046.5].map((hz) => hz / 523.3);

// A number knocked up: each in a row a note higher.
export function playHit(step: number) {
  const player = playerOf('hit');
  player.shouldCorrectPitch = false;
  player.setPlaybackRate(NOTES[Math.min(NOTES.length - 1, step)]);
  playSound('hit');
}

export function tap() {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

// Something heavy landing: a record here, or on the after-workout posters.
export function thump() {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
}

// A record with no show on screen: from the notification, and on the best-total poster.
export function celebratePr() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  playSound('chime');
}

// The Clock sheet's timer reaching zero (lib/clock.ts): the same chime,
// with a stronger buzz so it's felt with the phone in a pocket.
export function alertTimerDone() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  playSound('chime');
}

async function start(player: AudioPlayer) {
  // After the first time the player sits at the end: rewind first, and wait
  // for it, or play() is ignored and later records are silent.
  await player.seekTo(0);
  player.play();
}
