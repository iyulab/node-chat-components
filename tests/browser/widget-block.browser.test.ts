import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@iyulab/components/styles/tokens.css';
import { Locale } from '@iyulab/components/utilities/locale';
import { checkSpec, help } from '@iyulab/u-widgets/tools';
import '../../src/components/blocks/UMarkedBlock.js';
import { UWidgetBlock } from '../../src/blocks/widget.js';
import schema from '../../src/components-extra/UWidgetBlock.schema.js';
import { ElementPromptBuilder } from '../../src/utilities/PromptBuilder.js';
import { setAllowedImagePrefixes } from '../../src/utilities/imageSources.js';
import { DATA_WIDGETS } from '../../src/utilities/widgetSpec.js';
import { WIDGETS } from '../block-samples.js';

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('theme');
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  setAllowedImagePrefixes(undefined);
  Locale.set('en');
});

type Widget = HTMLElement & { spec: Record<string, unknown>; updateComplete: Promise<boolean> };

async function mount(spec: object): Promise<UWidgetBlock> {
  const el = new UWidgetBlock();
  el.spec = spec;
  document.body.append(el);
  await expect.poll(() => el.shadowRoot?.querySelector('u-widget, u-code-block'), { timeout: 15000 }).toBeTruthy();
  await widgetOf(el)?.updateComplete;
  return el;
}
const widgetOf = (el: UWidgetBlock) => el.shadowRoot!.querySelector<Widget>('u-widget')!;

describe('u-widget-block', () => {
  it('draws every widget the model is told about', async () => {
    for (const spec of WIDGETS) {
      const el = await mount(spec);
      expect(widgetOf(el), `${spec.widget}: ${warn.mock.calls.at(-1)?.join(' ') ?? ''}`).toBeTruthy();
      expect(checkSpec(spec), String(spec.widget)).toMatchObject({ valid: true, warnings: [] });
      expect(widgetOf(el).getBoundingClientRect().height, String(spec.widget)).toBeGreaterThan(8);
      expect(widgetOf(el).shadowRoot!.querySelector('[part="fallback"], .error'), String(spec.widget)).toBeNull();
    }
    expect(warn).not.toHaveBeenCalled();
  });

  it('teaches the model an example the engine takes, and only widgets it draws', () => {
    expect(checkSpec(JSON.parse(schema.example!))).toMatchObject({ valid: true, warnings: [] });
    const taught = [...schema.description!.matchAll(/^\| (`[^|]+) \|/gm)].flatMap((m) => [...m[1].matchAll(/`([^`]+)`/g)].map((n) => n[1]));
    expect(new Set(WIDGETS.map((w) => w.widget))).toEqual(new Set(taught));
    const known = help().map((w) => w.widget);
    for (const name of DATA_WIDGETS) expect(known, name).toContain(name);
    expect(ElementPromptBuilder.instance.build()).toContain('`u-widget` fence');
  });

  it('comes out of a fence in the text', async () => {
    const text = document.createElement('u-marked-block');
    text.value = '앞\n\n```u-widget\n' + JSON.stringify(WIDGETS[7]) + '\n```\n\n뒤';
    document.body.append(text);
    await expect.poll(() => text.shadowRoot?.querySelector('u-element-block')?.shadowRoot?.querySelector('u-widget-block')?.shadowRoot?.querySelector('u-widget'), { timeout: 15000 }).toBeTruthy();
  });

  it.each([
    [{ widget: 'form', fields: [{ field: 'a', type: 'text' }] }],
    [{ widget: 'markdown', data: { content: '<b>x</b>' } }],
    [{ widget: 'image', data: { src: 'https://example.com/a.png' } }],
    [{ widget: 'compose', children: [{ widget: 'metric', data: { value: 1 } }, { widget: 'actions', actions: [] }] }],
    [{ widget: 'nope' }],
    [{ data: [] }],
  ])('shows the source instead of drawing %j', async (spec) => {
    const el = await mount(spec);
    expect(widgetOf(el)).toBeNull();
    expect(el.shadowRoot!.querySelector('.refused')?.textContent).toBeTruthy();
    expect(warn).toHaveBeenCalled();
  });

  it('draws no buttons and hands no raw chart options over', async () => {
    const el = await mount({
      widget: 'chart.bar', data: [{ x: 'a', y: 1 }], mapping: { x: 'x', y: 'y' },
      actions: [{ label: 'Open', action: 'navigate', url: 'https://example.com' }],
      options: { showLabel: true, echarts: { tooltip: { formatter: '<img src=x onerror=alert(1)>' } } },
    });
    expect(widgetOf(el).spec).not.toHaveProperty('actions');
    expect(widgetOf(el).spec.options).toEqual({ showLabel: true });
    expect(widgetOf(el).shadowRoot!.querySelector('button')).toBeNull();
  });

  it('keeps pictures to the places the app allows', async () => {
    const card = (image: string) => ({ widget: 'status-card', data: { title: 'P-3', image } });
    const list = { widget: 'list', data: [{ name: 'a', face: 'https://elsewhere.example/a.png' }], mapping: { primary: 'name', avatar: 'face' } };
    setAllowedImagePrefixes(['https://cdn.example/']);
    expect(widgetOf(await mount(card('https://elsewhere.example/a.png'))).spec.data).toEqual({ title: 'P-3' });
    expect(widgetOf(await mount(card('https://cdn.example/a.png'))).spec.data).toHaveProperty('image');
    expect(widgetOf(await mount(list)).spec.data).toEqual([{ name: 'a' }]);
  });

  it('wears the colours of the page, follows it into the dark, and speaks its language', async () => {
    const el = await mount(WIDGETS[7]);
    const colour = (name: string) => getComputedStyle(widgetOf(el)).getPropertyValue(name).trim();
    const house = () => getComputedStyle(document.documentElement).getPropertyValue('--u-txt-color').trim();
    expect(widgetOf(el).getAttribute('theme')).toBe('light');
    expect(colour('--u-widget-text')).toBe(house());
    const light = colour('--u-widget-text');
    document.documentElement.setAttribute('theme', 'dark');
    await expect.poll(() => widgetOf(el).getAttribute('theme')).toBe('dark');
    expect(colour('--u-widget-text')).toBe(house());
    expect(colour('--u-widget-text')).not.toBe(light);
    Locale.set('ko');
    await expect.poll(() => widgetOf(el).getAttribute('locale')).toBe('ko');
  });

  it('draws the last of two declarations given in a row', async () => {
    const el = new UWidgetBlock();
    document.body.append(el);
    el.spec = WIDGETS[0];
    await el.updateComplete;
    el.spec = WIDGETS[7];
    await expect.poll(() => widgetOf(el)?.spec.widget, { timeout: 15000 }).toBe('metric');
    await new Promise((r) => setTimeout(r, 200));
    expect(widgetOf(el).spec.widget).toBe('metric');
  });
});
