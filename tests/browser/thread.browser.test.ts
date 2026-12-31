import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { html } from 'lit';
import { server, userEvent } from 'vitest/browser';
import '../../src/components/thread/UThread.js';
import type { UThread } from '../../src/components/thread/UThread.js';
import { ConversationController } from '../../src/utilities/ConversationController.js';
import type { Turn, TurnEvent } from '../../src/types/Turn.js';
import { axTree } from './ax.js';

const withoutCdp = server.browser !== 'chromium';
const paragraph = 'A sentence that takes some room on the line. '.repeat(12);
const turn = (id: string, over: Partial<Turn> = {}): Turn => ({
  id, question: `Question ${id}`, state: 'completed', stages: [], parts: [{ type: 'text', text: paragraph }], ...over,
});
const many = (n: number) => Array.from({ length: n }, (_, i) => turn(String(i + 1)));

let el: UThread;
const settle = async (ms = 200) => { await el.updateComplete; await new Promise((r) => setTimeout(r, ms)); await el.updateComplete; };
const mount = async (props: Partial<UThread>) => {
  el = Object.assign(document.createElement('u-thread'), props);
  document.body.append(el);
  await settle();
};
const $ = <T extends Element = HTMLElement>(selector: string) => el.shadowRoot!.querySelector<T>(selector)!;
const $$ = (selector: string) => [...el.shadowRoot!.querySelectorAll<HTMLElement>(selector)];
const box = () => $('.scroller');
const left = () => box().scrollHeight - box().clientHeight - box().scrollTop;
/** 따라가기는 다음 화면에서 일어난다 — 시간을 정해 두지 않고 닿을 때까지 기다린다. */
const atEnd = () => expect.poll(left).toBeLessThan(2);
const status = () => $('[role=status]').textContent;
const button = (words: string) => $$('u-button, u-icon-button, button').find((b) => b.textContent!.includes(words))!;

beforeEach(() => { document.body.innerHTML = ''; document.body.style.cssText = 'margin:0;height:500px'; });
afterEach(() => { document.body.innerHTML = ''; document.body.style.cssText = ''; });

