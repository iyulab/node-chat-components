import { describe, it, expect, afterEach } from 'vitest';
import { page } from 'vitest/browser';
import '../../src/components/blocks/UMarkedBlock.js';
import type { UMarkedBlock } from '../../src/components/blocks/UMarkedBlock.js';
import type { UTableBlock } from '../../src/components/blocks/UTableBlock.js';

/** The marks are ranges in one document-wide highlight; the rendered text itself is not changed. */
const NAME = 'u-chat-highlight';
const marks = () => [...(CSS.highlights.get(NAME) ?? [])].map((r) => r.toString());
const settle = () => new Promise((r) => setTimeout(r, 160));

async function mount(value: string, highlights?: string[]) {
  const el = document.createElement('u-marked-block') as UMarkedBlock;
  el.value = value;
  el.highlights = highlights;
  document.body.appendChild(el);
  await settle();
  return el;
}

describe('u-marked-block highlights', () => {
  afterEach(() => document.body.replaceChildren());

  it('🔴marks the words in text, across bold, and leaves the DOM alone', async () => {
    const el = await mount('Sales were **1,350**,000 won, then **1,350,000**원.', ['1350000']);
    expect(marks()).toEqual(['1,350,000', '1,350,000']);
    expect(el.shadowRoot!.querySelector('mark')).toBeNull();
  });

  it('🔴leaves code, math, citations and bare addresses out, and keeps link text', async () => {
    await mount('`42` and https://example.com/?id=42 and $42$ and [answer 42](https://example.com/7)\n\n```\n42\n```', ['42', '7']);
    expect(marks()).toEqual(['42']);
  });

  it('does not join words of different blocks', async () => {
    await mount('- 1\n- 350\n\nA 12\n\n34', ['1350', '1234']);
    expect(marks()).toEqual([]);
  });

  it('🔴follows the words and the text as they change, and goes away with the element', async () => {
    const el = await mount('a 10 b 20', ['10']);
    expect(marks()).toEqual(['10']);
    el.highlights = ['10', '20'];
    await settle();
    expect(marks()).toEqual(['10', '20']);
    el.value = 'a 10 b 20 c 10';
    await settle();
    expect(marks()).toEqual(['10', '20', '10']);
    el.remove();
    expect(marks()).toEqual([]);
    document.body.appendChild(el);
    await settle();
    expect(marks()).toEqual(['10', '20', '10']);
    el.highlights = undefined;
    await settle();
    expect(marks()).toEqual([]);
  });

  it('🔴marks the cells of a table it renders, without rebuilding the table when the words change', async () => {
    const el = await mount('| A | N |\n|---|---|\n| x | **1,200** |\n| y | 7 |', ['1200']);
    expect(marks()).toEqual(['1,200']);
    const table = el.shadowRoot!.querySelector<UTableBlock>('u-table-block')!;
    el.highlights = ['7'];
    await settle();
    expect(marks()).toEqual(['7']);
    expect(el.shadowRoot!.querySelector('u-table-block')).toBe(table);
  });

  it('🔴paints the colour the page sets', async () => {
    const el = await mount('1200', ['1200']);
    el.style.cssText = '--chat-highlight-background: rgb(255, 0, 0); font-size: 40px;';
    await settle();
    const count = async () => {
      const shot = await page.screenshot({ element: el, base64: true, save: false } as never) as unknown as string | { base64: string };
      const img = new Image();
      img.src = `data:image/png;base64,${typeof shot === 'string' ? shot : shot.base64}`;
      await img.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const { data } = ctx.getImageData(0, 0, img.width, img.height);
      let red = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i] > 240 && data[i + 1] < 20 && data[i + 2] < 20) red++;
      return red;
    };
    expect(await count()).toBeGreaterThan(500);
    el.highlights = [];
    await settle();
    expect(await count()).toBe(0);
  });
});
