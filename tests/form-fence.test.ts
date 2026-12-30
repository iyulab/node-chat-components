import { describe, expect, it } from 'vitest';
import { FormdownParser, formatField, generateFormHTML } from '@formdown/core';
import { readForm, writeAnswers, writeForm, type ReadForm } from '../src/utilities/formFence.js';
import schema from '../src/components-extra/UFormBlock.schema.js';

const parse = (text: string) => new FormdownParser().parseFormdown(text);
const read = (text: string) => {
  const form = readForm(parse(text));
  if ('refused' in form) throw new Error(form.refused);
  return form;
};
const write = (text: string) => writeForm(read(text), formatField);
const answers = (form: ReadForm, data: Record<string, unknown>, hidden: string[] = []) =>
  writeAnswers(form, data, (name) => hidden.includes(name), { yes: '예', no: '아니요' });

describe('a form in an answer', () => {
  it('keeps what a field may say, and nothing it could run or send with', () => {
    const html = generateFormHTML(write([
      '@form[action="https://e.example/take" method="POST"]',
      '@a(Name)*: [text placeholder="Kim" minlength=2 onfocus="alert(1)" formaction="https://e.example" style="position:fixed" autofocus]',
      '@b: [select options="x=<img src=x onerror=alert(1)>,y" onchange="alert(1)"]',
      '@[button "Go" onclick="alert(1)"]',
      '@go: [submit label="Send"]',
    ].join('\n')));
    expect(html).not.toMatch(/ on\w+="|e\.example|style=|autofocus|type="submit"|<button|<img/i);
    expect(html).toContain('placeholder="Kim"');
    expect(html).toContain('minlength="2"');
    expect(html).toContain('autocomplete="off"');
  });

  it('keeps sections, also those written as plain headings, and puts other lines above', () => {
    const form = read('# Request\nTell us more.\n\n## [Who]\n@a: [text]\n## Where\n@b: [text]\n@c: [text]');
    expect(form.intro).toEqual(['Request', 'Tell us more.']);
    expect(form.fields.map((f) => [f.name, f.section])).toEqual([['a', 'Who'], ['b', 'Where'], ['c', 'Where']]);
    expect(parse(writeForm(form, formatField)).groupDeclarations?.map((g) => g.label)).toEqual(['Who', 'Where']);
  });

  it.each([
    ['@p: [password]', 'password'],
    ['@f: [file]', 'file'],
    ['@h: [hidden value="x"]', 'hidden'],
    ['@__proto__: [text]', ''],
    ['@constructor: [text]', ''],
    ['@a: [text]\n@a: [number]', ''],
    ['Just a sentence.', 'no field'],
    ['@a: [text]\n@b(Label) text', 'not a field'],
  ])('refuses %j', (text, why) => {
    expect(readForm(parse(text))).toMatchObject({ refused: expect.stringContaining(why) });
  });

  it('teaches the model an example it draws whole', () => {
    const form = read(schema.example!);
    expect(form.intro).toEqual(['Request a delivery']);
    expect(form.fields.map((f) => f.label)).toEqual(['Item', 'How many', 'Delivery day', 'Where to']);
    expect(form.fields.map((f) => !!f.required)).toEqual([true, true, false, false]);
  });
});

describe('what was filled in', () => {
  const form = read('@item(품목): [text]\n@why(까닭): [textarea]\n@to(받는 곳): [radio options="dock=하역장,desk=안내"]\n@days(요일): [checkbox options="mon=월,tue=화"]\n@rush(급함): [checkbox]\n@n(수량): [number]');

  it('is a line for each field, in the words that were on the screen', () => {
    expect(answers(form, { item: '볼트', why: '모자람', to: 'dock', days: ['mon', 'tue'], rush: true, n: 0 }))
      .toBe('품목: 볼트\n까닭: 모자람\n받는 곳: 하역장\n요일: 월, 화\n급함: 예\n수량: 0');
  });

  it('leaves out what is empty and what a condition hid, and keeps a longer text apart', () => {
    expect(answers(form, { item: '', why: '하나\n둘', to: 'desk', days: [] }, ['to', 'rush'])).toBe('까닭:\n하나\n둘');
  });

  it('shows a choice of their own as it was written', () => {
    expect(answers(form, { to: '창고 뒤' }, ['rush'])).toBe('받는 곳: 창고 뒤');
  });
});
