import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import '../../src/components/blocks/UMarkedBlock.js';
import type { UMarkedBlock } from '../../src/components/blocks/UMarkedBlock.js';
import { registerElementBlock } from '../../src/utilities/ElementRegistry.js';

const LONG = '\n\ntext'.repeat(60);
const before = location.href;
let base: HTMLBaseElement | undefined;
/** What the browser would have done: a click nobody stopped. Stopped here so that the test page stays. */
let left: string[] = [];
const guard = (e: MouseEvent) => {
  const a = e.composedPath().find((n): n is HTMLAnchorElement => n instanceof HTMLAnchorElement);
  if (!e.defaultPrevented) { left.push(a!.href); e.preventDefault(); }
};

beforeEach(() => { left = []; window.addEventListener('click', guard); });
afterEach(() => {
  window.removeEventListener('click', guard);
  base?.remove();
  base = undefined;
  history.replaceState(null, '', before);
  document.body.replaceChildren();
});

async function mount(value: string): Promise<{ el: UMarkedBlock; page: HTMLElement; link: (words: string) => HTMLAnchorElement }> {
  const page = document.createElement('div');
  page.style.cssText = 'height:300px;overflow:auto';
  const el = document.createElement('u-marked-block');
  el.value = value;
  page.append(el);
  document.body.append(page);
  await expect.poll(() => el.shadowRoot!.querySelector('a')).toBeTruthy();
  return { el, page, link: (words) => [...el.shadowRoot!.querySelectorAll('a')].find((a) => a.textContent === words)! };
}
function setBase(href: string) {
  base = document.createElement('base');
  base.href = href;
  document.head.append(base);
}
const atTop = (page: HTMLElement, target: Element) => expect.poll(() => Math.abs(target.getBoundingClientRect().top - page.getBoundingClientRect().top), { timeout: 5000 }).toBeLessThan(3);

it('a link to a heading goes there, though the page has a <base>', async () => {
  setBase('/somewhere/else/');
  const { el, page, link } = await mount(`[a](#다음-주) [b](#%EB%8B%A4%EC%9D%8C-%EC%A3%BC-1) [c](#1-what-we-did)${LONG}\n\n## 1. What we did?${LONG}\n\n## 다음 주${LONG}\n\n## 다음 **주**${LONG}`);
  const [did, first, second] = el.shadowRoot!.querySelectorAll('h2');
  for (const [words, target] of [['a', first], ['b', second], ['c', did]] as const) {
    link(words).click();
    await atTop(page, target);
    expect(el.shadowRoot!.activeElement).toBe(target);
  }
  expect(left).toEqual([]);
  expect(location.href).toBe(before);
});

it('a target inside the shadow root of a block is found by id and by name', async () => {
  customElements.define('test-anchors', class extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' }).innerHTML = '<p id="by-id">1</p><div style="height:500px"></div><a name="by-name">2</a><div style="height:500px"></div>';
    }
  });
  registerElementBlock({ tag: 'test-anchors', properties: {} });
  const { el, page, link } = await mount(`[a](#by-id) [b](#by-name)${LONG}\n\n\`\`\`block-json\n{"tag":"test-anchors","properties":{}}\n\`\`\``);
  const block = () => el.shadowRoot!.querySelector('u-element-block')?.shadowRoot?.querySelector('test-anchors')?.shadowRoot;
  await expect.poll(block, { timeout: 4000 }).toBeTruthy();
  link('a').click();
  await atTop(page, block()!.querySelector('#by-id')!);
  link('b').click();
  await atTop(page, block()!.querySelector('[name]')!);
  expect(left).toEqual([]);
});

it('a link in a table cell goes to its heading', async () => {
  const { el, page } = await mount(`[x](#end)\n\n| a |\n|---|\n| [in the table](#end) |${LONG}\n\n## End${LONG}`);
  const cell = () => el.shadowRoot!.querySelector('u-table-block')?.shadowRoot?.querySelector('a');
  await expect.poll(cell).toBeTruthy();
  cell()!.click();
  await atTop(page, el.shadowRoot!.querySelector('h2')!);
  expect(left).toEqual([]);
});

it('a link that leads nowhere does not leave the page, and stays a plain fragment when it cannot leave', async () => {
  const { link } = await mount('[gone](#gone)');
  link('gone').click();
  expect(left).toEqual([`${before.split('#')[0]}#gone`]); // an app that routes by the fragment still can
  setBase('/somewhere/else/');
  left = [];
  link('gone').click();
  expect(left).toEqual([]);
});

it('keeps out of a click for a new tab, and of one the app has taken', async () => {
  const { el, page, link } = await mount(`[a](#end)${LONG}\n\n## End${LONG}`);
  for (const key of ['ctrlKey', 'metaKey', 'shiftKey'] as const) link('a').dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, cancelable: true, [key]: true }));
  expect(left.length).toBe(3);
  const taken = vi.fn((e: Event) => e.preventDefault());
  el.addEventListener('link-activate', taken);
  link('a').click();
  expect(taken).toHaveBeenCalledOnce();
  await new Promise((done) => setTimeout(done, 300));
  expect(page.scrollTop).toBe(0);
});
