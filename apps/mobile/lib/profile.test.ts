import { describe, expect, it } from 'vitest';
import { initials, photoHeight, pillsFit, profileLine } from './profile';

describe('initials', () => {
  it('takes the first and the last word', () => {
    expect(initials('Hamza Amri')).toBe('HA');
    expect(initials('ana maria lopez')).toBe('AL');
    expect(initials('  teacup ')).toBe('T');
  });

  it('keeps a character whole and accepts no name', () => {
    expect(initials('💪 Sam')).toBe('💪S');
    expect(initials('   ')).toBe('');
  });
});

describe('profileLine', () => {
  it('says it all on one line', () => {
    expect(profileLine(189, 178, 25)).toBe('189 workouts · 178 hours · 25 weeks in a row');
    expect(profileLine(1234, 1, 2)).toBe('1,234 workouts · 1 hour · 2 weeks in a row');
  });

  it('leaves out what is not there yet', () => {
    expect(profileLine(1, 0, 1)).toBe('1 workout');
    expect(profileLine(0, 0, 0)).toBe('');
  });
});

describe('photoHeight', () => {
  it('is square, up to half the screen', () => {
    expect(photoHeight(411, 914)).toBe(411);
    expect(photoHeight(600, 800)).toBe(400);
  });
});

describe('pillsFit', () => {
  it('leaves only the icon of "Add photo" on a narrow phone or with a long month', () => {
    expect(pillsFit(['November', '5 days left', 'Add photo'], 411 - 32, 1)).toBe(true);
    expect(pillsFit(['November', '5 days left', 'Add photo'], 360 - 32, 1)).toBe(false);
    expect(pillsFit(['September', '20 days left', 'Add photo'], 393 - 32, 1)).toBe(false);
    expect(pillsFit(['November', '5 days left', 'Add photo'], 411 - 32, 2)).toBe(false);
  });
});
