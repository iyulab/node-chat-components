import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../../src/components/blocks/UAskBlock.js';
import type { UAskBlock } from '../../src/components/blocks/UAskBlock.js';
import type { AnswerEventDetail } from '../../src/events/AskEvents.js';
import type { AskPart } from '../../src/types/Turn.js';

const ask = (over: Partial<AskPart> = {}): AskPart => ({
  type: 'ask', id: 'a', prompt: 'Send the mail?', state: 'open',
  choices: [{ key: 'once', label: 'Allow once' }, { key: 'no', label: 'Refuse', tone: 'danger' }], ...over,
});
let el: UAskBlock;
let answers: AnswerEventDetail[];
const settle = async () => { await el.updateComplete; await new Promise((r) => setTimeout(r, 50)); await el.updateComplete; };
const mount = async (part: AskPart) => { el = Object.assign(document.createElement('u-ask-block'), { ask: part }); el.addEventListener('answer', (e) => answers.push(e.detail)); document.body.append(el); await settle(); };
const set = async (part: AskPart) => { el.ask = part; await settle(); };
const $ = <T extends Element = HTMLElement>(s: string) => el.shadowRoot!.querySelector<T>(s)!;
const button = (words: string) => [...el.shadowRoot!.querySelectorAll('u-button')].find((b) => b.textContent!.includes(words))!;
const status = () => $('[role=status]').textContent;

beforeEach(() => { document.body.innerHTML = ''; answers = []; });
afterEach(() => { document.body.innerHTML = ''; });

describe('u-ask-block', () => {
  it('answers with the choice pressed, and is not answered until it is told so', async () => {
    await mount(ask());
    await userEvent.click(button('Allow once'));
    expect(answers).toEqual([{ askId: 'a', keys: ['once'] }]);
    expect(button('Allow once')).toBeTruthy();
    await set(ask({ state: 'sending', answer: { keys: ['once'] } }));
    expect(button('Allow once').loading).toBe(true);
    expect(button('Refuse').disabled).toBe(true);
    await set(ask({ state: 'answered', answer: { keys: ['once'] } }));
    expect($('u-button')).toBeNull();
    expect($('.prompt').textContent).toContain('Allow once');
  });

  it('recommends nothing: every choice looks the same but the one the app calls dangerous, and none has the focus', async () => {
    const input = document.body.appendChild(document.createElement('input'));
    input.focus();
    await mount(ask({ choices: [{ key: '1', label: 'One' }, { key: '2', label: 'Two' }, { key: '3', label: 'Three', tone: 'danger' }] }));
    expect([...el.shadowRoot!.querySelectorAll('u-button')].map((b) => `${b.appearance} ${b.color}`)).toEqual(['outlined neutral', 'outlined neutral', 'outlined danger']);
    expect(document.activeElement).toBe(input);
  });

  it('what was written goes with the choice, or alone with nothing chosen; Enter does not send', async () => {
    await mount(ask({ freeText: true }));
    expect(button('Send').disabled).toBe(true);
    await userEvent.click($('u-textarea').shadowRoot!.querySelector('textarea')!);
    await userEvent.keyboard('wrong person{Enter}');
    await settle();
    expect(answers).toEqual([]);
    await userEvent.click(button('Refuse'));
    await userEvent.click(button('Send'));
    expect(answers).toEqual([{ askId: 'a', keys: ['no'], text: 'wrong person' }, { askId: 'a', keys: [], text: 'wrong person' }]);
  });

  it('several can be chosen, in the order they stand', async () => {
    await mount(ask({ multiple: true, choices: ['a', 'b', 'c'].map((key) => ({ key, label: `Item ${key}` })) }));
    const boxes = [...el.shadowRoot!.querySelectorAll('u-checkbox')];
    await userEvent.click(boxes[2]);
    await userEvent.click(boxes[0]);
    await settle();
    await userEvent.click(button('Send'));
    expect(answers).toEqual([{ askId: 'a', keys: ['a', 'c'] }]);
  });

  it('shows all of what is being allowed, with characters that would hide or turn it', async () => {
    await mount(ask({ detail: { run: 'rm \u202Etxt.exe\u200B' }, prompt: 'Run\u2066 it?' }));
    expect($('pre').textContent).toContain('rm [U+202E]txt.exe[U+200B]');
    expect($('.prompt').textContent).toContain('Run[U+2066] it?');
  });

  it('says it once when asked and once when answered; an old question is no news', async () => {
    await mount(ask());
    expect(status()).toContain('Send the mail?');
    await set(ask({ state: 'sending', answer: { keys: ['once'] } }));
    const asked = status();
    expect(asked).toContain('Send the mail?');
    await set(ask({ state: 'answered', answer: { keys: ['once'] } }));
    expect(status()).toBe('Your answer was received');
    document.body.innerHTML = '';
    await mount(ask({ state: 'closed' }));
    expect(status()).toBe('');
    expect($('.said').textContent).toContain('ended before');
  });

  it('keeps the focus when the buttons go away', async () => {
    await mount(ask());
    await userEvent.click(button('Allow once'));
    await set(ask({ state: 'sending', answer: { keys: ['once'] } }));
    await set(ask({ state: 'answered', answer: { keys: ['once'] } }));
    expect(el.shadowRoot!.activeElement).toBe($('.base'));
  });
});
