import { describe, expect, it } from 'vitest';
import { readWidgetSpec } from '../src/utilities/widgetSpec.js';

const spec = (value: unknown) => {
  const read = readWidgetSpec(value);
  if ('refused' in read) throw new Error(read.refused);
  return read;
};

describe('readWidgetSpec', () => {
  it('leaves a plain declaration as it was, and does not touch the original', () => {
    const value = { widget: 'chart.bar', title: 'T', data: [{ x: 'a', y: 1 }], mapping: { x: 'x', y: ['y'] }, options: { showLabel: true } };
    const copy = structuredClone(value);
    expect(spec(value).spec).toEqual(value);
    expect(value).toEqual(copy);
  });

  it('names every widget inside a group', () => {
    const value = { widget: 'compose', children: [{ widget: 'math', data: {} }, { widget: 'compose', children: [{ widget: 'chart.pie' }] }] };
    expect([...spec(value).widgets].sort()).toEqual(['chart.pie', 'compose', 'math']);
  });

  it('cleans the children of a group too', () => {
    const child = { widget: 'metric', data: { value: 1 }, actions: [{ label: 'x', action: 'navigate' }], options: { echarts: {} } };
    expect(spec({ widget: 'compose', children: [child] }).spec.children).toEqual([{ widget: 'metric', data: { value: 1 }, options: {} }]);
  });

  it('drops an address hidden as a chart mark, wherever it stands', () => {
    const value = { widget: 'chart.line', data: [{ x: 1, symbol: 'image://https://example.com/a.png' }], options: { series: [{ symbol: ' IMAGE://x' }] } };
    expect(spec(value).spec).toEqual({ widget: 'chart.line', data: [{ x: 1 }], options: { series: [{}] } });
  });

  it.each([null, 'metric', [], {}, { widget: 1 }, { widget: 'form' }, { widget: 'constructor' }])('refuses %j', (value) => {
    expect(readWidgetSpec(value)).toHaveProperty('refused');
  });

  it('stops at a group nested too deep', () => {
    let value: object = { widget: 'metric', data: { value: 1 } };
    for (let i = 0; i < 8; i++) value = { widget: 'compose', children: [value] };
    expect(readWidgetSpec(value)).toHaveProperty('refused');
  });
});
