import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../../src/components/thread/UThread.js';
import type { UThread } from '../../src/components/thread/UThread.js';
import type { DataAnswer, DocumentAnswer } from '../../src/types/Answer.js';
import type { Turn } from '../../src/types/Turn.js';

const sales: DataAnswer = {
  outcome: 'answered',
  columns: [{ name: 'code', label: 'Customer', nameColumn: 'name' }, 'name', { name: 'amount', label: 'Sales', unit: 'EUR', total: 'sum' }, { name: 'share', label: 'Share', total: null }],
  rows: [{ code: 'C-10', name: 'Ann Works', amount: 1200, share: '60%' }, { code: 'C-9', name: 'Bob Tools', amount: 900, share: '40%' }],
  followUps: ['By item', 'Compare with last year'],
};
const turn = (kind: string, data: unknown, text = 'Ann Works sold 1,200 EUR in 11 days.', over: Partial<Turn> = {}): Turn =>
  ({ id: 't', question: 'Sales last month?', state: 'completed', stages: [], parts: [{ type: 'text', text }, { type: 'data', kind, data }], ...over });

let el: UThread;
const settle = async (ms = 150) => { await new Promise((r) => setTimeout(r, ms)); await el.updateComplete; };
const mount = async (t: Turn, props: Partial<UThread> = {}) => {
  el = Object.assign(document.createElement('u-thread'), { turns: [t], ...props });
  document.body.append(el);
  await settle();
};
const all = (selector: string, root: ParentNode = el.shadowRoot!): HTMLElement[] => [
  ...root.querySelectorAll<HTMLElement>(selector),
  ...[...root.querySelectorAll('*')].flatMap((e) => (e.shadowRoot ? all(selector, e.shadowRoot) : [])),
];
const one = (selector: string) => all(selector)[0];
const words = (selector: string) => all(selector).map((e) => e.textContent!.replace(/\s+/g, ' ').trim());
const heard = (name: string) => { const spy = vi.fn(); document.addEventListener(name, spy); return () => spy.mock.calls.map(([e]) => (e as CustomEvent).detail); };
const active = () => { let a: Element | null = document.activeElement; while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement; return a; };

beforeEach(() => { document.body.style.cssText = 'margin:0;height:700px'; });
afterEach(() => { document.body.innerHTML = ''; document.body.style.cssText = ''; });