describe('u-thread', () => {
  it('opens at the latest answer', async () => {
    await mount({ turns: many(8) });
    expect(box().scrollHeight).toBeGreaterThan(box().clientHeight * 2);
    await atEnd();
  });

  it('follows a growing answer; a reader who went up is left alone and can come back', async () => {
    const turns = many(6);
    const grow = async (n: number) => { el.turns = [...turns, turn('x', { state: 'running', parts: [{ type: 'text', text: paragraph.repeat(n) }] })]; await settle(); };
    await mount({ turns });
    await grow(1);
    await grow(4);
    await atEnd();
    expect($('.latest')).toBeNull();
    box().scrollTop -= 300;
    await expect.poll(() => $('.latest')).not.toBeNull();
    // 글 위에 뜬다 — 바탕이 비치면 뒤의 글과 겹쳐 읽힌다.
    expect(getComputedStyle($('.latest')).backgroundColor).toMatch(/^rgb\(/);
    const top = box().scrollTop;
    await grow(8);
    expect(box().scrollTop).toBe(top);
    await userEvent.click($('.latest'));
    await settle(50);
    await atEnd();
    await expect.poll(() => $('.latest')).toBeNull();
    await grow(10);
    await atEnd();
  });

  it('goes on following when what is drawn is shorter for a moment', async () => {
    await mount({ turns: many(6) });
    await atEnd();
    // A running answer that becomes a finished one is built again: short, measured, whole again — all before the next frame.
    const squeeze = async () => {
      el.turns = [...many(5), turn('6', { rating: { value: 'good' } })];
      await el.updateComplete;
      const turns = $('.turns');
      turns.style.cssText = 'height:10px;overflow:hidden';
      void box().scrollHeight;
      turns.style.cssText = '';
      void box().scrollHeight;
    };
    await squeeze();
    expect(box().scrollTop, 'the browser moved it').toBe(0);
    await settle();
    await atEnd();
    expect($('.latest')).toBeNull();
  });

  it('a reader who goes up with the wheel or the keys while the answer grows is left alone', async () => {
    const grown = (n: number) => [...many(6), turn('x', { state: 'running', parts: [{ type: 'text', text: paragraph.repeat(n) }] })];
    for (const go of [() => userEvent.wheel(box(), { delta: { y: -300 } }), async () => { el.focus(); await userEvent.keyboard('{PageUp}'); }]) {
      await mount({ turns: grown(2) });
      await atEnd();
      let n = 2;
      const growing = setInterval(() => { el.turns = grown(++n); }, 30);
      try {
        await go();
        await expect.poll(() => $('.latest')).not.toBeNull();
      } finally { clearInterval(growing); }
      await settle();
      expect(left()).toBeGreaterThan(200);
      el.remove();
    }
  });

  it('a scroll event of its own that comes after the wheel does not catch the reader again', async () => {
    const grown = (n: number) => [...many(6), turn('x', { state: 'running', parts: [{ type: 'text', text: paragraph.repeat(n) }] })];
    await mount({ turns: grown(2) });
    await atEnd();
    await settle(300);
    box().dispatchEvent(new WheelEvent('wheel', { deltaY: -300, bubbles: true }));
    box().dispatchEvent(new Event('scroll')); // nothing moved yet
    const top = box().scrollTop;
    el.turns = grown(6);
    await settle();
    expect(box().scrollTop).toBe(top);
    expect($('.latest')).not.toBeNull();
  });

  it('a new question is shown even to a reader who went up', async () => {
    const turns = many(6);
    await mount({ turns });
    box().scrollTop = 0;
    await expect.poll(() => $('.latest')).not.toBeNull();
    el.turns = [...turns, turn('new', { state: 'running', parts: [] })];
    await settle();
    await atEnd();
  });

  it('draws again only the turn that changed', async () => {
    const drawn: string[] = [];
    const renderPart = (_: unknown, t: Turn) => { drawn.push(t.id); return html`<i>${t.id}</i>`; };
    const data = (id: string) => turn(id, { parts: [{ type: 'data', kind: 'table', data: 1 }] });
    const [a, b] = [data('a'), data('b')];
    await mount({ turns: [a, b], renderPart });
    drawn.length = 0;
    el.turns = [a, { ...b, rating: { value: 'good' } }];
    await settle(0);
    expect(drawn).toEqual(['b']);
  });

  it('text, tools and structured parts stand in their order; a part nobody draws is left out', async () => {
    const parts: Turn['parts'] = [
      { type: 'text', text: 'First.' }, { type: 'tool', id: '1', name: 'find', state: 'done' }, { type: 'tool', id: '2', name: 'find', state: 'done' },
      { type: 'data', kind: 'known', data: 1 }, { type: 'data', kind: 'unknown', data: 1 }, { type: 'text', text: 'Last.' },
    ];
    await mount({ turns: [turn('a', { parts })], renderPart: (p) => (p.type === 'data' && p.kind === 'known' ? html`<table></table>` : undefined) });
    expect([...$('.answer').children].map((c) => c.localName)).toEqual(['u-marked-block', 'u-tool-group', 'table', 'u-marked-block', 'div']);
  });

  it('the question is text, not markup', async () => {
    await mount({ turns: [turn('a', { question: '<b>x</b>\n**y**' })] });
    expect($('.question').textContent).toBe('<b>x</b>\n**y**');
  });

  it('asks again and stops through events that say which turn', async () => {
    await mount({ turns: [turn('a', { state: 'interrupted', error: { message: 'timeout' } }), turn('b', { state: 'running', stages: [{ name: 'run' }], parts: [] })] });
    const retry = vi.fn(); const stop = vi.fn();
    el.addEventListener('retry', (e) => retry(e.detail)); el.addEventListener('stop', stop);
    expect($('.notice').textContent).toContain('timeout');
    await userEvent.click(button('Ask again'));
    await userEvent.click(button('Stop'));
    expect(retry).toHaveBeenCalledWith({ turnId: 'a' });
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it('asks again only where the app lets it', async () => {
    const turns = [turn('1'), turn('2', { state: 'failed', error: { message: 'No room' } }), turn('3', { state: 'interrupted' })];
    const offers = () => $$('u-button, u-icon-button').filter((b) => b.textContent!.includes('Ask again')).length;
    await mount({ turns });
    expect(offers()).toBe(3);
    el.retryable = (t) => t.state === 'failed';
    await settle();
    expect(offers()).toBe(1);
    expect($('.notice').textContent).toContain('No room');
    el.retryable = false;
    await settle();
    expect(offers()).toBe(0);
    expect($$('.notice')).toHaveLength(2);
  });

  it('says why it is quiet while an answer is made, and shows a task in the words of the app', async () => {
    const quiet = turn('1', { state: 'running', parts: [], question: 'You are a careful reader. Summarize the file at …' });
    await mount({
      turns: [quiet],
      renderRunning: (t) => html`<p class="why">Waiting for ${t.id}</p>`,
      renderQuestion: (t) => (t.id === '1' ? html`<b>Summary · report.pdf</b>` : undefined),
    });
    expect($('.why').textContent).toBe('Waiting for 1');
    expect($('.waiting')).not.toBeNull();
    expect($('.question').textContent!.trim()).toBe('Summary · report.pdf');
    el.turns = [turn('1'), turn('2')];
    await settle();
    expect($('.why')).toBeNull();
    expect($$('.question').map((q) => q.textContent!.trim())).toEqual(['Summary · report.pdf', 'Question 2']);
  });

  it('stages: named by the app, unknown names as they are, folded to one line afterwards', async () => {
    const stages = [{ name: 'sql' }, { name: 'constructor', detail: '48 rows' }];
    await mount({ turns: [turn('a', { state: 'running', stages, parts: [] })], stageLabels: { sql: 'Writing the query' } });
    const words = () => $$('.stages li').map((li) => li.textContent!.replace(/\s+/g, ' ').trim());
    expect(words()).toEqual(['Writing the query', 'constructor 48 rows']);
    expect(status()).toBe('constructor, 48 rows');
    el.turns = [turn('a', { stages })];
    await settle(0);
    expect($('.folded').textContent!.replace(/\s+/g, ' ').trim()).toBe('2 steps · 48 rows Show the steps');
    await userEvent.click(button('Show the steps'));
    expect(words()).toHaveLength(2);
    expect($('[aria-expanded]').getAttribute('aria-expanded')).toBe('true');
  });

  it('a label that is a function writes the whole words of its stage, detail included', async () => {
    const stages = [{ name: 'run', detail: '1' }, { name: 'write' }];
    const stageLabels = { run: (n?: string) => (n ? `Found ${n} row` : 'Looking'), write: () => 'Writing' };
    await mount({ turns: [turn('a', { state: 'running', stages: [stages[0]], parts: [] })], stageLabels });
    const words = () => $$('.stages li').map((li) => li.textContent!.replace(/\s+/g, ' ').trim());
    expect(words()).toEqual(['Found 1 row']);
    expect(status()).toBe('Found 1 row');
    el.turns = [turn('a', { stages })];
    await settle(0);
    expect($('.folded').textContent!.replace(/\s+/g, ' ').trim()).toBe('2 steps · Found 1 row Show the steps');
  });

  it('says an answer is ready once, and nothing about one that was already there', async () => {
    await mount({ turns: [turn('a')] });
    expect(status()).toBe('');
    el.turns = [turn('a'), turn('b', { state: 'running', parts: [] })];
    await settle(0);
    expect(status()).toBe('Generating a response');
    el.turns = [turn('a'), turn('b')];
    await settle(0);
    expect(status()).toBe('The answer is ready');
    el.turns = many(3);
    await settle(0);
    expect(status()).toBe('');
  });

  it('empty, opening and not opened', async () => {
    await mount({ turns: [] });
    const hello = Object.assign(document.createElement('p'), { slot: 'empty', textContent: 'Hello' });
    el.append(hello);
    expect(hello.getBoundingClientRect().height).toBeGreaterThan(0);
    el.loading = true;
    await settle(0);
    expect($$('u-skeleton')).toHaveLength(3);
    expect(hello.getBoundingClientRect().height).toBe(0);
    Object.assign(el, { loading: false, error: '' });
    await settle(0);
    const reopen = vi.fn();
    el.addEventListener('reopen', reopen);
    await userEvent.click(button('Open again'));
    expect(reopen).toHaveBeenCalledTimes(1);
  });

  it('keeps following after it was moved in the page', async () => {
    await mount({ turns: many(6) });
    el.remove();
    document.body.append(el);
    el.turns = [...many(6), turn('x', { parts: [{ type: 'text', text: paragraph.repeat(4) }] })];
    await settle(400);
    await atEnd();
  });

  it('a narrow place does not scroll sideways', async () => {
    document.body.style.width = '320px';
    await mount({ turns: [turn('a', { question: 'x'.repeat(200), state: 'failed', stages: [{ name: 'a', detail: 'long '.repeat(20) }], error: { message: 'y'.repeat(120) } })] });
    expect(box().scrollWidth).toBe(box().clientWidth);
    document.body.style.width = '';
  });

  it('with the controller: ask, follow the stream, done', async () => {
    async function* answer(): AsyncGenerator<TurnEvent> {
      yield { type: 'tool', id: 't', name: 'find', label: 'Find the records' };
      await new Promise((r) => setTimeout(r, 30));
      yield { type: 'tool', id: 't', state: 'done', output: 3 };
      for (const word of paragraph.repeat(10).split(/(?<= )/)) yield { type: 'text', delta: word };
      yield { type: 'end', state: 'completed' };
    }
    await mount({ turns: [] });
    const chat = new ConversationController({ open: async () => ({ turns: [] }), ask: answer }, (s) => { el.turns = s.turns; });
    chat.ask('How many?');
    await expect.poll(() => chat.state.answering).toBe(false);
    await settle(400);
    expect($$('.answer > *').map((c) => c.localName)).toEqual(['u-tool-group', 'u-marked-block', 'div']);
    await atEnd();
  });

  it.skipIf(withoutCdp)('assistive technology gets a named region of named articles and named buttons', async () => {
    await mount({ turns: [turn('a')] });
    const tree = (await axTree()).filter((n) => !n.ignored);
    const named = (role: string) => tree.filter((n) => n.role?.value === role).map((n) => n.name?.value);
    expect(named('region')).toContain('Conversation');
    expect(named('article')).toEqual(['Question and answer']);
    expect(named('button')).toEqual(expect.arrayContaining(['Copy', 'Ask again']));
  });
});
