import { beforeEach, expect, test } from 'vitest';

import { followTabScroll, isTabBarShrunk, openTabBar } from './tabBarStore';

beforeEach(openTabBar);

test('scrolling down shrinks the bar, scrolling up opens it', () => {
  followTabScroll(100, 20);
  expect(isTabBarShrunk()).toBe(true);
  followTabScroll(90, -10);
  expect(isTabBarShrunk()).toBe(false);
});

test('a tiny move changes nothing, either way', () => {
  followTabScroll(100, 1);
  expect(isTabBarShrunk()).toBe(false);
  followTabScroll(120, 20);
  followTabScroll(119, -1);
  expect(isTabBarShrunk()).toBe(true);
});

test('the top of the page always opens it', () => {
  followTabScroll(100, 20);
  followTabScroll(5, 0);
  expect(isTabBarShrunk()).toBe(false);
  followTabScroll(10, 10);
  expect(isTabBarShrunk()).toBe(false);
});