describe('an answer from data', () => {
  it('stands as text and table together, with names over codes and a total only where it means something', async () => {
    await mount(turn('data-query', sales));
    expect(all('u-marked-block')).toHaveLength(1);
    expect(words('thead th')).toEqual(['Customer', 'Sales (EUR)', 'Share']);
    expect(words('tbody th')).toEqual(['Ann WorksC-10', 'Bob ToolsC-9']);
    expect(words('tfoot td')).toEqual(['Total', '2,100', '—']);
  });

  it('marks what the data holds, not every number', async () => {
    await mount(turn('data-query', { ...sales, rows: [...sales.rows!, { code: 'C-8', name: 'Cid', amount: 11, share: '0%' }] }));
    await settle(200);
    const marked = [...(CSS.highlights.get('u-chat-highlight') as Highlight)].map((r) => r.toString());
    expect(marked.sort()).toEqual(['1,200', 'Ann Works']);
  });

  it('sorts by value, not by the text on screen, and finds a code', async () => {
    await mount(turn('data-query', sales));
    all('.sort-button')[1].click();
    await settle();
    expect(words('tbody th')[0]).toContain('Bob');
    const input = one('u-input') as HTMLElement & { value: string };
    input.value = 'C-10';
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    await settle(350);
    expect(words('tbody th')).toEqual(['Ann WorksC-10']);
  });

  it('downloads values and codes in columns of their own', async () => {
    await mount(turn('data-query', sales));
    const blobs: Blob[] = [];
    const create = vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => { blobs.push(b as Blob); return 'blob:x'; });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    all('.toolbar-right u-button').forEach((b) => b.click());
    create.mockRestore(); click.mockRestore();
    const [xls, csv] = await Promise.all(blobs.map((b) => b.text()));
    expect(csv.split('\n')).toEqual(['Customer,code,Sales (EUR),Share', 'Ann Works,C-10,1200,60%', 'Bob Tools,C-9,900,40%', 'Total,,2100,']);
    expect(xls).toContain('<Data ss:Type="Number">1200</Data>');
  });

  it('says that rows are missing, and shows the total of the source', async () => {
    await mount(turn('data-query', { ...sales, truncated: true, rowCount: 48, totals: { amount: 99000 } }));
    expect(words('.note')).toEqual(['Showing 2 of 48 rows · the totals cover every row']);
    expect(words('.toolbar-count')[0]).toContain('2 / 48');
    expect(words('tfoot td')[1]).toBe('99,000');
  });

  it('keeps the name in view while the table is moved sideways', async () => {
    el?.remove();
    document.body.style.width = '320px';
    await mount(turn('data-query', { ...sales, columns: [...sales.columns!, ...['a', 'b', 'c', 'd'].map((n) => ({ name: n, label: `Long column name ${n}` }))] }));
    const box = one('.table-wrapper');
    expect(box.scrollWidth).toBeGreaterThan(box.clientWidth + 100);
    box.scrollLeft = 200;
    await settle();
    for (const cell of [one('tbody th'), one('thead th'), one('tfoot td')]) {
      const { left, top, height } = cell.getBoundingClientRect();
      expect(left).toBeCloseTo(box.getBoundingClientRect().left, 0);
      const hit = (cell.getRootNode() as ShadowRoot).elementFromPoint(left + 20, top + height / 2);
      expect(cell.contains(hit), cell.outerHTML.slice(0, 60)).toBe(true);
    }
  });

  it('warns before the text when the period was not used, and offers the question to correct', async () => {
    await mount(turn('data-query', { ...sales, periodIgnored: true }));
    const composed = heard('compose');
    expect(one('.notice.warn').getBoundingClientRect().bottom).toBeLessThan(one('u-marked-block').getBoundingClientRect().top);
    await userEvent.click(one('.notice.warn u-button'));
    await userEvent.click(all('.follow-ups button')[1]);
    expect(composed()).toEqual([{ text: 'Sales last month?' }, { text: 'Compare with last year' }]);
  });

  it('shows a withheld text as a warning over the table, never as the answer', async () => {
    await mount(turn('data-query', { ...sales, outcome: 'unverified' }, 'The text was withheld.'));
    expect(words('.notice.warn .said')).toEqual(['The text was withheld.']);
    expect(all('u-marked-block')).toHaveLength(0);
    expect(all('u-table-block')).toHaveLength(1);
  });

  it('answers each branch with its own text and table', async () => {
    await mount(turn('data-query', { outcome: 'branched', columns: [], rows: [], parts: [{ ...sales, question: 'By amount', text: 'One.' }, { ...sales, question: 'By share', text: 'Two.' }] }, 'Two ways.'));
    expect(words('.branch h3')).toEqual(['1By amount', '2By share']);
    expect(all('u-table-block')).toHaveLength(2);
  });

  it('gives way to what the app draws, and leaves out a kind nobody draws', async () => {
    const own = document.createElement('i');
    await mount(turn('data-query', sales), { renderPart: () => own });
    expect(own.isConnected).toBe(true);
    expect(all('u-data-answer')).toHaveLength(0);
    expect(all('u-marked-block')).toHaveLength(1);
    el.remove();
    await mount(turn('other', {}));
    expect(all('u-marked-block')).toHaveLength(1);
  });

  it('survives data that is not what it should be', async () => {
    for (const data of [null, 3, {}, { columns: null, rows: null, parts: null, followUps: null, period: null }]) {
      await mount(turn('data-query', data));
      expect(words('u-thread, .turn'), JSON.stringify(data)).toHaveLength(1);
      expect(all('u-marked-block')).toHaveLength(1);
      el.remove();
    }
  });
});

