import { describe, expect, it } from 'vitest';
import { comparePartialDates, latestEntry } from './dates';

describe('comparePartialDates', () => {
  it('orders 2015 < 2015-06 < 2015-06-12', () => {
    const sorted = ['2015-06-12', '2015', '2015-06'].sort(comparePartialDates);
    expect(sorted).toEqual(['2015', '2015-06', '2015-06-12']);
  });

  it('orders by year before month', () => {
    expect(comparePartialDates('2014-12-31', '2015')).toBeLessThan(0);
  });

  it('treats identical dates as equal', () => {
    expect(comparePartialDates('2026-12-20', '2026-12-20')).toBe(0);
  });
});

describe('latestEntry', () => {
  it('returns the entry with the greatest date', () => {
    const entries = [
      { date: '2026-12', filename: 'b.md' },
      { date: '2026-12-01', filename: 'a.md' },
      { date: '2026', filename: 'c.md' },
    ];
    expect(latestEntry(entries)).toEqual({ date: '2026-12-01', filename: 'a.md' });
  });

  it('breaks ties on file name order, so a same-day "-2" entry comes last', () => {
    const entries = [
      { date: '2026-12-20', filename: '2026-12-20-2.md' },
      { date: '2026-12-20', filename: '2026-12-20.md' },
    ];
    expect(latestEntry(entries)?.filename).toBe('2026-12-20-2.md');
  });

  it('returns undefined for no entries', () => {
    expect(latestEntry([])).toBeUndefined();
  });
});
