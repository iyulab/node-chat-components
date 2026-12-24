import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';
import '../../src/components/prompt/UPrompt.js';
import type { UPrompt } from '../../src/components/prompt/UPrompt.js';
import type { PromptPicker } from '../../src/types/PromptPicker.js';
import type { SendEventDetail } from '../../src/events/SendEvent.js';
import { axProp, axTree } from './ax.js';
import { commit, commitWithEnter, compose } from './ime.js';

const pickers: PromptPicker[] = [
  { sign: '@', label: 'People', items: [
    { key: 'gaon', name: '가온', note: 'reads quality records', kind: 'Agent' },
    { key: 'minsu1', name: '이민수', note: 'minsu.lee', kind: 'Person' },
    { key: 'minsu2', name: '이민수', note: 'minsu.l2', kind: 'Person' },
    { key: 'seoul', name: '서울', kind: 'Agent' },
  ] },
  { sign: '/', label: 'Commands', at: 'start', items: [{ key: 'summary', name: 'summary' }, { key: 'report', name: 'report' }] },
];

/** Real composition and the accessibility tree are read over CDP. */
const withoutCdp = server.browser !== 'chromium';

let el: UPrompt;
let sent: SendEventDetail[];
const area = () => el.shadowRoot!.querySelector('u-text-block')!.shadowRoot!.querySelector('textarea')!;
const popover = () => el.shadowRoot!.querySelector('u-popover')!;
const options = () => [...el.shadowRoot!.querySelectorAll<HTMLElement>('.option')];
const active = () => el.shadowRoot!.querySelector<HTMLElement>('.option[aria-selected="true"]');
const settle = async () => { await el.updateComplete; await new Promise((r) => setTimeout(r, 40)); await el.updateComplete; };
const type = async (text: string) => { await userEvent.keyboard(text.replace(/[[{]/g, '$&$&')); await settle(); };
const press = async (key: string) => { await userEvent.keyboard(`{${key}}`); await settle(); };

beforeEach(async () => {
  document.body.innerHTML = '<div style="height: 420px"></div>';
  el = document.createElement('u-prompt');
  el.pickers = pickers;
  document.body.append(el);
  sent = [];
  el.addEventListener('send', (e) => sent.push((e as CustomEvent<SendEventDetail>).detail));
  await settle();
  area().focus();
});
afterEach(() => { document.body.innerHTML = ''; });

describe('u-prompt pickers', () => {
  it('opens above the box at its width, and focus stays in the text', async () => {
    await type('@');
    expect(popover().open).toBe(true);
    expect(options()).toHaveLength(4);
    const list = popover().getBoundingClientRect();
    const box = el.shadowRoot!.querySelector('.base')!.getBoundingClientRect();
    expect(list.bottom).toBeLessThanOrEqual(box.top);
    expect(Math.abs(list.width - box.width)).toBeLessThan(1);
    expect(el.shadowRoot!.querySelector('u-text-block')!.shadowRoot!.activeElement).toBe(area());
    const row = options()[0].getBoundingClientRect();
    expect(el.shadowRoot!.elementFromPoint(row.x + row.width / 2, row.y + row.height / 2)?.closest('.option')).toBe(options()[0]);
    expect(row.height).toBeGreaterThanOrEqual(44);
  });

  it('two people with the same name: the chosen keys are sent in the order they stand', async () => {
    await type('  @minsu.l2');
    await press('Enter');
    await type(' @minsu.lee');
    await press('Tab');
    await type('에게');
    expect(area().value).toBe('  @이민수 @이민수에게');
    await press('Enter');
    expect(sent).toHaveLength(1);
    expect(sent[0].value).toBe('@이민수 @이민수에게');
    expect(sent[0].picks).toEqual([
      { sign: '@', key: 'minsu2', name: '이민수', start: 0, end: 4 },
      { sign: '@', key: 'minsu1', name: '이민수', start: 5, end: 9 },
    ]);
  });

  it('arrows go round the ends, Enter picks and does not send', async () => {
    await type('@');
    await press('ArrowUp');
    expect(active()!.textContent).toContain('서울');
    await press('ArrowDown');
    expect(active()!.textContent).toContain('가온');
    await press('Enter');
    expect(sent).toHaveLength(0);
    expect(area().value).toBe('@가온');
    expect(popover().open).toBe(false);
  });

  it('a click picks, and undo takes the name back out', async () => {
    await type('@가');
    await userEvent.click(options()[0]);
    await settle();
    expect(area().value).toBe('@가온');
    expect(el.picks.map((p) => p.key)).toEqual(['gaon']);
    await type('에게');
    expect(area().value).toBe('@가온에게');
    const steps: string[] = [];
    for (let i = 0; i < 3; i++) {
      await userEvent.keyboard('{ControlOrMeta>}z{/ControlOrMeta}');
      await settle();
      steps.push(area().value);
    }
    // WebKit takes everything typed since the last pause back in one step.
    if (server.browser === 'chromium') expect(steps).toEqual(['@가온에', '@가온', '@가']);
    expect(steps[2]).not.toContain('가온');
    expect(el.picks).toEqual([]);
  });

  it('Escape closes it at that place only and is taken — a layer around the prompt does not close', async () => {
    const seen: boolean[] = [];
    const listen = (e: KeyboardEvent) => { if (e.key === 'Escape') seen.push(e.defaultPrevented); };
    document.addEventListener('keydown', listen);
    await type('@');
    await press('Escape');
    await press('Escape');
    document.removeEventListener('keydown', listen);
    expect(seen).toEqual([true, false]);
    await type('가');
    expect(popover().open).toBe(false);
    await type(' @');
    expect(popover().open).toBe(true);
  });

  it('changing one letter of a chosen name takes it out', async () => {
    await type('@minsu.l2');
    await press('Enter');
    expect(el.picks).toHaveLength(1);
    await press('Backspace');
    expect(el.picks).toHaveLength(0);
  });

  it('a value set from outside keeps no choice made in another text', async () => {
    await type('@minsu.l2');
    await press('Enter');
    el.value = '@이민수 다른 글';
    await settle();
    expect(el.picks).toEqual([]);
    expect(popover().open).toBe(false);
  });

  it('a path is text, a command is picked', async () => {
    await type('/etc');
    expect(popover().open).toBe(false);
    el.value = '';
    await settle();
    await type('/re');
    expect(options().map((o) => o.textContent!.trim().replace(/\s+/g, ' '))).toEqual(['r report']);
    await press('Enter');
    await press('Enter');
    expect(sent[0].picks!.map((p) => p.key)).toEqual(['report']);
  });

  it.skipIf(withoutCdp)('real composition: the syllable in progress finds the name, and Enter that ends it neither picks nor sends', async () => {
    await type('@');
    await compose(['ㅅ', '서', '성']);
    await settle();
    expect(options()).toHaveLength(1);
    expect(options()[0].textContent).toContain('서울');
    await commitWithEnter('서');
    await settle();
    expect(area().value).toBe('@서');
    expect(sent).toHaveLength(0);
    await compose(['우', '울']);
    await commit('울');
    await settle();
    expect(popover().open).toBe(false);
    expect(el.picks.map((p) => p.key)).toEqual(['seoul']);
  });

  it.skipIf(withoutCdp)('assistive technology gets the list, the current row and how many there are', async () => {
    await type('@');
    await press('ArrowDown');
    const tree = await axTree();
    const named = (role: string) => tree.filter((n) => !n.ignored && n.role?.value === role).map((n) => n.name?.value);
    expect(named('listbox')).toEqual(['People']);
    expect(named('option')).toHaveLength(4);
    const input = tree.find((n) => n.role?.value === 'textbox' && n.name?.value === 'Message')!;
    expect(axProp(input, 'autocomplete')).toBe('list');
    const related = input.properties!.find((p) => p.name === 'activedescendant')!.value.relatedNodes!;
    const row = tree.find((n) => n.backendDOMNodeId === related[0].backendDOMNodeId)!;
    expect(row.name!.value).toBe('이민수, Person, minsu.lee');
    expect(el.shadowRoot!.querySelector('[role="status"]')!.textContent).toBe('Suggestions: 4');
    await press('Escape');
    await new Promise((r) => setTimeout(r, 350)); // the list fades out
    expect((await axTree()).some((n) => !n.ignored && n.role?.value === 'listbox')).toBe(false);
  });

  it('without room above it opens below', async () => {
    document.body.prepend(el);
    window.scrollTo(0, 0);
    area().focus();
    await type('@');
    const box = el.shadowRoot!.querySelector('.base')!.getBoundingClientRect();
    expect(popover().getBoundingClientRect().top).toBeGreaterThanOrEqual(box.bottom);
  });

  it('no pickers: no list, and `send` carries no `picks`', async () => {
    el.pickers = undefined;
    await settle();
    await type('@가온');
    expect(el.shadowRoot!.querySelector('u-popover')).toBeNull();
    await press('Enter');
    expect('picks' in sent[0]).toBe(false);
  });
});

describe('u-text-block marks', () => {
  /** Share of pixels in the box that differ from the white ground, and whether any dark letter is there. */
  async function read(box: DOMRect) {
    const base64 = await page.screenshot({ save: false });
    const img = new Image();
    img.src = `data:image/png;base64,${base64}`;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    const s = img.width / innerWidth;
    const { data } = ctx.getImageData(box.x * s, box.y * s, box.width * s, box.height * s);
    let tinted = 0;
    let dark = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] < 250) tinted++;
      if (data[i] < 90) dark++;
    }
    return { tinted: tinted / (data.length / 4), dark };
  }

  it('the chosen name has a ground behind its letters, the rest has none', async () => {
    document.body.style.background = '#fff';
    await type('@가온에게 물어봅니다');
    await settle();
    const mark = el.shadowRoot!.querySelector('u-text-block')!.shadowRoot!.querySelector('mark')!;
    expect(mark.textContent).toBe('@가온');
    const box = mark.getBoundingClientRect();
    const on = await read(box);
    expect(on.tinted).toBeGreaterThan(0.9);
    expect(on.dark).toBeGreaterThan(10);
    const after = await read(new DOMRect(box.right + 2, box.y, 60, box.height));
    expect(after.tinted).toBeLessThan(0.6);
  });

  it('the ground scrolls with a long text', async () => {
    el.maxRows = 3;
    await settle();
    await type('@가온');
    for (let i = 0; i < 6; i++) await userEvent.keyboard('{Shift>}{Enter}{/Shift}');
    await settle();
    await new Promise((r) => setTimeout(r, 100));
    const block = el.shadowRoot!.querySelector('u-text-block')!;
    expect(area().scrollTop).toBeGreaterThan(20);
    expect(block.shadowRoot!.querySelector('pre')!.scrollTop).toBe(area().scrollTop);
  });

  it('the caret stays in view when many lines arrive at once', async () => {
    el.maxRows = 3;
    await settle();
    // 붙여넣기처럼 한 번에 — 칸의 높이는 그 뒤에 정해진다.
    document.execCommand('insertText', false, 'one\ntwo\nthree\nfour\nfive\nsix\nseven');
    await settle();
    const end = area().scrollHeight - area().clientHeight;
    expect(end).toBeGreaterThan(60);
    expect(area().scrollTop).toBeGreaterThanOrEqual(end - 5);
  });

  it('takes focus with the caret after text that was just put in', async () => {
    area().blur();
    el.value = 'By item';
    el.focus();
    await settle();
    await type(' and month');
    expect(el.value).toBe('By item and month');
  });
});
