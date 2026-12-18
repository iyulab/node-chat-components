import { describe, it, expect, afterEach, vi } from 'vitest';
import '../../src/components/blocks/UCodeBlock.js';
import type { UCodeBlock } from '../../src/components/blocks/UCodeBlock.js';

/**
 * Imported on its own (not through the package root), a code block draws its code without colours and asks for no
 * highlighter. Importing the `code-highlighting` entry turns colours on. This file must not import the package root.
 */
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const requested = () => performance.getEntriesByType('resource').some((r) => /highlight\.js/.test(r.name));
afterEach(() => document.body.replaceChildren());

async function code(value: string): Promise<UCodeBlock> {
  const el = document.createElement('u-code-block') as UCodeBlock;
  Object.assign(el, { lang: 'js', value });
  document.body.append(el);
  await el.updateComplete;
  return el;
}
const pre = (el: UCodeBlock) => el.shadowRoot!.querySelector('pre')!;

describe('code colours are opt-in for an element imported on its own', () => {
  it('🔴without the entry the code is plain text and no highlighter is requested', async () => {
    const el = await code('const a = 1;');
    await wait(400);
    expect(pre(el).textContent).toBe('const a = 1;');
    expect(pre(el).querySelector('span')).toBeNull();
    expect(requested()).toBe(false);
  });

  it('importing the entry colours the code', async () => {
    await import('../../src/code-highlighting.js');
    const el = await code('const a = 1;');
    await vi.waitFor(() => expect(pre(el).querySelector('.hljs-keyword')).not.toBeNull(), 5000);
    expect(pre(el).textContent).toBe('const a = 1;');
  });
});
