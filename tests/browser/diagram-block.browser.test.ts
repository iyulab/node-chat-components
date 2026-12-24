import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@iyulab/components/styles/tokens.css';
import * as engine from '@iyulab/declart-web';
import '../../src/components/blocks/UMarkedBlock.js';
import { UDiagramBlock } from '../../src/blocks/diagram.js';
import schema from '../../src/components-extra/UDiagramBlock.schema.js';
import { ElementPromptBuilder } from '../../src/utilities/PromptBuilder.js';
import { safeSvg } from '../../src/utilities/safeSvg.js';
import { DIAGRAMS } from '../block-samples.js';

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('theme');
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

async function mount(declaration: object | string, width = 700): Promise<UDiagramBlock> {
  const place = document.createElement('div');
  place.style.width = `${width}px`;
  const el = new UDiagramBlock();
  el.declaration = declaration;
  place.append(el);
  document.body.append(place);
  await expect.poll(() => el.shadowRoot?.querySelector('svg, u-code-block'), { timeout: 15000 }).toBeTruthy();
  return el;
}
const svgOf = (el: UDiagramBlock) => el.shadowRoot!.querySelector('svg')!;

describe('u-diagram-block', () => {
  it('draws every kind the model is told about, and cleaning takes nothing out of them', async () => {
    for (const declaration of DIAGRAMS) {
      const el = await mount(declaration);
      const name = `${declaration.kind}/${declaration.view ?? ''}`;
      expect(svgOf(el), `${name}: ${warn.mock.calls.at(-1)?.join(' ') ?? ''}`).toBeTruthy();
      const raw = new DOMParser().parseFromString(engine.renderJson(JSON.stringify(declaration), 'default', undefined, { transparent: true }), 'image/svg+xml');
      const count = (root: ParentNode) => [...root.querySelectorAll('*')].reduce((sum, e) => sum + 1 + e.attributes.length, 0);
      expect(count(svgOf(el)), name).toBe(count(raw.documentElement));
    }
  });

  it('teaches the model an example the engine takes, and only kinds it has', () => {
    expect(() => engine.validate(schema.example!)).not.toThrow();
    const taught = [...schema.description!.matchAll(/^\| `(\w+)` \|/gm)].map((m) => m[1]);
    expect(taught.length).toBe(10);
    expect(engine.kinds()).toEqual(expect.arrayContaining(taught));
    expect(new Set(DIAGRAMS.map((d) => d.kind))).toEqual(new Set(taught));
    expect(ElementPromptBuilder.instance.build()).toContain('`declart` fence');
  });

  it('comes out of a fence in the text', async () => {
    const text = document.createElement('u-marked-block');
    text.value = '앞\n\n```declart\n' + JSON.stringify(DIAGRAMS[0]) + '\n```\n\n뒤';
    document.body.append(text);
    await expect.poll(() => text.shadowRoot?.querySelector('u-element-block')?.shadowRoot?.querySelector('u-diagram-block')?.shadowRoot?.querySelector('svg'), { timeout: 15000 }).toBeTruthy();
  });

  it('has a name, and words for what it shows', async () => {
    expect(svgOf(await mount(DIAGRAMS[0])).querySelector('title')?.textContent).toBe('반품 처리');
    const untitled = svgOf(await mount(DIAGRAMS[1]));
    expect(untitled.getAttribute('role')).toBe('img');
    expect(untitled.querySelector('title')?.textContent).toBeTruthy();
    expect(untitled.querySelector('desc')?.textContent).toContain('Plan');
  });

  it('shows the source and says why when the engine refuses it', async () => {
    const el = await mount({ kind: 'nope', items: [] });
    expect(svgOf(el)).toBeNull();
    expect(el.shadowRoot!.querySelector('u-code-block')).toBeTruthy();
    expect(el.shadowRoot!.querySelector('.refused')?.textContent).toBeTruthy();
    expect(warn.mock.calls.flat().join(' ')).toContain('nope');
  });

  it('falls back to the usual look when only the view is wrong', async () => {
    expect(svgOf(await mount({ ...DIAGRAMS[0], view: 'zigzag' }))).toBeTruthy();
  });

  it('follows the page into the dark and back', async () => {
    const el = await mount(DIAGRAMS[0]);
    const light = svgOf(el).outerHTML;
    document.documentElement.setAttribute('theme', 'dark');
    await expect.poll(() => svgOf(el).outerHTML === light).toBe(false);
    document.documentElement.removeAttribute('theme');
    await expect.poll(() => svgOf(el).outerHTML === light).toBe(true);
  });

  it('keeps its letters readable in a narrow place and can be pushed sideways from the keyboard', async () => {
    const el = await mount(DIAGRAMS[0], 300);
    const viewport = el.shadowRoot!.querySelector<HTMLElement>('.viewport')!;
    await expect.poll(() => viewport.getAttribute('tabindex')).toBe('0');
    expect(viewport.getAttribute('aria-label')).toBeTruthy();
    expect(el.getBoundingClientRect().width).toBe(300);
    const label = [...svgOf(el).querySelectorAll('text')].at(-1)!;
    const scale = svgOf(el).getBoundingClientRect().width / svgOf(el).viewBox.baseVal.width;
    expect(Number(label.getAttribute('font-size')) * scale).toBeGreaterThanOrEqual(11);

    const wide = await mount(DIAGRAMS[0], 700);
    await wide.updateComplete;
    expect(wide.shadowRoot!.querySelector('.viewport')!.hasAttribute('tabindex')).toBe(false);
  });
});

describe('safeSvg', () => {
  const svg = (inner: string) => safeSvg(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">${inner}</svg>`)!;

  it('leaves nothing that runs or asks for anything', () => {
    const cleaned = svg(`<script>1</script><foreignObject><p xmlns="http://www.w3.org/1999/xhtml">x</p></foreignObject>
      <image href="https://example.com/a.png"/><style>@import "https://example.com/a.css"</style><animate attributeName="href"/>
      <a xlink:href="javascript:1"><text>x</text></a>
      <rect onclick="1" style="fill:url(https://example.com/a)" fill="url(https://example.com/#a)" stroke="url(#g)"/>`);
    expect([...cleaned.querySelectorAll('*')].map((e) => e.localName)).toEqual(['text', 'rect']);
    expect(cleaned.querySelector('text')!.textContent).toBe('x'); // the link is gone, what it said is not
    const rect = cleaned.querySelector('rect')!;
    expect([...rect.attributes].map((a) => a.name)).toEqual(['stroke']);
  });

  it('keeps the styles an engine writes when asked, except one that asks for something', () => {
    const cleaned = safeSvg(`<svg xmlns="http://www.w3.org/2000/svg"><rect style="fill: red"/><rect style="fill: u\\72l(https://example.com)"/>
      <rect style="fill: image-set('https://example.com/a.png' 1x)"/><rect style="fill: url(#g)"/></svg>`, { styles: true })!;
    expect([...cleaned.querySelectorAll('rect')].map((r) => r.style.fill)).toEqual(['red', '', '', 'url("#g")']);
  });

  it('is not an SVG document: null', () => {
    expect(safeSvg('<p>x</p>')).toBeNull();
    expect(safeSvg('<svg')).toBeNull();
  });
});
