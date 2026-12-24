import { describe, it, expect, afterEach, vi } from 'vitest';
import dart from 'highlight.js/lib/languages/dart';
import '../../src/index.js';
import { registerCodeLanguage } from '../../src/index.js';
import { LazyModule } from '../../src/utilities/LazyModule.js';
import type { UMarkedBlock } from '../../src/components/blocks/UMarkedBlock.js';
import type { UCodeBlock } from '../../src/components/blocks/UCodeBlock.js';

/**
 * The code highlighter and the math renderer are heavy, so they load when the first code or formula is drawn — not with the
 * elements. Until then (and if they never arrive) the same text is on screen. The tests run in order: each library can load
 * only once per page.
 */
// 기록은 처음 250개에서 멈춘다 — 소스 모듈을 하나씩 받는 시험 페이지는 그만큼을 이미 쓴다.
performance.setResourceTimingBufferSize(5000);
const requested = (name: string) =>
  performance.getEntriesByType('resource').filter((r) => new RegExp(`/(?:deps|katex|highlight\\.js)/.*${name}`).test(r.name) && !/languages_dart|dart/.test(r.name)).length > 0;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
afterEach(() => document.body.replaceChildren());

async function markdown(value: string): Promise<UMarkedBlock> {
  const el = document.createElement('u-marked-block') as UMarkedBlock;
  el.value = value;
  document.body.append(el);
  await wait(150);
  return el;
}
async function code(lang: string, value: string): Promise<UCodeBlock> {
  const el = document.createElement('u-code-block') as UCodeBlock;
  Object.assign(el, { lang, value });
  document.body.append(el);
  await el.updateComplete;
  return el;
}
const pre = (el: UCodeBlock) => el.shadowRoot!.querySelector('pre')!;

describe('heavy libraries load with the first code or formula', () => {
  it('🔴text, a table, a price and plain-text code load neither', async () => {
    await markdown('From $5 today. **Bold**\n\n| A |\n|---|\n| 1 |\n\n```text\nplain\n```\n\n```\nno language\n```');
    document.body.append(document.createElement('u-prompt'));
    await wait(400);
    expect(requested('common')).toBe(false);
    expect(requested('katex')).toBe(false);
  });

  it('🔴code is readable at once and gets its colours when the highlighter arrives, on the same lines', async () => {
    const el = await code('js', 'const a = 1;\nconst b = "<b>";');
    expect(pre(el).textContent).toBe('const a = 1;\nconst b = "<b>";');
    expect(pre(el).querySelector('.hljs-keyword')).toBeNull();
    const before = pre(el).getBoundingClientRect().height;
    await vi.waitFor(() => expect(pre(el).querySelector('.hljs-keyword')).not.toBeNull(), 5000);
    expect(pre(el).textContent).toBe('const a = 1;\nconst b = "<b>";');
    expect(pre(el).getBoundingClientRect().height).toBe(before);
    expect(requested('common')).toBe(true);
    expect(requested('katex')).toBe(false);
  });

  it('a language it does not know keeps its name and shows as plain text; registering it adds the colours', async () => {
    const source = 'final int a = 1;';
    const before = await code('dart', source);
    await wait(100);
    expect(before.shadowRoot!.querySelector('.lang')!.textContent!.trim()).toBe('dart');
    expect(pre(before).querySelector('span')).toBeNull();
    registerCodeLanguage('dart', dart);
    const after = await code('dart', source);
    expect(pre(after).querySelector('.hljs-keyword')!.textContent).toBe('final');
  });

  it('PowerShell and Dockerfile are among the known ones', async () => {
    expect(pre(await code('powershell', 'Get-Item $a')).querySelector('span')).not.toBeNull();
    expect(pre(await code('dockerfile', 'FROM node:22')).querySelector('span')).not.toBeNull();
  });

  it('🔴a formula shows its source, then is set as math without a new value', async () => {
    const el = document.createElement('u-marked-block') as UMarkedBlock;
    el.value = 'The area is $x^2$.';
    document.body.append(el);
    await vi.waitFor(() => expect(el.shadowRoot!.querySelector('p')).not.toBeNull(), { timeout: 2000, interval: 5 });
    await vi.waitFor(() => expect(el.shadowRoot!.querySelector('math')).not.toBeNull(), 5000);
    expect(requested('katex')).toBe(true);
  });
});

describe('LazyModule', () => {
  it('asks every waiting place to draw again once, and none when the library did not load', async () => {
    const ok = new LazyModule('x', async () => 'lib');
    const draw = vi.fn();
    expect(ok.use(draw)).toBeUndefined();
    expect(ok.use(draw)).toBeUndefined();
    await ok.load();
    await wait(0);
    expect(draw).toHaveBeenCalledTimes(1);
    expect(ok.use(draw)).toBe('lib');

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const importer = vi.fn(() => Promise.reject(new Error('offline')));
    const bad = new LazyModule<string>('It did not load.', importer);
    const never = vi.fn();
    bad.use(never);
    await bad.load();
    await wait(0);
    expect(bad.use(never)).toBeUndefined();
    expect(never).not.toHaveBeenCalled();
    expect(importer).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
  it('without an importer it gives nothing and keeps nobody waiting; one provided later loads once', async () => {
    const lib = new LazyModule<string>('x');
    const draw = vi.fn();
    expect(lib.use(draw)).toBeUndefined();
    expect(await lib.load()).toBeUndefined();
    const importer = vi.fn(async () => 'lib');
    lib.provide(importer);
    lib.provide(async () => 'other');
    expect(lib.use(draw)).toBeUndefined();
    await lib.load();
    await wait(0);
    expect(draw).toHaveBeenCalledTimes(1);
    expect(lib.use(draw)).toBe('lib');
    expect(importer).toHaveBeenCalledTimes(1);
  });
});
