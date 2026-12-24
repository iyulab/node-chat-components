import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { server, userEvent } from 'vitest/browser';
import '../../src/components/blocks/UToolGroup.js';
import type { UToolGroup } from '../../src/components/blocks/UToolGroup.js';
import type { UToolBlock } from '../../src/components/blocks/UToolBlock.js';
import type { UReasoningBlock } from '../../src/components/blocks/UReasoningBlock.js';
import type { ReasoningPart, ToolPart } from '../../src/types/Turn.js';
import { registerToolBlock, type ToolCall } from '../../src/utilities/ToolRegistry.js';
import { axTree } from './ax.js';

const withoutCdp = server.browser !== 'chromium';
const tool = (id: string, over: Partial<ToolPart> = {}): ToolPart => ({ type: 'tool', id, name: 'read', label: `Read ${id}`, state: 'done', input: { id }, output: 'ok', ...over });
const thought = (id: string, over: Partial<ReasoningPart> = {}): ReasoningPart => ({ type: 'reasoning', id, text: 'Because.', state: 'done', ...over });

const mount = async <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]>) => {
  const el = Object.assign(document.createElement(tag), props);
  document.body.append(el);
  await (el as unknown as UToolGroup).updateComplete;
  return el;
};
const group = (parts: UToolGroup['parts'], open = false) => mount('u-tool-group', { parts, open });
const header = (el: Element) => el.shadowRoot!.querySelector<HTMLElement>('.header')!;
const words = (el: Element) => header(el).textContent!.replace(/\s+/g, ' ').trim();
const rows = (el: UToolGroup) => [...el.shadowRoot!.querySelectorAll<UToolBlock | UReasoningBlock>('u-tool-block, u-reasoning-block')];
const status = (el: UToolGroup) => el.shadowRoot!.querySelector('[role=status]')!.textContent;

beforeEach(() => { document.body.innerHTML = ''; });
afterEach(() => { vi.useRealTimers(); document.body.innerHTML = ''; });

describe('u-tool-group', () => {
  it('many calls are one line, and open one by one', async () => {
    const el = await group([tool('1'), thought('r'), tool('2'), tool('3')]);
    expect(words(el)).toBe('Used tools 3 times');
    expect(rows(el)).toHaveLength(0);
    await userEvent.click(header(el));
    expect(rows(el).map((r) => r.localName)).toEqual(['u-tool-block', 'u-reasoning-block', 'u-tool-block', 'u-tool-block']);
    expect(header(el).getAttribute('aria-expanded')).toBe('true');
  });

  it('a failure and its reason stay on screen while the group is closed — at most the last three', async () => {
    const el = await group([1, 2, 3, 4, 5].map((n) => tool(String(n), n < 5 ? { state: 'failed', error: `No. ${n}` } : {})));
    expect(words(el)).toContain('4 failed');
    await Promise.all(rows(el).map((r) => r.updateComplete));
    expect(rows(el).map((r) => r.shadowRoot!.querySelector('.error')!.textContent)).toEqual(['No. 2', 'No. 3', 'No. 4']);
    expect(rows(el)[0].getBoundingClientRect().height).toBeGreaterThan(40);
  });

  it('while running the line is what is being done now', async () => {
    const el = await group([tool('1'), tool('2', { state: 'running', output: undefined })]);
    expect(words(el)).toBe('Read 2 call 2');
  });

  it('a call that was not allowed is not counted as used', async () => {
    expect(words(await group([tool('1'), tool('2', { state: 'denied' })]))).toBe('Used a tool once 1 not allowed');
    expect(words(await group([tool('1', { state: 'denied' }), tool('2', { state: 'denied' })]))).toBe('2 not allowed');
  });

  it('one part is its own line; an empty thought is no line', async () => {
    const el = await group([tool('1'), thought('r', { text: ' ' })]);
    expect(el.shadowRoot!.querySelector('.header')).toBeNull();
    expect(rows(el)).toHaveLength(1);
    expect((await group([thought('r', { text: '' })])).getBoundingClientRect().height).toBe(0);
  });

  it('time is from the first start to the last end, and is left out when one is not known', async () => {
    const both = [tool('1', { startedAt: 0, endedAt: 5000 }), tool('2', { startedAt: 1000, endedAt: 65_000 })];
    expect(words(await group(both))).toBe('Used tools 2 times 1 min 05 s');
    expect(words(await group([both[0], tool('2')]))).toBe('Used tools 2 times');
  });

  it('an opened row stays open while calls are added', async () => {
    const el = await group([tool('1'), tool('2', { state: 'running' })], true);
    const first = rows(el)[0];
    first.open = true;
    el.parts = [tool('1'), tool('2'), tool('3', { state: 'running' })];
    await el.updateComplete;
    expect(rows(el)[0]).toBe(first);
    expect(first.open).toBe(true);
  });

  it('announces the start once and the end once, not every call', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] });
    const el = await group([tool('1', { state: 'running' })]);
    const heard = new Set<string>();
    const hear = async () => { await el.updateComplete; heard.add(status(el)!); };
    const show = async (parts: ToolPart[], wait: number) => { el.parts = parts; await hear(); vi.advanceTimersByTime(wait); await hear(); };
    await hear();
    for (let n = 1; n < 6; n++) {
      await show(Array.from({ length: n }, (_, i) => tool(String(i + 1))), 300);
      await show(Array.from({ length: n + 1 }, (_, i) => tool(String(i + 1), i === n ? { state: 'running' } : {})), 300);
    }
    await show(Array.from({ length: 6 }, (_, i) => tool(String(i + 1), i === 2 ? { state: 'failed' } : {})), 1500);
    expect([...heard]).toEqual(['Using tools', 'Used tools 6 times, 1 failed']);
  });

  it('a finished group opened from the past says nothing', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const el = await group([tool('1'), tool('2')]);
    vi.advanceTimersByTime(3000);
    await el.updateComplete;
    expect(status(el)).toBe('');
  });

  it.skipIf(withoutCdp)('the state is in the name assistive technology reads; the ticking time is not', async () => {
    await group([tool('1', { state: 'failed', error: 'Too slow' }), tool('2', { state: 'running', startedAt: Date.now() - 75_000 })], true);
    await new Promise((r) => setTimeout(r, 50));
    const names = (await axTree()).filter((n) => !n.ignored && n.role?.value === 'button').map((n) => n.name!.value.replace(/\s+/g, ' ').trim());
    expect(names).toEqual(['Read 2 call 2 1 failed', 'Read 1 Failed', 'Read 2 Running']);
  });
});

