import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@iyulab/components/styles/tokens.css';
import { Locale } from '@iyulab/components/utilities/locale';
import { createMermaid } from 'mermaid';
import '../../src/components/blocks/UMarkedBlock.js';
import { UMermaidBlock } from '../../src/components/blocks/UMermaidBlock.js';
import { MERMAID } from '../block-samples.js';

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('theme');
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => { vi.restoreAllMocks(); Locale.set('en'); });

async function mount(value: string, width = 700): Promise<UMermaidBlock> {
  const place = document.createElement('div');
  place.style.width = `${width}px`;
  const el = new UMermaidBlock();
  el.value = value;
  place.append(el);
  document.body.append(place);
  await expect.poll(() => el.shadowRoot?.querySelector('svg, u-code-block'), { timeout: 15000 }).toBeTruthy();
  return el;
}
const svgOf = (el: UMermaidBlock) => el.shadowRoot!.querySelector('svg')!;
const words = (svg: Element) => [...svg.querySelectorAll('text')].map((t) => t.textContent);

describe('u-mermaid-block', () => {
  it('needs nothing turned on: a mermaid fence in the text is a diagram', async () => {
    const text = document.createElement('u-marked-block');
    text.value = '앞\n\n```mermaid\n' + MERMAID.flowchart + '\n```\n\n뒤';
    document.body.append(text);
    await expect.poll(() => text.shadowRoot?.querySelector('u-element-block')?.shadowRoot?.querySelector('u-mermaid-block')?.shadowRoot?.querySelector('svg'), { timeout: 15000 }).toBeTruthy();
  });

  it('draws the usual kinds, and cleaning takes no word and no shape out of them', async () => {
    const plain = createMermaid();
    plain.initialize({ securityLevel: 'stricter' });
    for (const [kind, value] of Object.entries(MERMAID)) {
      const el = await mount(value);
      expect(svgOf(el), `${kind}: ${warn.mock.calls.at(-1)?.join(' ') ?? ''}`).toBeTruthy();
      const raw = new DOMParser().parseFromString((await plain.render('raw', value, { availableWidth: 680 })).svg, 'image/svg+xml').documentElement;
      for (const label of [svgOf(el), raw].flatMap((svg) => [...svg.querySelectorAll('.grid .tick text')])) label.remove(); // 날짜 눈금은 솎는다
      expect(words(svgOf(el)), kind).toEqual(words(raw));
      expect(svgOf(el).querySelectorAll('*').length, kind).toBe(raw.querySelectorAll('*').length);
    }
  });

  it('shows the source and says where it is wrong when the syntax is', async () => {
    const el = await mount('flowchart LR\n  A -->');
    expect(svgOf(el)).toBeNull();
    expect(el.shadowRoot!.querySelector('u-code-block')!.getAttribute('lang')).toBe('mermaid');
    expect(warn.mock.calls.flat().join(' ')).toContain('line 2');
    el.value = MERMAID.pie;
    await expect.poll(() => svgOf(el), { timeout: 15000 }).toBeTruthy();
  });

  it('leads nowhere and asks for nothing, whatever the text says', async () => {
    const el = await mount(`%%{init: {"securityLevel": "loose", "themeCSS": "*{background:url(https://example.com/a)}"}}%%
flowchart LR
  A["one <img src=https://example.com/b.png>"] --> B[two]
  C@{ img: "https://example.com/c.png", label: "three" }
  click A "https://example.com/d" _blank
  click B "/e"`);
    expect(svgOf(el)).toBeTruthy();
    expect(svgOf(el).querySelectorAll('a, image, foreignObject, style, script').length).toBe(0);
    for (const e of [svgOf(el), ...svgOf(el).querySelectorAll('*')]) {
      for (const a of e.attributes) if (a.name !== 'xmlns') expect(`${a.name}=${a.value}`).not.toMatch(/url\((?!["']?#)|^(xlink:)?href=(?!#)|^on/);
    }
    expect(words(svgOf(el)).join(' ')).toContain('two');
  });

  it('wears the colours and the type of the page, and follows it into the dark', async () => {
    // 하우스의 글꼴 목록은 길다 — 엔진은 긴 목록을 버리고 제 글꼴로 돌아간다
    const families = getComputedStyle(document.documentElement).getPropertyValue('--u-font-base').trim();
    expect(families.length).toBeGreaterThan(200);
    const el = await mount(MERMAID.flowchart);
    const colour = () => getComputedStyle(svgOf(el).querySelector('.node rect')!).stroke;
    const house = document.createElement('i');
    house.style.color = 'var(--u-primary-color)';
    document.body.append(house);
    expect(colour()).toBe(getComputedStyle(house).color);
    expect(getComputedStyle(svgOf(el).querySelector('text')!).fontFamily).toBe(getComputedStyle(el).fontFamily);
    const light = colour();
    document.documentElement.setAttribute('theme', 'dark');
    await expect.poll(colour).not.toBe(light);
    expect(colour()).toBe(getComputedStyle(house).color);
    expect(warn).not.toHaveBeenCalled();
  });

  it('turns a sideways flow to stand in a narrow place, and back when there is room', async () => {
    const value = 'flowchart LR\n  A[First step] --> B[Second step] --> C[Third step] --> D[Fourth step]';
    const el = await mount(value, 320);
    const box = () => svgOf(el).viewBox.baseVal;
    expect(box().height).toBeGreaterThan(box().width);
    expect(el.shadowRoot!.querySelector('.viewport')!.scrollWidth).toBeLessThanOrEqual(320);
    el.parentElement!.style.width = '900px';
    await expect.poll(() => box().width > box().height).toBe(true);
  });

  it('charts take the width of a narrow place instead of hiding their right side', async () => {
    for (const kind of ['xychart', 'sankey', 'quadrant', 'gantt', 'pie']) {
      const el = await mount(MERMAID[kind], 360);
      expect(svgOf(el), kind).toBeTruthy();
      expect(el.shadowRoot!.querySelector('.viewport')!.scrollWidth, kind).toBeLessThanOrEqual(360);
    }
  });

  it('dates under a gantt do not run into each other, and its lines stay', async () => {
    for (const width of [320, 700]) {
      const svg = svgOf(await mount(MERMAID.gantt, width));
      const labels = [...svg.querySelectorAll('.grid .tick text')].map((t) => t.getBoundingClientRect());
      expect(labels.length).toBeGreaterThan(1);
      labels.slice(1).forEach((box, i) => expect(box.left).toBeGreaterThan(labels[i].right));
      expect(svg.querySelectorAll('.grid .tick line').length).toBeGreaterThan(labels.length);
    }
  });

  it('the bands of a sankey do not sink into a dark ground', async () => {
    const svg = svgOf(await mount(MERMAID.sankey));
    for (const band of svg.querySelectorAll('.link')) expect(getComputedStyle(band).mixBlendMode).toBe('normal');
    expect(svg.querySelectorAll('.link').length).toBe(2);
  });

  it('is one picture with a name: what it is titled, or the words in it', async () => {
    const named = svgOf(await mount('flowchart LR\n  accTitle: 반품\n  accDescr: 접수에서 환불까지\n  A --> B'));
    expect(named.querySelector(`#${named.getAttribute('aria-labelledby')}`)?.textContent).toBe('반품');
    Locale.set('ko');
    const el = await mount(MERMAID.flowchart);
    expect(svgOf(el).getAttribute('role')).toBe('img');
    expect(svgOf(el).getAttribute('aria-label')).toMatch(/^도식 .*접수/);
    Locale.set('en');
    await expect.poll(() => svgOf(el).getAttribute('aria-label')).toMatch(/^Diagram /);
  });

  it('two in one page keep their own shapes, and the page keeps its own mermaid', async () => {
    const one = await mount(MERMAID.sankey), two = await mount(MERMAID.pie);
    expect(svgOf(one).getAttribute('aria-roledescription')).not.toBe(svgOf(two).getAttribute('aria-roledescription'));
    const page = (await import('mermaid')).default;
    expect((await page.render('p', 'flowchart LR\n A --> B\n click A "https://example.com"')).svg).toContain('https://example.com');
  });
});
