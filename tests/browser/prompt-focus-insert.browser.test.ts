import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../../src/components/prompt/UPrompt.js';
import type { UPrompt } from '../../src/components/prompt/UPrompt.js';
import type { UTextBlock } from '../../src/components/blocks/UTextBlock.js';

let el: UPrompt;
let sent: number;
const area = () => el.shadowRoot!.querySelector('u-text-block')!.shadowRoot!.querySelector('textarea')!;
const focused = () => el.shadowRoot!.querySelector('u-text-block')!.shadowRoot!.activeElement === area();
const button = () => el.shadowRoot!.querySelector<HTMLElement & { disabled: boolean }>('.send-btn')!;
const popover = () => el.shadowRoot!.querySelector('u-popover')!;
const settle = async () => { await el.updateComplete; await new Promise((r) => setTimeout(r, 60)); await el.updateComplete; };
const file = { type: 'file' as const, name: 'a.png', size: 1, mimeType: 'image/png' };

beforeEach(async () => {
  document.body.innerHTML = '<div style="height: 420px"></div><input id="before" aria-label="before">';
  document.querySelector<HTMLInputElement>('#before')!.focus();
  el = document.createElement('u-prompt');
  el.pickers = [
    { sign: '@', label: 'People', items: [{ key: 'a', name: 'Gaon' }, { key: 'b', name: 'Mina' }] },
    { sign: '/', label: 'Commands', at: 'start', items: [{ key: 's', name: 'summary' }] },
  ];
  document.body.append(el);
  sent = 0;
  el.addEventListener('send', () => sent++);
  await settle();
});
afterEach(() => { document.body.innerHTML = ''; });

describe('u-prompt focus', () => {
  it('does not take focus when it appears', () => {
    expect(document.activeElement?.id).toBe('before');
  });

  it('focus() reaches the text, also before the first draw', async () => {
    el.focus();
    expect(focused()).toBe(true);
    el.remove();
    el = document.createElement('u-prompt');
    document.body.append(el);
    el.focus();
    await settle();
    expect(focused()).toBe(true);
  });

  it('the element itself is not a tab stop', () => {
    expect(el.tabIndex).toBe(-1);
  });

  it('u-text-block takes focus when text already shown turns editable', async () => {
    const block = document.createElement('u-text-block') as UTextBlock;
    block.value = 'text';
    document.body.append(block);
    await block.updateComplete;
    block.editable = true;
    await expect.poll(() => document.activeElement).toBe(block);
    expect(block.textareaEl.selectionStart).toBe(4);
  });
});

describe('u-prompt insert()', () => {
  it('a sign opens its list and puts the caret after it', async () => {
    await el.insert('@');
    await settle();
    expect(focused()).toBe(true);
    expect(el.value).toBe('@');
    expect(popover().open).toBe(true);
  });

  it('right after a word it is set apart, so the list still opens', async () => {
    el.value = 'ask';
    await el.insert('@');
    await settle();
    expect(el.value).toBe('ask @');
    expect(popover().open).toBe(true);
    await userEvent.keyboard('{Enter}');
    await settle();
    expect(el.value).toBe('ask @Gaon');
    expect(el.picks.map(({ key }) => key)).toEqual(['a']);
  });

  it('lands at the caret, replaces what is selected, and other text goes in as given', async () => {
    el.value = 'one two';
    await settle();
    area().setSelectionRange(0, 3);
    await el.insert('six');
    expect(el.value).toBe('six two');
    expect(area().selectionStart).toBe(3);
  });
});

describe('u-prompt sending', () => {
  it('a file alone can be sent with the button, spaces alone cannot', async () => {
    el.value = '  ';
    await settle();
    expect(button().disabled).toBe(true);
    el.files = [file];
    await settle();
    expect(button().disabled).toBe(false);
    await userEvent.click(button());
    expect(sent).toBe(1);
  });

  it('Enter while an answer is coming neither stops it nor sends — the button does the stopping', async () => {
    el.loading = true;
    await settle();
    const seen: string[] = [];
    for (const name of ['send', 'stop']) el.addEventListener(name, () => seen.push(name));
    el.focus();
    await userEvent.keyboard('next question{Enter}');
    expect(seen).toEqual([]);
    expect(el.value).toBe('next question');
    el.loading = false;
    await settle();
    await userEvent.keyboard('{Enter}');
    expect(seen).toEqual(['send']);
  });

  it('sendDisabled holds back the button, Enter and submit(), not writing or stopping', async () => {
    el.sendDisabled = true;
    el.focus();
    await userEvent.keyboard('hello{Enter}');
    el.submit();
    await settle();
    expect(el.value).toBe('hello');
    expect(button().disabled).toBe(true);
    expect(sent).toBe(0);
    let stopped = 0;
    el.addEventListener('stop', () => stopped++);
    el.loading = true;
    await settle();
    expect(button().disabled).toBe(false);
    await userEvent.click(button());
    expect(stopped).toBe(1);
  });
});