describe('u-tool-block', () => {
  const body = (el: UToolBlock) => [...el.shadowRoot!.querySelectorAll('pre')].map((p) => p.textContent);

  it('opens from the keyboard and shows input and output as text', async () => {
    const el = await mount('u-tool-block', { label: 'Find', state: 'done', input: { q: 'a' }, output: '<img src=x onerror=alert(1)>' });
    header(el).focus();
    await userEvent.keyboard('{Enter}');
    await el.updateComplete;
    expect(body(el)).toEqual(['{\n  "q": "a"\n}', '<img src=x onerror=alert(1)>']);
    expect(el.shadowRoot!.querySelector('img')).toBeNull();
  });

  it('has nothing to press when there is nothing to open', async () => {
    const el = await mount('u-tool-block', { name: 'refresh', state: 'done' });
    expect(header(el).localName).toBe('div');
    expect(words(el)).toBe('refresh Done');
  });

  it('a long output shows its beginning, then all of it', async () => {
    const el = await mount('u-tool-block', { name: 'x', state: 'done', output: 'a'.repeat(9000), open: true });
    expect(body(el)[0]).toHaveLength(4000);
    const rest = el.shadowRoot!.querySelector<HTMLElement>('.rest')!;
    expect(rest.textContent!.trim()).toBe('Show 5,000 more characters');
    await userEvent.click(rest);
    expect(body(el)[0]).toHaveLength(9000);
    expect(el.shadowRoot!.querySelector('.rest')).toBeNull();
  });

  it('counts after ten seconds and says it is still working after a minute; stops when done', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    const el = await mount('u-tool-block', { label: 'Sum' });
    const after = async (seconds: number) => { vi.advanceTimersByTime(seconds * 1000); await el.updateComplete; return words(el); };
    expect(await after(9)).toBe('Sum Running');
    expect(await after(3)).toBe('Sum Running 12 s');
    expect(await after(63)).toBe('Sum Running Still working · 1 min 15 s');
    el.state = 'done';
    await el.updateComplete;
    expect(vi.getTimerCount()).toBe(0);
    expect(words(el)).toBe('Sum Done');
  });

  it('stops counting when it leaves the page and goes on when it is back', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    const el = await mount('u-tool-block', { label: 'Sum' });
    el.remove();
    expect(vi.getTimerCount()).toBe(0);
    document.body.append(el);
    expect(vi.getTimerCount()).toBe(1);
  });

  describe('registerToolBlock', () => {
    beforeAll(() => {
      customElements.define('x-hits', class extends HTMLElement {
        set call(call: ToolCall) { this.textContent = `${(call.output as string[]).length} of ${call.name}`; }
      });
    });

    it('draws the output with the registered element, and as text when the tag is not defined', async () => {
      registerToolBlock({ name: 'search', tag: 'x-hits' });
      registerToolBlock({ name: 'other', tag: 'x-not-defined' });
      const el = await mount('u-tool-block', { name: 'search', state: 'done', output: ['a', 'b'], open: true });
      const drawn = el.shadowRoot!.querySelector('x-hits')!;
      expect(drawn.textContent).toBe('2 of search');
      el.output = ['a', 'b', 'c'];
      await el.updateComplete;
      expect(el.shadowRoot!.querySelector('x-hits')).toBe(drawn);
      expect(drawn.textContent).toBe('3 of search');
      const other = await mount('u-tool-block', { name: 'other', state: 'done', output: 'text', open: true });
      expect(body(other)).toEqual(['text']);
    });
  });
});

describe('u-reasoning-block', () => {
  it('follows the end while it is written, unless the reader has scrolled up', async () => {
    const line = 'A thought that takes a line.\n';
    const el = await mount('u-reasoning-block', { value: line.repeat(40), open: true });
    const body = el.shadowRoot!.querySelector<HTMLElement>('.body')!;
    const left = () => body.scrollHeight - body.clientHeight - body.scrollTop;
    expect(body.scrollHeight).toBeGreaterThan(body.clientHeight + 100);
    expect(left()).toBeLessThan(2);
    el.value += line.repeat(5);
    await el.updateComplete;
    expect(left()).toBeLessThan(2);
    body.scrollTop = 20;
    el.value += line.repeat(5);
    await el.updateComplete;
    expect(body.scrollTop).toBe(20);
  });

  it('text is drawn as it came, not as markup', async () => {
    const el = await mount('u-reasoning-block', { value: '**a** <b>c</b>', state: 'done', open: true });
    expect(el.shadowRoot!.querySelector('.body')!.textContent).toBe('**a** <b>c</b>');
  });
});
