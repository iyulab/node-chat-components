import { describe, it, expect, afterEach } from 'vitest';
import '../../src/components/blocks/UTableBlock.js';
import type { UTableBlock, TableCell } from '../../src/components/blocks/UTableBlock.js';

const ALIGNS = ['left', 'center', 'right'] as const;
const row = (text: string): TableCell[] => ALIGNS.map((align) => ({ text, align }));

describe('u-table-block: a value in a column wider than its longest line stands where the column is aligned', () => {
  afterEach(() => { document.body.replaceChildren(); });

  for (const dir of ['ltr', 'rtl']) {
    it(dir, async () => {
      const el = document.createElement('u-table-block') as UTableBlock;
      el.dir = dir;
      el.style.width = '2000px';
      Object.assign(el, { headers: row('Left'), rows: [row('3')], footer: row('3') });
      document.body.appendChild(el);
      await el.updateComplete;
      for (const line of ['tbody tr', 'tfoot tr']) {
        const cells = [...el.shadowRoot!.querySelectorAll<HTMLElement>(`${line} td`)];
        expect(cells).toHaveLength(3);
        for (const [i, cell] of cells.entries()) {
          const box = cell.getBoundingClientRect();
          const value = cell.querySelector('bdi')!.getBoundingClientRect();
          expect(box.width, 'the column is wider than the longest line').toBeGreaterThan(500);
          const [before, after] = [value.left - box.left, box.right - value.right];
          if (ALIGNS[i] === 'left') expect(before).toBeCloseTo(12, 0);
          if (ALIGNS[i] === 'right') expect(after).toBeCloseTo(12, 0);
          if (ALIGNS[i] === 'center') expect(before).toBeCloseTo(after, 0);
        }
      }
    });
  }
});
