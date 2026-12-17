import { describe, it, expect, afterEach, vi } from 'vitest';
import '../../src/components/blocks/UTableBlock.js';
import type { UTableBlock, TableCell } from '../../src/components/blocks/UTableBlock.js';

const row = (...texts: string[]): TableCell[] => texts.map((text) => ({ text, align: null }));
const total = (rows: TableCell[][]) => row('Total', String(rows.reduce((n, r) => n + Number(r[1].text), 0)), '');

async function mount(set: Partial<UTableBlock>) {
  const el = document.createElement('u-table-block') as UTableBlock;
  Object.assign(el, { headers: row('Name', 'Qty', 'Rate'), rows: [row('ann', '10', '50%'), row('bob', '5', '70%')] }, set);
  document.body.appendChild(el);
  await el.updateComplete;
  return el;
}
const foot = (el: UTableBlock) => [...el.shadowRoot!.querySelectorAll('tfoot td')].map((td) => td.textContent!.trim());

async function search(el: UTableBlock, q: string) {
  const input = el.shadowRoot!.querySelector('u-input') as HTMLElement & { value: string };
  input.value = q;
  input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  await new Promise((r) => setTimeout(r, 320));
  await el.updateComplete;
}

async function download(el: UTableBlock, label: string) {
  const blobs: Blob[] = [];
  const create = vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => { blobs.push(b as Blob); return 'blob:x'; });
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  try {
    ([...el.shadowRoot!.querySelectorAll('u-button')].find((b) => b.textContent!.includes(label)) as HTMLElement).click();
    return await blobs[0].text();
  } finally {
    create.mockRestore();
    click.mockRestore();
  }
}

describe('u-table-block footer', () => {
  afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); });

  it('draws no footer unless one is given', async () => {
    const el = await mount({});
    expect(el.shadowRoot!.querySelector('tfoot')).toBeNull();
  });

  it('🔴a function follows the rows the search leaves; cells stay as given', async () => {
    const live = await mount({ footer: total });
    expect(foot(live)).toEqual(['Total', '15', '']);
    await search(live, 'ann');
    expect(foot(live)).toEqual(['Total', '10', '']);
    const fixed = await mount({ footer: row('Total', '15', '') });
    await search(fixed, 'ann');
    expect(foot(fixed)).toEqual(['Total', '15', '']);
  });

  it('is not searched or counted', async () => {
    const el = await mount({ footer: total });
    await search(el, 'Total');
    expect(el.shadowRoot!.querySelectorAll('tbody tr').length).toBe(0);
  });

  it('🔴downloads leave it out by default and take every row when it is asked for', async () => {
    const el = await mount({ footer: total });
    await search(el, 'ann');
    expect(await download(el, 'CSV')).toBe('Name,Qty,Rate\nann,10,50%\nbob,5,70%');
    el.setAttribute('footer-in-download', '');
    await el.updateComplete;
    expect(await download(el, 'CSV')).toBe('Name,Qty,Rate\nann,10,50%\nbob,5,70%\nTotal,15,');
    const xls = await download(el, 'XLS');
    expect(xls.match(/<Row>/g)?.length).toBe(4);
    expect(xls).toContain('>15<');
  });

  it('🔴stays at the bottom of the box while the rows scroll', async () => {
    const el = await mount({ footer: total, rows: Array.from({ length: 80 }, (_, i) => row(`n${i}`, '1', '')) });
    const box = el.shadowRoot!.querySelector('.table-wrapper')!;
    expect(box.scrollHeight).toBeGreaterThan(box.clientHeight + 100);
    const gap = () => Math.abs(el.shadowRoot!.querySelector('tfoot td')!.getBoundingClientRect().bottom - (box.getBoundingClientRect().top + box.clientTop + box.clientHeight));
    expect(gap()).toBeLessThan(2);
    const cell = el.shadowRoot!.querySelector('tfoot td')!.getBoundingClientRect();
    expect(el.shadowRoot!.elementFromPoint(cell.left + 20, cell.top + cell.height / 2)!.closest('tfoot')).not.toBeNull();
  });

  it('🔴a table set through properties logs no error', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    await mount({ footer: total });
    await new Promise((r) => setTimeout(r, 20));
    expect(error).not.toHaveBeenCalled();
  });
});
