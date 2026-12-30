import { describe, expect, it } from 'vitest';
import { applyTurnEvent, groupTurnParts, settleTurn } from '../src/utilities/turnEvents.js';
import { readableValue } from '../src/utilities/readableValue.js';
import type { Turn, TurnEvent } from '../src/types/Turn.js';

const empty = (): Turn => ({ id: 't', question: 'q', state: 'running', stages: [], parts: [] });
const run = (events: TurnEvent[], from = empty()) => events.reduce(applyTurnEvent, from);

describe('applyTurnEvent', () => {
  it('keeps the order of text and tools, and joins text only to the text just before it', () => {
    const turn = run([
      { type: 'text', delta: 'Let me ' }, { type: 'text', delta: 'look.' },
      { type: 'tool', id: 'a', name: 'find' },
      { type: 'text', delta: 'Found.' },
    ]);
    expect(turn.parts).toEqual([
      { type: 'text', text: 'Let me look.' },
      { type: 'tool', id: 'a', name: 'find', state: 'running' },
      { type: 'text', text: 'Found.' },
    ]);
  });

  it('a data event with an id takes the place of the one before it; without one it is a new part', () => {
    const turn = run([
      { type: 'data', id: 'card', kind: 'undo', data: 'waiting' },
      { type: 'text', delta: 'Done.' },
      { type: 'data', id: 'card', kind: 'undo', data: 'applied' },
      { type: 'data', kind: 'undo', data: 1 }, { type: 'data', kind: 'undo', data: 1 },
    ]);
    expect(turn.parts).toEqual([
      { type: 'data', id: 'card', kind: 'undo', data: 'applied' },
      { type: 'text', text: 'Done.' },
      { type: 'data', kind: 'undo', data: 1 }, { type: 'data', kind: 'undo', data: 1 },
    ]);
  });

  it('a tool event with the same id changes only what it carries', () => {
    const turn = run([
      { type: 'tool', id: 'a', name: 'find', label: 'Find it', input: { q: 1 } },
      { type: 'tool', id: 'b', name: 'read' },
      { type: 'tool', id: 'a', state: 'done', output: 0, label: undefined },
    ]);
    expect(turn.parts).toEqual([
      { type: 'tool', id: 'a', name: 'find', label: 'Find it', state: 'done', input: { q: 1 }, output: 0 },
      { type: 'tool', id: 'b', name: 'read', state: 'running' },
    ]);
  });

  it('does not change the turn it was given', () => {
    const before = run([{ type: 'text', delta: 'a' }, { type: 'tool', id: 'x', name: 'n' }]);
    const copy = structuredClone(before);
    run([{ type: 'tool', id: 'x', state: 'done' }, { type: 'text', delta: 'b' }, { type: 'end', state: 'completed' }], before);
    expect(before).toEqual(copy);
  });

  it('a thought is over when something else begins, told or not', () => {
    const turn = run([{ type: 'reasoning', id: 'r', delta: 'Hm' }, { type: 'reasoning', id: 'r', delta: '.' }, { type: 'text', delta: 'Yes' }]);
    expect(turn.parts[0]).toEqual({ type: 'reasoning', id: 'r', text: 'Hm.', state: 'done' });
  });

  it('an empty text delta does not split the tools around it', () => {
    const turn = run([{ type: 'tool', id: 'a', name: 'n' }, { type: 'text', delta: '' }, { type: 'tool', id: 'b', name: 'n' }]);
    expect(groupTurnParts(turn.parts)).toHaveLength(1);
  });

  it('what was still running when the turn ends has stopped, and an open question is closed — never answered', () => {
    const turn = run([
      { type: 'tool', id: 'a', name: 'n' }, { type: 'ask', id: 'q', prompt: 'Send it?', choices: [{ key: 'y', label: 'Send' }] },
      { type: 'end', state: 'interrupted' },
    ]);
    expect(turn.state).toBe('interrupted');
    expect(turn.parts).toMatchObject([{ state: 'stopped' }, { state: 'closed' }]);
    expect(turn.parts[1]).not.toHaveProperty('answer');
  });

  it('events after the end are dropped; an interrupted turn goes on', () => {
    const ended = run([{ type: 'text', delta: 'a' }, { type: 'end', state: 'completed' }]);
    expect(applyTurnEvent(ended, { type: 'text', delta: 'late' })).toBe(ended);
    const cut = run([{ type: 'text', delta: 'a' }, { type: 'end', state: 'interrupted' }]);
    expect(run([{ type: 'text', delta: 'b' }], cut)).toMatchObject({ state: 'running', parts: [{ text: 'ab' }] });
  });

  it('restart empties what was built, and the last turn replaces it', () => {
    const cut = run([{ type: 'stage', name: 'plan' }, { type: 'text', delta: 'a' }, { type: 'end', state: 'failed', error: { message: 'x' } }]);
    expect(applyTurnEvent(cut, { type: 'restart' })).toEqual({ ...empty(), error: undefined });
    const whole: Turn = { ...empty(), state: 'completed', parts: [{ type: 'text', text: 'all' }] };
    expect(run([{ type: 'text', delta: 'part' }, { type: 'turn', turn: whole }])).toEqual(whole);
  });

  it('a stored turn that never finished does not open as running', () => {
    const stored: Turn = { ...empty(), state: 'stopped', parts: [{ type: 'tool', id: 'a', name: 'n', state: 'running' }] };
    expect(settleTurn(stored).parts[0]).toMatchObject({ state: 'stopped' });
    expect(settleTurn(empty())).toMatchObject({ state: 'running' });
  });

  it('a stored turn whose empty lists were left out is filled', () => {
    const { stages: _stages, parts: _parts, ...sparse } = empty();
    for (const state of ['completed', 'running'] as const) {
      expect(settleTurn({ ...sparse, state } as Turn)).toMatchObject({ state, stages: [], parts: [] });
    }
  });

  it('an event it does not know changes nothing', () => {
    const turn = empty();
    expect(applyTurnEvent(turn, { type: 'later-idea' } as unknown as TurnEvent)).toBe(turn);
  });
});

