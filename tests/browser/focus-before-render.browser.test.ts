import { afterEach, describe, expect, it } from 'vitest';
import { UElement } from '@iyulab/components/base';
import '../../src/index.js';

/** `focus()` on an element added a line ago reaches the control inside it, as on a native element. */
/** The base class that finishes the pending render came after components 4.2.0. TODO: drop the condition once the range starts above it. */
const waits = !('renderForFocus' in UElement.prototype);
const now = () => new Promise((r) => setTimeout(r, 60));
afterEach(() => { document.body.replaceChildren(); });

describe.skipIf(waits)('focus() before the first render', () => {
  const cases: [string, Record<string, unknown>][] = [
    ['u-thread', {}],
    ['u-prompt', {}],
    ['u-conversation-list', { items: [{ id: 'a', title: 'First' }] }],
  ];
  for (const [name, props] of cases) {
    it(name, async () => {
      const el = Object.assign(document.createElement(name), props);
      document.body.append(el);
      el.focus();
      expect(document.activeElement, 'at once').toBe(el);
      await now();
      expect(document.activeElement, 'after the render').toBe(el);
    });
  }
});
