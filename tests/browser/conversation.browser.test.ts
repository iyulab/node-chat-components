import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import '../../src/components/conversation/UConversation.js';
import type { UConversation } from '../../src/components/conversation/UConversation.js';
import type { UConversationList } from '../../src/components/conversation/UConversationList.js';
import type { ConversationSource, ConversationSummary } from '../../src/types/Conversation.js';
import type { Turn } from '../../src/types/Turn.js';

const ago = (days: number) => { const d = new Date(); d.setDate(d.getDate() - days); return d.toISOString(); };
const saved: ConversationSummary[] = [
  { id: 'a', title: 'Alpha', updatedAt: ago(0) }, { id: 'b', title: 'Beta', updatedAt: ago(1) }, { id: 'c', title: 'Gamma', updatedAt: ago(60) },
];
const turn = (question: string): Turn => ({ id: question, question, state: 'completed', stages: [], parts: [{ type: 'text', text: `Answer to ${question}` }] });
const source = (over: Partial<ConversationSource> = {}): ConversationSource => ({
  open: async (id) => ({ title: `Title ${id}`, turns: [turn(`q-${id}`)] }),
  async *ask() { yield { type: 'text', delta: 'Yes' }; yield { type: 'end', state: 'completed' }; },
  list: async ({ search, loaded }) => ({ items: loaded ? [] : saved.filter((i) => !search || i.title.includes(search)) }),
  rename: async () => {}, remove: async () => {}, ...over,
});

let el: UConversation;
let changes: (string | undefined)[];
const settle = async (ms = 80) => { await el.updateComplete; await new Promise((r) => setTimeout(r, ms)); await el.updateComplete; };
const mount = async (props: Partial<UConversation> = {}, width = 1000) => {
  el = Object.assign(document.createElement('u-conversation'), { source: source(), ...props });
  el.style.cssText = `width:${width}px;height:600px`;
  el.addEventListener('conversation-change', (e) => changes.push(e.detail.id));
  document.body.append(el);
  await settle(150);
};
const $ = <T extends Element = HTMLElement>(s: string) => el.shadowRoot!.querySelector<T>(s)!;
const list = () => $<UConversationList>('u-conversation-list');
const inList = <T extends Element = HTMLElement>(s: string) => [...list().shadowRoot!.querySelectorAll<T>(s)];
const row = (title: string) => inList('button.item').find((b) => b.textContent!.includes(title))!;
const prompt = () => $('u-prompt') as HTMLElementTagNameMap['u-prompt'];
const questions = () => $('u-thread').shadowRoot!.querySelectorAll('.question').length;
const send = async (text: string) => { prompt().value = text; await settle(0); prompt().submit(); await settle(); };
const menu = async (title: string, item: string) => {
  const li = row(title).closest('li')!;
  await userEvent.hover(li);
  await userEvent.click(li.querySelector('u-icon-button')!);
  await settle();
  await userEvent.click([...li.querySelectorAll('u-menu-item')].find((m) => m.textContent!.includes(item))!);
  await settle();
};

beforeEach(async () => { await page.viewport(1100, 700); document.body.innerHTML = ''; document.body.style.margin = '0'; changes = []; });
afterEach(async () => { document.body.innerHTML = ''; await page.viewport(414, 896); });

