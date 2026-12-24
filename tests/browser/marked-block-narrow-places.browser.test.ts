import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import '../../src/components/blocks/UMarkedBlock.js';
import type { UMarkedBlock } from '../../src/components/blocks/UMarkedBlock.js';
import type { UTableBlock } from '../../src/components/blocks/UTableBlock.js';
import { setLinkResolver } from '../../src/utilities/linkTargets.js';
import { Locale } from '@iyulab/components/utilities/locale';

/** 앱의 좁은 자리(옆 칸 · 결과 칸)에 놓인 글 — 제목 크기, 표 안 링크 색, 작은 표의 도구 줄, 갈 데 없는 링크. */
async function render(value: string, set: Partial<UMarkedBlock> = {}, style = ''): Promise<UMarkedBlock> {
  const el = document.createElement('u-marked-block');
  Object.assign(el, set, { value });
  el.style.cssText = `font-size: 10px; ${style}`;
  document.body.appendChild(el);
  await new Promise((r) => setTimeout(r, 150));
  await el.updateComplete;
  return el;
}
const tableOf = async (el: UMarkedBlock): Promise<UTableBlock> => {
  const table = el.shadowRoot!.querySelector('u-table-block')!;
  await table.updateComplete;
  return table;
};
const styleOf = (root: ParentNode, selector: string) => getComputedStyle(root.querySelector(selector)!);
const TABLE = '| a | b |\n|---|---|\n| [in](https://example.com/x) | [near](guide.md) |\n| 1 | 2 |';

beforeEach(() => { document.body.innerHTML = ''; Locale.set('en'); });
afterEach(() => { setLinkResolver(undefined); document.documentElement.style.colorScheme = ''; });

describe('제목', () => {
  const HEADS = '# a\n\n## b\n\n### c\n\n#### d\n\n##### e\n\n###### f';

  it('기본 크기와 밑줄은 그대로다', async () => {
    const root = (await render(HEADS)).shadowRoot!;
    expect([1, 2, 3, 4, 5, 6].map((n) => styleOf(root, `h${n}`).fontSize)).toEqual(['20px', '15px', '12.5px', '10px', '8.75px', '8.5px']);
    expect(styleOf(root, 'h1').borderBottomWidth).toBe('1px');
    expect(styleOf(root, 'h2').borderBottomStyle).toBe('solid');
  });

  it('조상에서 준 크기와 밑줄을 따른다', async () => {
    const vars = [1, 2, 3, 4, 5, 6].map((n) => `--marked-block-h${n}-font-size: ${1 + n / 10}em;`).join('');
    const root = (await render(HEADS, {}, `${vars} --marked-block-heading-border: none;`)).shadowRoot!;
    expect([1, 2, 3, 4, 5, 6].map((n) => styleOf(root, `h${n}`).fontSize)).toEqual(['11px', '12px', '13px', '14px', '15px', '16px']);
    expect(styleOf(root, 'h1').borderBottomStyle).toBe('none');
    expect(styleOf(root, 'h2').borderBottomStyle).toBe('none');
  });
});

describe('표 안의 링크 색', () => {
  for (const scheme of ['light', 'dark']) {
    it(`본문 링크와 같다 (${scheme})`, async () => {
      document.documentElement.style.colorScheme = scheme;
      const el = await render(`[out](https://example.com/)\n\n${TABLE}`);
      const inside = styleOf((await tableOf(el)).shadowRoot!, 'td a');
      expect(inside.color).toBe(styleOf(el.shadowRoot!, 'a').color);
      expect(inside.textDecorationLine).toBe('none');
    });
  }

  it('홀로 놓인 표의 링크도 같은 색이다', async () => {
    const el = await render('[out](https://example.com/)');
    const table = document.createElement('u-table-block');
    table.rows = [[{ text: 'x', html: '<a href="https://example.com/">x</a>', align: null }]];
    document.body.appendChild(table);
    await table.updateComplete;
    expect(styleOf(table.shadowRoot!, 'td a').color).toBe(styleOf(el.shadowRoot!, 'a').color);
  });
});

describe('표의 도구 줄', () => {
  const bar = (t: UTableBlock) => t.shadowRoot!.querySelector('.toolbar');

  it('기본은 행이 적어도 선다', async () => {
    expect(bar(await tableOf(await render(TABLE)))).not.toBeNull();
  });

  it('행이 모자라면 없고, 닿으면 선다', async () => {
    expect(bar(await tableOf(await render(TABLE, { tableToolbarMinRows: 3 })))).toBeNull();
    expect(bar(await tableOf(await render(TABLE, { tableToolbarMinRows: 2 })))).not.toBeNull();
  });

  it('속성의 Infinity 는 언제나 끈다', async () => {
    const el = await render(TABLE);
    el.setAttribute('table-toolbar-min-rows', 'Infinity');
    await el.updateComplete;
    expect(bar(await tableOf(el))).toBeNull();
  });

  it('검색이 걸려 있으면 행이 줄어도 남는다', async () => {
    const table = document.createElement('u-table-block');
    const row = (t: string) => [{ text: t, align: null }];
    table.toolbarMinRows = 3;
    table.rows = [row('a'), row('b'), row('c')];
    document.body.appendChild(table);
    await table.updateComplete;
    const input = table.shadowRoot!.querySelector('u-input')!;
    input.value = 'a';
    input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
    await new Promise((r) => setTimeout(r, 300));
    table.rows = [row('a')];
    await table.updateComplete;
    expect(bar(table)).not.toBeNull();
  });
});

describe('setLinkResolver', () => {
  const absoluteOnly = (href: string) => (/^https?:/.test(href) ? href : null);

  it('갈 데 없는 링크는 서식을 지닌 글자가 된다 — 표 안까지', async () => {
    setLinkResolver(absoluteOnly);
    const el = await render(`[**side** file](guide.md) [install](#install) [bad](javascript:alert(1)) [site](https://example.com/)\n\n${TABLE}`);
    const p = el.shadowRoot!.querySelector('p')!;
    expect([...p.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual(['https://example.com/']);
    expect(p.querySelector('strong')?.textContent).toBe('side');
    expect(p.textContent).toContain('side file install bad site');
    const cells = (await tableOf(el)).shadowRoot!.querySelector('tbody')!;
    expect([...cells.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual(['https://example.com/x']);
    expect(cells.textContent).toContain('near');
  });

  it('돌려준 주소로 잇는다', async () => {
    setLinkResolver((href) => new URL(href, 'https://example.com/docs/').href);
    const el = await render('[g](guide.md)');
    const a = el.shadowRoot!.querySelector('a')!;
    expect(a.getAttribute('href')).toBe('https://example.com/docs/guide.md');
    expect(a.target).toBe('_blank');
  });

  it('돌려준 주소도 프로토콜 검사와 속성 이스케이프를 거친다', async () => {
    setLinkResolver((href) => (href === 'a' ? 'javascript:alert(1)' : 'https://example.com/"onclick="x'));
    const links = (await render('[a](a) [b](b)')).shadowRoot!.querySelectorAll('a');
    expect(links[0].getAttribute('href')).toBe('#');
    expect(links[1].hasAttribute('onclick')).toBe(false);
  });

  it('정하지 않으면 쓰인 주소 그대로다', async () => {
    const el = await render('[g](guide.md)');
    expect(el.shadowRoot!.querySelector('a')?.getAttribute('href')).toBe('guide.md');
  });
});
