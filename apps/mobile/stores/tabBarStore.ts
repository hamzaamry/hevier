import { useSyncExternalStore } from 'react';

import { TAB_BAR_MOTION } from '@/constants/motion';

// Whether the floating tab bar is shrunk to one button: scrolling a tab's page down
// shrinks it, scrolling up (or reaching the top) opens it again.

let shrunk = false;
let overWhite = false; // the page is white under it (the end of Home)
let away = false; // slid off the screen: Finish on Home
const listeners = new Set<() => void>();

function set(next: boolean) {
  if (next === shrunk) return;
  shrunk = next;
  for (const l of listeners) l();
}

// `moved`: since the page's last scroll event.
export function followTabScroll(y: number, moved: number) {
  if (y < TAB_BAR_MOTION.openNearTop) set(false);
  else if (Math.abs(moved) > TAB_BAR_MOTION.scrollSlack) set(moved > 0);
}

export function openTabBar() {
  set(false);
}

export function setTabBarOverWhite(next: boolean) {
  if (next === overWhite) return;
  overWhite = next;
  for (const l of listeners) l();
}

export function setTabBarAway(next: boolean) {
  if (next === away) return;
  away = next;
  for (const l of listeners) l();
}

export function isTabBarShrunk() {
  return shrunk;
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function useTabBarShrunk() {
  return useSyncExternalStore(subscribe, isTabBarShrunk);
}

export function useTabBarOverWhite() {
  return useSyncExternalStore(subscribe, () => overWhite);
}

export function useTabBarAway() {
  return useSyncExternalStore(subscribe, () => away);
}