describe('u-conversation', () => {
  it('opens a conversation from the list, and tells the page', async () => {
    await mount();
    expect(inList('.day').map((d) => d.textContent)).toEqual(['Today', 'Yesterday', 'Older']);
    await userEvent.click(row('Beta'));
    await settle();
    expect(changes).toEqual(['b']);
    expect($('h1').textContent).toContain('Beta');
    expect(questions()).toBe(1);
    expect(row('Beta').getAttribute('aria-current')).toBe('true');
    el.conversationId = 'a';
    await settle();
    expect($('h1').textContent).toContain('Alpha');
    expect(changes).toEqual(['b']);
  });

  it('the heading of the list stays on one line, whatever the width and the size of the text', async () => {
    await mount();
    for (const [width, size] of [['', '16px'], ['220px', '16px'], ['', '22px']]) {
      el.style.setProperty('--conversation-list-width', width || null);
      el.style.fontSize = size;
      await settle();
      const h2 = inList('h2')[0];
      const range = document.createRange();
      range.selectNodeContents(h2);
      expect(range.getClientRects().length, `${width} ${size}`).toBe(1);
      expect(h2.scrollWidth, `${width} ${size}`).toBeLessThanOrEqual(h2.clientWidth);
    }
  });

  it('a new conversation gets its id and its place in the list with the first question', async () => {
    const ask = vi.fn(source().ask);
    const open = vi.fn(source().open);
    await mount({ source: source({ ask, open }) });
    expect($('h1').textContent).toBe('New conversation');
    await send('How much?');
    expect(ask.mock.calls[0][0]).toMatchObject({ conversationId: changes[0], question: 'How much?' });
    expect(changes).toHaveLength(1);
    expect(prompt().value).toBe('');
    expect(inList('button.item')[0].textContent).toContain('How much?');
    expect(open).not.toHaveBeenCalled();
    await send('And then?');
    expect(changes).toHaveLength(1);
    expect(questions()).toBe(2);
  });

  it('what was being written stays with its conversation, and is kept when nothing could be asked', async () => {
    await mount({ conversationId: 'a', source: source({ open: async (id) => { if (id === 'c') throw new Error('down'); return { turns: [turn(id)] }; } }) });
    prompt().value = 'draft for a';
    await userEvent.click(row('Gamma'));
    await settle();
    expect(prompt().value).toBe('');
    await send('for c');
    expect(prompt().value).toBe('for c');
    await userEvent.click(row('Alpha'));
    await settle();
    expect(prompt().value).toBe('draft for a');
  });

  it('renames in place, and the name shows above the conversation', async () => {
    const rename = vi.fn(async () => {});
    await mount({ conversationId: 'b', source: source({ rename }) });
    await menu('Beta', 'Rename');
    const input = inList('.edit u-input')[0];
    expect(list().shadowRoot!.activeElement).toBe(input);
    (input as HTMLElementTagNameMap['u-input']).value = 'New name';
    await userEvent.keyboard('{Enter}');
    await settle();
    expect(rename).toHaveBeenCalledWith('b', 'New name');
    expect($('h1').textContent).toBe('New name');
    expect(list().shadowRoot!.activeElement).toBe(row('New name'));
  });

  it('asks before deleting, with the focus on the way back; deleting the open one starts a new one', async () => {
    const remove = vi.fn(async () => {});
    await mount({ conversationId: 'b', source: source({ remove }) });
    await menu('Beta', 'Delete');
    await userEvent.keyboard('{Enter}');
    await settle();
    expect(remove).not.toHaveBeenCalled();
    await menu('Beta', 'Delete');
    await userEvent.click(inList('.edit u-button').find((b) => b.textContent!.includes('Delete'))!);
    await settle();
    expect(remove).toHaveBeenCalledWith('b');
    expect(row('Beta')).toBeUndefined();
    expect(changes).toEqual([undefined]);
    expect(questions()).toBe(0);
  });

  it('a source without a list, names or deletion shows none of them', async () => {
    await mount({ source: source({ rename: undefined, remove: undefined }) });
    expect(inList('u-menu-button')).toHaveLength(0);
    document.body.innerHTML = '';
    await mount({ source: source({ list: undefined }) });
    expect(list()).toBeNull();
    await send('Hello');
    expect($('h1').textContent).toBe('Hello');
  });

  it('an example fills the input and is not sent', async () => {
    const ask = vi.fn(source().ask);
    await mount({ source: source({ ask }), examples: [{ question: 'Sales last month' }] });
    await userEvent.click($('.hello button'));
    expect(prompt().value).toBe('Sales last month');
    expect(ask).not.toHaveBeenCalled();
  });

  it('answers a question of the source through the thread', async () => {
    const answer = vi.fn(async () => {});
    await mount({ source: source({ answer, async *ask() { yield { type: 'ask', id: 'x', prompt: 'Go?', choices: [{ key: 'y', label: 'Yes' }] }; await new Promise(() => {}); } }) });
    await send('do it');
    const block = $('u-thread').shadowRoot!.querySelector('u-ask-block')!;
    await userEvent.click(block.shadowRoot!.querySelector('u-button')!);
    expect(answer).toHaveBeenCalledWith(changes[0], expect.any(String), 'x', { keys: ['y'] });
  });

  it('in a narrow place the list covers the thread, also over cells that stick, and Escape goes back', async () => {
    const rows = [{ type: 'data' as const, kind: 'data-query', data: { columns: ['n', 'v'], rows: Array.from({ length: 9 }, (_, i) => ({ n: `n${i}`, v: i })) } }];
    await mount({ conversationId: 'a', source: source({ open: async () => ({ turns: [{ ...turn('q'), parts: rows }] }) }) }, 390);
    expect(getComputedStyle($('.side')).display).toBe('none');
    await userEvent.click($('.to-list'));
    await settle();
    expect($('.main').inert).toBe(true);
    // 짚어 보기는 inert 를 건너뛴다 — 칠해진 순서를 보려고 재는 동안만 푼다.
    $('.main').inert = false;
    for (const x of [40, 200]) for (let y = 80; y < 590; y += 10) expect(el.shadowRoot!.elementFromPoint(x, y)).toBe(list());
    $('.main').inert = true;
    expect(list().shadowRoot!.activeElement).toBe(row('Alpha'));
    await userEvent.keyboard('{Escape}');
    await settle();
    expect(getComputedStyle($('.side')).display).toBe('none');
    expect(el.shadowRoot!.activeElement).toBe($('.to-list'));
  });

  it('starts again after it was moved in the page', async () => {
    await mount({ conversationId: 'a' });
    document.body.append(document.createElement('hr'), el);
    await settle(150);
    expect(questions()).toBe(1);
    expect(inList('button.item')).toHaveLength(3);
  });
});

describe('u-conversation-list', () => {
  const alone = async (props: Partial<UConversationList>) => {
    const l = Object.assign(document.createElement('u-conversation-list'), props);
    l.style.cssText = 'width:288px;height:300px';
    document.body.append(l);
    await l.updateComplete;
    await new Promise((r) => setTimeout(r, 60));
    return l;
  };

  it('asks for more near the end, once for what it holds', async () => {
    const more = vi.fn();
    const many = Array.from({ length: 60 }, (_, i) => ({ id: String(i), title: `T${i}`, updatedAt: ago(0) }));
    const l = await alone({ items: many, more: true });
    l.addEventListener('conversation-more', more);
    const box = l.shadowRoot!.querySelector('.list')!;
    expect(more).not.toHaveBeenCalled();
    for (let i = 0; i < 3; i++) { box.scrollTop = box.scrollHeight; await new Promise((r) => setTimeout(r, 60)); box.scrollTop -= 10; await new Promise((r) => setTimeout(r, 30)); }
    expect(more).toHaveBeenCalledTimes(1);
  });

  it('searches once the typing rests', async () => {
    const l = await alone({ items: saved, searchable: true });
    const seen: string[] = [];
    l.addEventListener('conversation-search', (e) => seen.push(e.detail.search));
    await userEvent.click(l.shadowRoot!.querySelector('u-input')!);
    await userEvent.keyboard('Bet');
    await expect.poll(() => seen).toEqual(['Bet']);
  });
});
