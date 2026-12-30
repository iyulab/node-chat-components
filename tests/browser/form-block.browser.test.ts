import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import '@iyulab/components/styles/tokens.css';
import type { FormdownUI } from '@formdown/ui';
import { Locale } from '@iyulab/components/utilities/locale';
import '../../src/components/blocks/UMarkedBlock.js';
import '../../src/components/conversation/UConversation.js';
import { UFormBlock } from '../../src/blocks/form.js';
import { ElementPromptBuilder } from '../../src/utilities/PromptBuilder.js';
import type { ConversationSource } from '../../src/types/Conversation.js';

let warn: ReturnType<typeof vi.spyOn>;
let texts: string[];
const heard = (e: Event) => { texts.push((e as HTMLElementEventMap['compose']).detail.text); };
beforeEach(async () => {
  await page.viewport(900, 800);
  document.body.innerHTML = '';
  texts = [];
  document.addEventListener('compose', heard);
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(async () => {
  document.removeEventListener('compose', heard);
  document.body.innerHTML = '';
  vi.restoreAllMocks();
  Locale.set('en');
  await page.viewport(414, 896);
});

const settle = (ms = 80) => new Promise((r) => setTimeout(r, ms));
const FORM = '# 배송 요청\n@item(품목)*: [text]\n@to(받는 곳): [radio options="dock=하역장,desk=안내"]\n@name(받는 사람): [text visible-if="to=desk"]\n@rush(급함): [checkbox]';

async function mount(form: string): Promise<UFormBlock> {
  const el = new UFormBlock();
  el.form = form;
  document.body.append(el);
  await expect.poll(() => el.shadowRoot?.querySelector('u-code-block') ?? inner(el)?.querySelector('input, select, textarea'), { timeout: 15000 }).toBeTruthy();
  await settle();
  return el;
}
const uiOf = (el: UFormBlock) => el.shadowRoot!.querySelector<FormdownUI>('formdown-ui')!;
const inner = (el: UFormBlock) => uiOf(el)?.shadowRoot;
const input = <T extends HTMLElement = HTMLInputElement>(el: UFormBlock, s: string) => inner(el)!.querySelector<T>(s)!;
const put = async (el: UFormBlock) => { await userEvent.click(el.shadowRoot!.querySelector('u-button')!); await settle(); };

describe('u-form-block', () => {
  it('hands over what was filled in as text, without what a condition hid', async () => {
    const el = await mount(FORM);
    await userEvent.fill(input(el, '[name=item]'), '볼트 M10');
    await userEvent.click(input(el, '[value=desk]'));
    await userEvent.fill(input(el, '[name=name]'), '김');
    await put(el);
    await userEvent.click(input(el, '[value=dock]'));
    await userEvent.click(input(el, '[name=rush]'));
    await put(el);
    expect(texts).toEqual(['품목: 볼트 M10\n받는 곳: 안내\n받는 사람: 김\n급함: No', '품목: 볼트 M10\n받는 곳: 하역장\n급함: Yes']);
  });

  it('says what is missing and goes there, instead of handing it over', async () => {
    Locale.set('ko');
    const el = await mount(FORM);
    await put(el);
    expect(texts).toEqual([]);
    expect(inner(el)!.activeElement).toBe(input(el, '[name=item]'));
    expect(input(el, '[part~=field-error]').textContent).toMatch(/[가-힣]/);
  });

  it('never sends by itself: Enter in a field goes nowhere', async () => {
    const before = location.href;
    const el = await mount('@a: [text]');
    const submits = vi.fn((e: Event) => e.preventDefault());
    inner(el)!.addEventListener('submit', submits);
    await userEvent.fill(input(el, '[name=a]'), 'x');
    await userEvent.keyboard('{Enter}');
    const box = await mount('@ok: [checkbox]');
    inner(box)!.addEventListener('submit', submits);
    await userEvent.click(input(box, '[name=ok]'));
    await userEvent.keyboard('{Enter}');
    await settle();
    expect(submits).not.toHaveBeenCalled();
    expect(location.href).toBe(before);
    expect(texts).toEqual([]);
  });

  it('runs nothing that was written into it', async () => {
    const hit = vi.fn();
    (window as unknown as { hit: unknown }).hit = hit;
    const el = await mount([
      '# <img src=x onerror="hit()">',
      '## [<img src=x onerror="hit()">]',
      '@a(<img src=x onerror="hit()">): [text onfocus="hit()" autofocus description="<img src=x onerror=hit()>" value="\\"><img src=x onerror=hit()>"]',
      '@b: [radio options="<img src=x onerror=hit()>,y"]',
    ].join('\n'));
    if (inner(el)) await userEvent.click(input(el, 'input'));
    await settle(200);
    expect(hit).not.toHaveBeenCalled();
    expect(el.shadowRoot!.querySelector('img') ?? inner(el)?.querySelector('img') ?? null).toBeNull();
  });

  it('shows the source of a form that asks for a password', async () => {
    const el = await mount('@pw: [password]');
    expect(uiOf(el)).toBeNull();
    expect(el.shadowRoot!.querySelector('.refused')?.textContent).toBeTruthy();
    expect(warn.mock.calls.flat().join(' ')).toContain('password');
  });

  it('keeps what was typed while the text around it changes', async () => {
    const text = document.createElement('u-marked-block');
    text.value = `앞\n\n\`\`\`formdown\n${FORM}\n\`\`\`\n\n뒤`;
    document.body.append(text);
    const block = () => text.shadowRoot?.querySelector('u-element-block')?.shadowRoot?.querySelector<UFormBlock>('u-form-block');
    await expect.poll(() => block() && inner(block()!)?.querySelector('[name=item]'), { timeout: 15000 }).toBeTruthy();
    const el = block()!;
    await userEvent.fill(input(el, '[name=item]'), '너트');
    text.value += ' 이어지는 글';
    await settle(300);
    expect(block()).toBe(el);
    expect(input(el, '[name=item]').value).toBe('너트');
    expect(ElementPromptBuilder.instance.build()).toContain('`formdown` fence');
  });

  it('goes to the input of a conversation, after what was being written there', async () => {
    const asked = vi.fn();
    const source: ConversationSource = {
      open: async () => ({ turns: [{ id: '1', question: 'q', state: 'completed', stages: [], parts: [{ type: 'text', text: `\`\`\`formdown\n@item(품목): [text]\n\`\`\`` }] }] }),
      async *ask() { asked(); yield { type: 'end', state: 'completed' }; },
    };
    const chat = Object.assign(document.createElement('u-conversation'), { source, conversationId: 'a' });
    chat.style.cssText = 'height:700px';
    document.body.append(chat);
    const find = () => chat.shadowRoot?.querySelector('u-thread')?.shadowRoot?.querySelector('u-marked-block')
      ?.shadowRoot?.querySelector('u-element-block')?.shadowRoot?.querySelector<UFormBlock>('u-form-block');
    await expect.poll(() => find() && inner(find()!)?.querySelector('input'), { timeout: 15000 }).toBeTruthy();
    const prompt = chat.shadowRoot!.querySelector('u-prompt')!;
    prompt.value = '급해요';
    await userEvent.fill(input(find()!, '[name=item]'), '볼트');
    await put(find()!);
    expect(prompt.value).toBe('급해요\n품목: 볼트');
    // 고쳐서 다시 넣으면 앞서 넣은 것을 바꾼다 — 두 번 쌓이지 않는다.
    chat.compose('A');
    chat.compose('B');
    expect(prompt.value).toBe('급해요\nB');
    expect(asked).not.toHaveBeenCalled();
  });
});