describe('groupTurnParts', () => {
  it('tools and thoughts between two texts are one group, named by its first part', () => {
    const { parts } = run([
      { type: 'text', delta: 'a' }, { type: 'tool', id: '1', name: 'n' }, { type: 'reasoning', id: '2', delta: 'x' }, { type: 'tool', id: '3', name: 'n' },
      { type: 'text', delta: 'b' }, { type: 'tool', id: '4', name: 'n' },
    ]);
    const groups = groupTurnParts(parts);
    expect(groups.map((g) => (g.type === 'steps' ? `${g.id}:${g.parts.length}` : g.type))).toEqual(['text', '1:3', 'text', '4:1']);
  });
});

describe('readableValue', () => {
  it('lays out objects and JSON text', () => {
    expect(readableValue({ a: 1 })).toBe('{\n  "a": 1\n}');
    expect(readableValue('{"a": "\\uac00 b"}')).toBe('{\n  "a": "가 b"\n}');
  });
  it('leaves text alone when laying it out would change a value', () => {
    for (const text of ['007', '1.50', 'plain', '{broken', '{"id":12345678901234567890}', '{"price":1.50}', '{"a":1,"a":2}']) {
      expect(readableValue(text)).toBe(text);
    }
  });
  it('does not throw on what JSON cannot hold', () => {
    const loop: Record<string, unknown> = {}; loop.self = loop;
    expect(readableValue(loop)).toBeTypeOf('string');
    expect(readableValue(10n)).toBe('10');
  });
});

describe('a question to the person', () => {
  const asked = (over = {}) => applyTurnEvent(
    { id: 't', question: 'q', state: 'running', stages: [], parts: [] },
    { type: 'ask', id: 'a', prompt: 'Send it?', choices: [{ key: 'yes', label: 'Yes' }], ...over });
  const part = (turn: Turn) => turn.parts[0];

  it('keeps nothing of the state it left', () => {
    let turn = applyTurnEvent(asked(), { type: 'ask', id: 'a', state: 'sending', answer: { keys: ['yes'] } });
    turn = applyTurnEvent(turn, { type: 'ask', id: 'a', state: 'open', error: 'offline' });
    expect(part(turn)).toMatchObject({ state: 'open', error: 'offline', answer: undefined });
    turn = applyTurnEvent(turn, { type: 'ask', id: 'a', state: 'answered', answer: { keys: ['yes'] } });
    expect(part(turn)).toMatchObject({ state: 'answered', error: undefined, answer: { keys: ['yes'] } });
  });

  it('an answer that was on its way when the turn ended is not an answer', () => {
    const sending = applyTurnEvent(asked(), { type: 'ask', id: 'a', state: 'sending', answer: { keys: ['yes'] } });
    expect(part(applyTurnEvent(sending, { type: 'end', state: 'stopped' }))).not.toHaveProperty('answer');
  });
});