describe('an answer from documents', () => {
  const rules: DocumentAnswer = { outcome: 'answered', cited: [2], citations: [
    { n: 1, title: 'Travel', heading: null, content: 'Unrelated.' },
    { n: 2, title: 'Lodging', heading: 'Article 7', content: 'The limit is 120. '.repeat(40) }] };

  it('turns [n] into a mark that leads to its passage, by keyboard too', async () => {
    await mount(turn('document-query', rules, 'The limit is 120 [2]. More [9].'));
    await settle(200);
    expect(words('u-ref-tag > :not([slot])').concat(one('u-ref-tag').childNodes[0].textContent!.trim())).toEqual(['2']);
    expect(one('u-marked-block').shadowRoot!.textContent).toContain('More [9]');
    expect(words('li .title')).toEqual(['Travel', 'Lodging']);
    expect(all('li').map((l) => l.classList.contains('uncited'))).toEqual([true, false]);
    const mark = one('u-ref-tag').shadowRoot!.querySelector('a')!;
    expect(mark.getAttribute('role')).toBe('button');
    mark.focus();
    await userEvent.keyboard('{Enter}');
    await settle();
    expect((active() as HTMLElement).dataset.n).toBe('2');
    expect(all('li.selected')).toHaveLength(1);
  });

  it('without marks it does not say how many passages were cited, nor quiets any — with an empty cited list it does', async () => {
    const list = () => document.querySelector('u-thread')!.shadowRoot!.querySelector('u-document-answer')!.shadowRoot!;
    const citations = rules.citations!;
    await mount(turn('document-query', { citations }, 'The limit is 120.'));
    expect(list().querySelector('summary')!.textContent).toBe(`Passages found: ${citations.length}`);
    expect(list().querySelector('.uncited')).toBeNull();
    document.body.innerHTML = '';
    await mount(turn('document-query', { citations, cited: [] }, 'The limit is 120.'));
    expect(list().querySelector('summary')!.textContent).toBe(`Passages found: ${citations.length} · cited in the answer: 0`);
    expect(list().querySelectorAll('.uncited')).toHaveLength(citations.length);
  });

  it('shows the beginning of a long passage and the rest on request', async () => {
    await mount(turn('document-query', rules, 'x [2]'));
    const content = () => words('li:nth-child(2) .content')[0];
    expect(content().length).toBeLessThan(400);
    await userEvent.click(one('.rest'));
    await settle();
    expect(content()).toBe(rules.citations![1].content.trim());
  });
});

describe('rating an answer', () => {
  const rated = async (props: Partial<UThread> = {}) => {
    await mount(turn('data-query', sales), { rateable: true, rateReasons: ['Wrong figures', 'Too long'], ...props });
    el.addEventListener('rate', (e) => { el.turns = [{ ...el.turns[0], rating: e.detail.rating ?? undefined }]; });
    return heard('rate');
  };
  const press = async (selector: string, at = 0) => { await userEvent.click(all(selector)[at]); await settle(); };

  it('is there only when the app takes it, and not for an answer without data to see', async () => {
    await mount(turn('data-query', sales));
    expect(all('u-answer-rating')).toHaveLength(0);
    el.remove();
    await mount(turn('data-query', { outcome: 'no_views' }), { rateable: true });
    expect(all('u-answer-rating')).toHaveLength(0);
  });

  it('counts at once, asks for the reason, and keeps it in view', async () => {
    const got = await rated();
    await press('.bad');
    expect(got()).toEqual([{ rating: { value: 'bad' }, turnId: 't' }]);
    expect(active()?.localName).toBe('form');
    await press('.reasons button');
    await userEvent.fill(one('u-answer-rating').shadowRoot!.querySelector('u-textarea')!.shadowRoot!.querySelector('textarea')!, 'row 2');
    await press('.end u-button', 1);
    expect(got()[1]).toEqual({ rating: { value: 'bad', reason: 'Wrong figures — row 2' }, turnId: 't' });
    expect(all('form')).toHaveLength(0);
    expect(words('.said').at(-1)).toContain('Wrong figures — row 2');
  });

  it('stays when the reason is not given, and goes when pressed again', async () => {
    const got = await rated();
    await press('.bad');
    await userEvent.keyboard('{Escape}');
    await settle();
    expect(all('form')).toHaveLength(0);
    expect(el.turns[0].rating).toEqual({ value: 'bad' });
    await press('.bad');
    expect(got().at(-1)).toEqual({ rating: null, turnId: 't' });
    expect(all('form')).toHaveLength(0);
  });
});
