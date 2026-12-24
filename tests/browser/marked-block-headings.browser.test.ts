import { expect, it, vi } from 'vitest';
import '../../src/components/blocks/UMarkedBlock.js';

it('u-marked-block: tells which headings are on screen, and when they change', async () => {
  const el = document.createElement('u-marked-block');
  const changed = vi.fn();
  el.addEventListener('headings-change', changed);
  el.value = '# One\n\ntext\n\n## **Two** `x` [site](https://example.com)\n\n```\n# not one\n```';
  el.refs = [{ startIndex: 5, endIndex: 5, sources: [] }];
  document.body.replaceChildren(el);
  await expect.poll(() => el.headings.map(({ level, text }) => [level, text])).toEqual([[1, 'One'], [2, 'Two x site']]);
  expect(el.headings[1].element).toBe(el.shadowRoot!.querySelector('h2'));
  expect(changed).toHaveBeenCalledTimes(1);

  el.value += '\n\nmore text';
  await expect.poll(() => el.shadowRoot!.textContent).toContain('more text');
  expect(changed).toHaveBeenCalledTimes(1);

  el.value = 'nothing left';
  await expect.poll(() => changed.mock.calls.length).toBe(2);
  expect(el.headings).toEqual([]);
});

it('u-marked-block: a text without headings announces none', async () => {
  const el = document.createElement('u-marked-block');
  const changed = vi.fn();
  el.addEventListener('headings-change', changed);
  el.value = 'plain';
  document.body.replaceChildren(el);
  await expect.poll(() => el.shadowRoot!.textContent).toContain('plain');
  expect(changed).not.toHaveBeenCalled();
});
