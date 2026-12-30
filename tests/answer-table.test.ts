import { describe, expect, it } from 'vitest';
import { answerTable, evidenceIn } from '../src/utilities/answerTable.js';
import type { DataAnswer } from '../src/types/Answer.js';

const table = (data: DataAnswer) => answerTable(data, 'Total')!;
const texts = (cells?: { text: string }[]) => cells?.map((c) => c.text);
const amount = { name: 'amount', total: 'sum' as const };

describe('answerTable', () => {
  it('draws columns known only by name, without a total', () => {
    const t = table({ columns: ['name', 'qty'], rows: [{ name: 'a', qty: 1 }, { name: 'b', qty: null }] });
    expect(texts(t.headers)).toEqual(['name', 'qty']);
    expect(t.rows.map(texts)).toEqual([['a', '1'], ['b', '']]);
    expect(t.rows[0].map((c) => c.align)).toEqual([null, 'right']);
    expect(t.footer).toBeUndefined();
  });

  it('draws nothing without columns or rows', () => {
    expect(answerTable({}, 'Total')).toBeUndefined();
    expect(answerTable({ columns: ['a'], rows: [] }, 'Total')).toBeUndefined();
  });

  it('folds a code under its name, and shows the code alone when there is no name', () => {
    const t = table({ columns: [{ name: 'code', label: 'Customer', nameColumn: 'name' }, 'name'], rows: [{ code: 'C-1', name: 'Ann' }, { code: 'C-2', name: null }] });
    expect(t.headers).toEqual([{ text: 'Customer', align: null, detail: 'code' }]);
    expect(t.rows.map(([c]) => [c.text, c.detail])).toEqual([['Ann', 'C-1'], ['C-2', undefined]]);
  });

  it('keeps a code column whose name column was not sent', () => {
    expect(table({ columns: [{ name: 'code', nameColumn: 'gone' }], rows: [{ code: 'C-1' }] }).rows[0][0].text).toBe('C-1');
  });

  it('adds up only what may be added up', () => {
    const t = table({ columns: ['name', amount, { name: 'rate', total: null }], rows: [{ name: 'a', amount: 0.1, rate: '5%' }, { name: 'b', amount: 0.2, rate: '7%' }] });
    expect(texts(t.footer)).toEqual(['Total', '0.3', '—']);
  });

  it('never adds up the rows of a table that was cut', () => {
    const cut = { columns: ['name', amount], rows: [{ name: 'a', amount: 1000 }], truncated: true };
    expect(table(cut).footer).toBeUndefined();
    expect(texts(table({ ...cut, totals: { amount: 5000 } }).footer)).toEqual(['Total', '5,000']);
  });

  it('writes a year without a separator and an amount with one, and keeps the value', () => {
    const [year, sum] = table({ columns: ['year', amount], rows: [{ year: 2026, amount: 2026 }] }).rows[0];
    expect([year.text, sum.text, sum.value]).toEqual(['2026', '2,026', 2026]);
  });

  it('writes a date without its empty time', () => {
    const read = (at: string) => table({ columns: ['at'], rows: [{ at }] }).rows[0][0].text;
    expect(read('2026-11-01T00:00:00')).toBe('2026-11-01');
    expect(read('2026-11-01T09:30:00.120Z')).toBe('2026-11-01 09:30:00Z');
    expect(read('T-shirt')).toBe('T-shirt');
  });
});

describe('evidenceIn', () => {
  it('has values, names and totals, but no small whole number that a date or a count could match', () => {
    expect(evidenceIn({ rows: [{ a: 'Ann', b: 11, c: 5, d: 3.5, e: '+18%', f: '12', g: null }], totals: { b: 312 } })).toEqual(['Ann', '3.5', '18%', '312']);
  });
});
