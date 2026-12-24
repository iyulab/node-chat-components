import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import '../../src/index.js';
import '../../src/components-extra/UImagesBlock.js';
import '../../src/components-extra/UDiagramBlock.js';
import '../../src/components-extra/UWidgetBlock.js';
import '../../src/components-extra/USceneBlock.js';
import '../../src/components-extra/UFormBlock.js';

/**
 * A page whose policy refuses inline style attributes (`style-src 'self'`) gets every block drawn as designed. The policy is
 * added by a `<meta>` for attributes only, because the test runner itself adds `<style>` elements.
 */
const violations: string[] = [];
const settle = () => new Promise((r) => setTimeout(r, 250));

beforeAll(() => {
  const meta = document.createElement('meta');
  meta.httpEquiv = 'Content-Security-Policy';
  meta.content = "style-src-attr 'none'";
  document.head.append(meta);
  document.addEventListener('securitypolicyviolation', (e) => violations.push(`${e.effectiveDirective} ${e.sample}`));
});
afterEach(() => { document.body.replaceChildren(); violations.length = 0; });

const source = { type: 'web', url: 'https://example.com/a', title: 'A' };
const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
const CASES: Record<string, { tag: string; set: Record<string, unknown>; drawsSibling?: boolean }> = {
  'code, table, math and a citation in markdown': {
    tag: 'u-marked-block',
    drawsSibling: true,
    set: {
      value: 'Text.\n\n```js\nlet a = 1;\n```\n\n| A | N |\n|---|---:|\n| x | 1 |\n\n$\\frac{a}{b}$',
      refs: [{ startIndex: 0, endIndex: 4, label: '[1]', sources: [source, { ...source, url: 'https://example.com/b' }] }],
      highlights: ['1'],
    },
  },
  'u-prompt': { tag: 'u-prompt', set: { value: 'hello' } },
  'u-tool-block': { tag: 'u-tool-block', set: { label: 'Read', state: 'done', output: { a: 1 }, open: true } },
  'u-thread': { tag: 'u-thread', drawsSibling: true, set: { turns: [{ id: '1', question: 'Q', state: 'running', stages: [{ name: 'run' }], parts: [] }] } },
  'u-ref-block': { tag: 'u-ref-block', set: { sources: [source] } },
  'u-images-block': { tag: 'u-images-block', drawsSibling: true, set: { items: [{ src: PIXEL, alt: 'a' }, { src: PIXEL, alt: 'b' }], index: 1 } },
  'u-mermaid-block': { tag: 'u-mermaid-block', set: { value: 'flowchart LR\n  A --> B' } },
  'u-diagram-block': { tag: 'u-diagram-block', set: { declaration: { kind: 'flow', items: [{ label: 'A' }, { label: 'B' }] } } },
  'u-widget-block, a chart': { tag: 'u-widget-block', set: { spec: { widget: 'chart.bar', data: [{ x: 'a', y: 1 }], mapping: { x: 'x', y: 'y' } } } },
  'u-widget-block, figures': { tag: 'u-widget-block', set: { spec: { widget: 'stat-group', data: [{ label: 'a', value: 1 }] } } },
  'u-scene-block': { tag: 'u-scene-block', set: { scene: { preset: 'angle', rays: [{ angleDeg: 60, label: '60°' }] } } },
  'u-form-block': { tag: 'u-form-block', drawsSibling: true, set: { form: '@a(A): [text]\n@b(B): [range min=0 max=5]' } },
  'u-table-block': { tag: 'u-table-block', drawsSibling: true, set: { headers: [{ text: 'A', align: null }], rows: [[{ text: 'x', align: null }]], footer: [{ text: 'T', align: null }] } },
};

/**
 * Elements of `@iyulab/components` are drawn inside these. A release of it before 4.1 writes style attributes itself, and an
 * install from the registry may have one; what is asserted here is this package's own markup, so those cases are skipped then.
 */
async function siblingIsClean(): Promise<boolean> {
  document.body.append(document.createElement('u-carousel'));
  await settle();
  const clean = violations.length === 0;
  document.body.replaceChildren();
  violations.length = 0;
  return clean;
}

describe('no block writes an inline style attribute', () => {
  it('⚪the policy is on: a style attribute is refused and reported', async () => {
    document.body.innerHTML = '<p style="color: red">x</p>';
    await settle();
    expect(violations.length).toBe(1);
  });

  for (const [name, { tag, set, drawsSibling }] of Object.entries(CASES)) {
    it(`🔴${name}`, async ({ skip }) => {
      if (drawsSibling && !(await siblingIsClean())) skip();
      const el = document.createElement(tag);
      Object.assign(el, set);
      document.body.append(el);
      await settle();
      expect(violations).toEqual([]);
      expect(el.shadowRoot!.childElementCount).toBeGreaterThan(0);
    });
  }
});
