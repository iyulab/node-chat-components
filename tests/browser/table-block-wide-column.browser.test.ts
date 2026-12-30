import { afterEach, expect, it } from 'vitest';
import '../../src/components/blocks/UTableBlock.js';

afterEach(() => { document.body.innerHTML = ''; });

it('cells of a column wider than the text limit line up with their header', async () => {
  const el = document.createElement('u-table-block');
  el.style.cssText = 'display:block;width:1400px';
  const cell = (text: string, align: 'left' | 'center' | 'right') => ({ text, align });
  el.headers = [cell('Name', 'left'), cell('Middle', 'center'), cell('Amount', 'right')];
  el.rows = [[cell('A', 'left'), cell('mid', 'center'), cell('1,000', 'right')]];
  document.body.append(el);
  await el.updateComplete;
  const words = (c: Element) => { const r = document.createRange(); r.selectNodeContents(c.querySelector('bdi') ?? c); return r.getBoundingClientRect(); };
  const [, middle, amount] = [...el.shadowRoot!.querySelectorAll('tbody td, tbody th')];
  expect(amount.getBoundingClientRect().right - words(amount).right).toBeLessThan(16);
  const box = middle.getBoundingClientRect();
  expect(Math.abs(words(middle).left + words(middle).right - box.left - box.right)).toBeLessThan(4);
});
