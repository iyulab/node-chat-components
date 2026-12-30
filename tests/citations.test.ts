import { describe, expect, it } from 'vitest';
import { citationsIn } from '../src/utilities/citations.js';

const known = (n: number) => (n <= 2 ? { type: 'document' as const, title: `Source ${n}` } : undefined);

describe('citationsIn', () => {
  it('takes the marks out and says where they were', () => {
    const { value, refs } = citationsIn('One [1]. Two[2][1].', known);
    expect(value).toBe('One . Two.');
    expect(refs.map((r) => [r.endIndex, r.label])).toEqual([[4, '1'], [9, '2'], [9, '1']]);
  });

  it('leaves unknown numbers, links and code as written', () => {
    for (const text of ['See [3].', '[1](https://example.com)', '`a[1]`', '```\na[1]\n```', '~~~js\na[1]\n~~~', '[1]: https://example.com', '\\[1]']) {
      expect(citationsIn(text, known), text).toEqual({ value: text, refs: [] });
    }
  });

  it('goes on after a fence has closed', () => {
    expect(citationsIn('```\na[1]\n```\nb[1]', known)).toMatchObject({ value: '```\na[1]\n```\nb', refs: [{ label: '1' }] });
  });
});
