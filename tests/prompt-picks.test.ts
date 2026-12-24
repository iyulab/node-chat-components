import { describe, it, expect } from 'vitest';
import { defaultSearchMatch } from '@iyulab/components/utilities/search';
import { moveWithEdit, readPicks, readQuery } from '../src/utilities/promptPicks.js';
import type { PromptPick, PromptPicker } from '../src/types/PromptPicker.js';

const people: PromptPicker = {
  sign: '@',
  items: [
    { key: 'mina', name: '이민아', aliases: ['mina'] },
    { key: 'kim', name: '김', aliases: ['kim'] },
    { key: 'kimc', name: '김철수', aliases: ['kimc'] },
    { key: 'jun', name: '박준', aliases: ['jun'] },
    { key: 'jun2', name: '박준', aliases: ['jun2'] },
  ],
};
const commands: PromptPicker = { sign: '/', at: 'start', items: [{ key: 'task', name: 'task' }, { key: 'find', name: 'find' }] };
const pickers = [people, commands];

/** `|` is the caret. */
const query = (marked: string) => {
  const caret = marked.indexOf('|');
  return readQuery(marked.replace('|', ''), caret, pickers, defaultSearchMatch);
};
const keys = (text: string, chosen: PromptPick[] = []) => readPicks(text, pickers, chosen).map((pick) => pick.key);

describe('when the list stands — read at the caret', () => {
  it.each([
    ['@|', ''],
    ['안녕 @이민|', '이민'],
    ['안녕 @이민| 뒤의 글', '이민'],
    ['(@이|', '이'],
    ['"@이|', '이'],
    ['“@이|', '이'],
    ['첫 줄\n@이|', '이'],
    ['/|', ''],
    ['/ta|', 'ta'],
  ])('%s → «%s»', (marked, word) => expect(query(marked)?.query).toBe(word));

  it.each([
    ['안녕 @이민아 |', 'a space ends the word'],
    ['a@b|', 'a mail address'],
    ['@이민아|', 'the name is complete — the next Enter sends'],
    ['@jun2|', 'a complete alias'],
    ['@이민아에게|', 'a particle after a name'],
    ['@박준에게|', 'a particle after a name two people share'],
    ['/task|', 'a complete command'],
    ['/etc|', 'no such command — it is text'],
    ['/etc/hosts|', 'a path'],
    ['/3|', 'a number'],
    ['see /ta|', 'commands open at the very start only'],
  ])('%s — no list (%s)', (marked) => expect(query(marked)).toBeUndefined());

  it('says there is no match for an unknown name', () => expect(query('@없는|')?.items).toEqual([]));
  it('stays open for a name two people share, and for one that starts a longer name', () => {
    expect(query('@박준|')?.items.map((i) => i.key)).toEqual(['jun', 'jun2']);
    expect(query('@김|')?.items.map((i) => i.key)).toEqual(['kim', 'kimc']);
  });
  it('puts the exact name first, then names that start so', () => {
    const items = [{ key: 'c', name: '새김' }, { key: 'b', name: '김철수' }, { key: 'a', name: '김' }];
    expect(readQuery('@김', 2, [{ sign: '@', items }], defaultSearchMatch)?.items.map((i) => i.key)).toEqual(['a', 'b', 'c']);
  });
});

describe('who a sent text calls', () => {
  it.each([
    ['@이민아님 보셨나요? @김철수가 물었습니다', ['mina', 'kimc']],
    ['@jun2와', ['jun2']],
    ['@Jun2, @KIM.', ['jun2', 'kim']],
    ['@minato', []],
    ['@mina.lee', []],
    ['@박준', []],
    ['a@mina', []],
    ['"@이민아가 말한 것"', ['mina']],
    ['/task x', ['task']],
    ['/tasks x', []],
    ['/etc/hosts', []],
    ['see /task', []],
  ])('%s → %j', (text, expected) => expect(keys(text)).toEqual(expected));

  const jun2 = (start: number): PromptPick => ({ sign: '@', key: 'jun2', name: '박준', start, end: start + 3 });
  it('a chosen one of two people with the same name', () => expect(keys('@박준에게', [jun2(0)])).toEqual(['jun2']));
  it('a chosen name that was changed no longer counts', () => expect(keys('@박진에게', [jun2(0)])).toEqual([]));
  it('a longer name written over a chosen one wins', () => {
    expect(keys('@김철수', [{ sign: '@', key: 'kim', name: '김', start: 0, end: 2 }])).toEqual(['kimc']);
  });
  it('gives the place of each, sign included', () => {
    const text = '네, @이민아님';
    const [pick] = readPicks(text, pickers);
    expect(text.slice(pick.start, pick.end)).toBe('@이민아');
  });
});

describe('places follow an edit', () => {
  const two = [{ start: 0, end: 3, key: 'jun' }, { start: 4, end: 7, key: 'jun2' }];
  it('text put in front moves them', () => {
    expect(moveWithEdit(two, '@박준 @박준', '네 @박준 @박준', 2).map((r) => r.start)).toEqual([2, 6]);
  });
  it('deleting the first of two equal names keeps the second one', () => {
    expect(moveWithEdit(two, '@박준 @박준 x', '@박준 x', 0)).toEqual([{ start: 0, end: 3, key: 'jun2' }]);
  });
  it('deleting the second keeps the first', () => {
    expect(moveWithEdit(two, '@박준 @박준 x', '@박준 x', 4)).toEqual([two[0]]);
  });
  it('an edit inside a name drops it', () => {
    expect(moveWithEdit(two, '@박준 @박준', '@박X준 @박준', 3).map((r) => r.key)).toEqual(['jun2']);
  });
});
