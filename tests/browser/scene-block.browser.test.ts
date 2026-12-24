import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@iyulab/components/styles/tokens.css';
import { renderToSvgString } from '@iyulab/u-scene';
import * as engineering from '@iyulab/u-scene/engineering';
import '../../src/components/blocks/UMarkedBlock.js';
import { USceneBlock } from '../../src/blocks/scene.js';
import schema from '../../src/components-extra/USceneBlock.schema.js';
import { ElementPromptBuilder } from '../../src/utilities/PromptBuilder.js';
import { buildScene, PRESETS, readScene } from '../../src/utilities/sceneSpec.js';
import { SCENES } from '../block-samples.js';

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('theme');
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

async function mount(scene: object, width = 700): Promise<USceneBlock> {
  const place = document.createElement('div');
  place.style.width = `${width}px`;
  const el = new USceneBlock();
  el.scene = scene;
  place.append(el);
  document.body.append(place);
  await expect.poll(() => el.shadowRoot?.querySelector('svg, u-code-block'), { timeout: 15000 }).toBeTruthy();
  return el;
}
const svgOf = (el: USceneBlock) => el.shadowRoot!.querySelector('svg')!;

describe('u-scene-block', () => {
  it('draws every preset the model is told about, and cleaning takes nothing out but the inline style', async () => {
    for (const scene of SCENES) {
      const el = await mount(scene);
      const name = String(scene.preset);
      expect(svgOf(el), `${name}: ${warn.mock.calls.at(-1)?.join(' ') ?? ''}`).toBeTruthy();
      const read = readScene(scene) as Extract<ReturnType<typeof readScene>, { preset: unknown }>;
      const raw = new DOMParser().parseFromString(renderToSvgString(buildScene(engineering, read.preset, read.model)!), 'image/svg+xml').documentElement;
      raw.removeAttribute('style');
      const count = (root: Element) => [...root.querySelectorAll('*')].reduce((sum, e) => sum + 1 + e.attributes.length, 0);
      expect(count(svgOf(el)), name).toBe(count(raw));
      expect(svgOf(el).querySelector('title')!.textContent).toBe(scene.title);
    }
  });

  it('teaches the model an example the engine takes, and every preset there is', async () => {
    expect(svgOf(await mount(JSON.parse(schema.example!)))).toBeTruthy();
    const taught = [...schema.description!.matchAll(/^\| `(\w+)` \|/gm)].map((m) => m[1]);
    expect(new Set(taught)).toEqual(new Set(PRESETS));
    expect(new Set(SCENES.map((s) => s.preset))).toEqual(new Set(PRESETS));
    // 엔진이 새 프리셋을 내면 여기서 안다 — 답 글에 줄지 정한다.
    const known = Object.keys(engineering).filter((k) => k.endsWith('Diagram')).map((k) => k.slice(0, -'Diagram'.length));
    expect(new Set(known)).toEqual(new Set([...PRESETS, 'scallopSection']));
    expect(ElementPromptBuilder.instance.build()).toContain('`u-scene` fence');
  });

  it('comes out of a fence in the text', async () => {
    const text = document.createElement('u-marked-block');
    text.value = '앞\n\n```u-scene\n' + JSON.stringify(SCENES[0]) + '\n```\n\n뒤';
    document.body.append(text);
    await expect.poll(() => text.shadowRoot?.querySelector('u-element-block')?.shadowRoot?.querySelector('u-scene-block')?.shadowRoot?.querySelector('svg'), { timeout: 15000 }).toBeTruthy();
  });

  it.each([
    [{ preset: 'nope' }],
    [{ preset: 'constructor' }],
    [{ width: 10, height: 10, nodes: [] }],
    [{ preset: 'angle', rays: [] }],
    [{ preset: 'angle', rays: [{ angleDeg: 400, label: '400°' }] }],
    [{ preset: 'rectSection', kind: 'opening', widthMm: 6, thicknessMm: 3 }],
  ])('shows the source and says why instead of drawing %j', async (scene) => {
    const el = await mount(scene);
    expect(svgOf(el)).toBeNull();
    expect(el.shadowRoot!.querySelector('.refused')?.textContent).toBeTruthy();
    expect(warn.mock.calls.flat().join(' ')).toContain('u-scene-block');
  });

  it('leaves handles out: an answer has no input for them to move', async () => {
    const curve = SCENES.find((s) => s.preset === 'curve') as { markers: object[] };
    const el = await mount({ ...curve, handles: { x: {} }, markers: [{ ...curve.markers[0], handle: { param: 'n' } }] });
    expect(svgOf(el)).toBeTruthy();
  });

  it('wears the colours of the page and follows it into the dark', async () => {
    const el = await mount(SCENES[1]);
    const ink = () => getComputedStyle([...svgOf(el).querySelectorAll('text')].find((t) => t.textContent === '4 m')!).fill;
    const light = ink();
    document.documentElement.setAttribute('theme', 'dark');
    expect(ink()).not.toBe(light);
  });

  it('keeps its letters readable in a narrow place', async () => {
    const el = await mount(SCENES[8], 300);
    const svg = svgOf(el);
    const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
    expect(scale * 11).toBeGreaterThanOrEqual(10.9);
  });
});
