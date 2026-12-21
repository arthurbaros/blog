import { describe, expect, it } from 'vitest';
import { partialDate, range } from './primitives';

describe('range', () => {
  it.each([
    ['1-3', [1, 2, 3]],
    ['1, 3', [1, 3]],
    ['2', [2]],
    ['1-2,5-6', [1, 2, 5, 6]],
  ])('parses "%s"', (input, expected) => {
    expect(range.parse(input)).toEqual(expected);
  });

  it('accepts an unquoted YAML number', () => {
    expect(range.parse(2)).toEqual([2]);
  });

  it.each(['', 'a', '1-', '1,,2', '3-1'])('rejects "%s"', (input) => {
    expect(range.safeParse(input).success).toBe(false);
  });
});

describe('partialDate', () => {
  it('accepts YYYY written as a YAML number', () => {
    expect(partialDate.parse(2015)).toBe('2015');
  });

  it('accepts YYYY-MM as a string', () => {
    expect(partialDate.parse('2015-06')).toBe('2015-06');
  });

  it('accepts a full date parsed by YAML as a Date', () => {
    expect(partialDate.parse(new Date('2026-12-20T00:00:00Z'))).toBe('2026-12-20');
  });

  it.each(['2015-13', '15', '2015-06-32', 'hier'])('rejects "%s"', (input) => {
    expect(partialDate.safeParse(input).success).toBe(false);
  });
});
