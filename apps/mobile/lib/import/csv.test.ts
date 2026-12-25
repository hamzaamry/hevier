import { describe, expect, it } from 'vitest';

import { parseCsvRecords } from './csv';

describe('parseCsvRecords', () => {
  it('splits lines into fields', () => {
    expect(parseCsvRecords('a,b,c\n1,2,3\n')).toEqual([
      ['a', 'b', 'c'],
      ['1', '2', '3'],
    ]);
  });

  it('reads a quoted field with a comma, a quote and a line break in it', () => {
    expect(parseCsvRecords('"a, b","say ""hi""","line 1\nline 2"\n')).toEqual([['a, b', 'say "hi"', 'line 1\nline 2']]);
  });

  it('reads Windows line endings and a last line with no line break', () => {
    expect(parseCsvRecords('a,b\r\n1,2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });

  it('drops a byte order mark at the start', () => {
    expect(parseCsvRecords('﻿title,start\nx,y\n')[0]).toEqual(['title', 'start']);
  });

  it('skips empty lines but keeps a line that holds an empty quoted field', () => {
    expect(parseCsvRecords('a\n\n\nb\n""\n')).toEqual([['a'], ['b'], ['']]);
  });

  it('keeps empty fields, and rows with a different number of fields', () => {
    expect(parseCsvRecords('a,,c\n1,2\n,\n')).toEqual([['a', '', 'c'], ['1', '2'], ['', '']]);
  });

  it('gives no records for an empty text', () => {
    expect(parseCsvRecords('')).toEqual([]);
  });

  it('throws when a quote is never closed', () => {
    expect(() => parseCsvRecords('a,"b\nc,d\n')).toThrow(/quote/);
  });

  it('reads a large file in well under a second', () => {
    const row = '"Day 1","Jan 1, 2022, 6:00 PM","Jan 1, 2022, 7:00 PM","","Bench Press (Dumbbell)",,"",0,"normal",40,8,,,\n';
    const start = performance.now();
    expect(parseCsvRecords(row.repeat(20000))).toHaveLength(20000);
    expect(performance.now() - start).toBeLessThan(1000);
  });
});
