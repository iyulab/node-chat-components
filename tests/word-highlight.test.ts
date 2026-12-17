import { describe, it, expect } from 'vitest';
import { findWords } from '../src/utilities/wordHighlight.js';

const hits = (text: string, ...words: string[]) => findWords(text, words).map(([a, b]) => text.slice(a, b));

describe('findWords', () => {
  it.each([
    ['Sales were 1,350,000 won.', ['1350000'], ['1,350,000']],
    ['Sales were 1350000.', ['1,350,000'], ['1350000']],
    ['1,350,000원은 어제보다 많다', ['1350000'], ['1,350,000']],
    ['매출350건', ['350'], ['350']],
    ['up 12.50%', ['12.5'], ['12.50']],
    ['balance -5 and −5', ['-5'], ['-5', '−5']],
    ['+3 today', ['3'], ['+3']],
    ['code E2P-7JSI0O0 shipped', ['E2P-7JSI0O0'], ['E2P-7JSI0O0']],
    ['Seoul, then Seoul.', ['Seoul'], ['Seoul', 'Seoul']],
    ['서울은 크다', ['서울'], ['서울']],
    ['10~20명', ['10', '20'], ['10', '20']],
  ] as const)('marks: %s', (text, words, expected) => {
    expect(hits(text, ...words)).toEqual(expected);
  });

  it.each([
    ['code E2P-7JSI0O0 shipped', ['7', '0', '2']],
    ['model E2P-7 shipped', ['7']],
    ['on 2026-12-17', ['12', '17', '2026']],
    ['1,350,000', ['350', '1', '000']],
    ['3.5 and 1.35', ['5', '35', '3']],
    ['balance -5', ['5']],
    ['12kg', ['12']],
    ['range 10-20', ['20', '10', '-20']],
    ['Seoulite', ['Seoul']],
    ['seoul', ['Seoul']],
    ['anything', ['', '  ']],
  ] as const)('leaves alone: %s', (text, words) => {
    expect(hits(text, ...words)).toEqual([]);
  });

  it('ignores values that are not strings', () => {
    expect(findWords('5 of 7', [5, null, '7'] as unknown as string[])).toEqual([[5, 6]]);
  });
});
