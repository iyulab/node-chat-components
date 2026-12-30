import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConversationController } from '../src/utilities/ConversationController.js';
import type { ConversationSource } from '../src/types/Conversation.js';
import type { Turn, TurnEvent } from '../src/types/Turn.js';

const text = (delta: string): TurnEvent => ({ type: 'text', delta });
const done: TurnEvent = { type: 'end', state: 'completed' };
async function* stream(...events: (TurnEvent | Error)[]): AsyncGenerator<TurnEvent> {
  for (const event of events) {
    if (event instanceof Error) throw event;
    yield event;
  }
}
/** A source that says nothing more, and does not look at its signal. */
async function* silent(...events: TurnEvent[]): AsyncGenerator<TurnEvent> {
  yield* events;
  await new Promise(() => {});
}
const source = (over: Partial<ConversationSource> = {}): ConversationSource => ({
  open: async () => ({ turns: [] }),
  ask: () => stream(text('Hi'), done),
  ...over,
});
const stored = (over: Partial<Turn> = {}): Turn => ({ id: 's', question: 'q', state: 'completed', stages: [], parts: [], ...over });
const words = (chat: ConversationController, at = -1) => chat.state.turns.at(at)?.parts.map((p) => (p.type === 'text' ? p.text : p.type)).join('|');

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });
const settle = (ms = 0) => vi.advanceTimersByTimeAsync(ms);

describe('ConversationController', () => {
  it('asks, builds the answer, and is ready for the next question', async () => {
    const ask = vi.fn(() => stream(text('He'), text('llo'), done));
    const seen: boolean[] = [];
    const chat = new ConversationController(source({ ask }), (s) => seen.push(s.answering));
    expect(chat.ask('q', { picks: [] })).toBe(true);
    expect(chat.state).toMatchObject({ answering: true, turns: [{ question: 'q', state: 'running' }] });
    await settle();
    expect(words(chat)).toBe('Hello');
    expect(chat.state).toMatchObject({ answering: false, turns: [{ state: 'completed' }] });
    expect(ask).toHaveBeenCalledWith({ conversationId: chat.state.id, turnId: chat.state.turns[0].id, question: 'q', picks: [] }, expect.any(AbortSignal));
    expect(seen.at(-1)).toBe(false);
  });

  it('takes one question at a time', async () => {
    const chat = new ConversationController(source({ ask: () => silent(text('a')) }));
    chat.ask('one');
    expect(chat.ask('two')).toBe(false);
    expect(chat.state.turns).toHaveLength(1);
  });

  it('a stream that ends without its last event was cut off, and says why when it knows', async () => {
    const chat = new ConversationController(source({ ask: () => stream(text('a'), new Error('network')) }));
    chat.ask('q');
    await settle();
    expect(chat.state.turns[0]).toMatchObject({ state: 'interrupted', error: { message: 'network' } });
    expect(chat.state.answering).toBe(false);
  });

  it('goes on after a cut when the source can resume', async () => {
    const resume = vi.fn(() => stream({ type: 'restart' }, text('whole'), done));
    const chat = new ConversationController(source({ ask: () => stream(text('wh')), resume }));
    chat.ask('q');
    await settle();
    expect(chat.state).toMatchObject({ answering: true, turns: [{ state: 'running' }] });
    await settle(500);
    expect(words(chat)).toBe('whole');
    expect(chat.state.turns[0].state).toBe('completed');
    expect(resume).toHaveBeenCalledTimes(1);
  });

  it('gives up resuming after three tries', async () => {
    const resume = vi.fn(() => stream(new Error('down')));
    const chat = new ConversationController(source({ ask: () => stream(text('a')), resume }));
    chat.ask('q');
    await settle(60_000);
    expect(resume).toHaveBeenCalledTimes(3);
    expect(chat.state.turns[0]).toMatchObject({ state: 'interrupted', error: { message: 'down' } });
  });

  it('stops at once when the source has no stop, even if it ignores the signal', async () => {
    const chat = new ConversationController(source({ ask: () => silent({ type: 'tool', id: 't', name: 'n' }) }));
    chat.ask('q');
    await settle();
    await chat.stop();
    expect(chat.state).toMatchObject({ answering: false, turns: [{ state: 'stopped', parts: [{ state: 'stopped' }] }] });
    expect(chat.ask('next')).toBe(true);
  });

  it('with a stop, the last word is the source’s', async () => {
    let end!: () => void;
    const chat = new ConversationController(source({
      ask: async function* () { yield text('a'); await new Promise<void>((r) => { end = r; }); yield { type: 'turn', turn: stored({ state: 'stopped', parts: [{ type: 'text', text: 'a, kept' }] }) }; },
      stop: async () => { end(); },
    }));
    chat.ask('q');
    await settle();
    const id = chat.state.turns[0].id;
    await chat.stop();
    expect(words(chat)).toBe('a, kept');
    expect(chat.state.turns[0]).toMatchObject({ id, state: 'stopped' });
  });

  it('a stop that fails or is never confirmed still stops', async () => {
    for (const stop of [async () => { throw new Error('no'); }, async () => {}, () => new Promise<void>(() => {})]) {
      const chat = new ConversationController(source({ ask: () => silent(text('a')), stop }));
      chat.ask('q');
      await settle();
      const stopping = chat.stop();
      await settle(6_000);
      await stopping;
      expect(chat.state).toMatchObject({ answering: false, turns: [{ state: 'stopped' }] });
    }
  });

  it('opening another conversation lets go of the answer, and the slower of two opens does not win', async () => {
    let signal!: AbortSignal;
    const waits: Record<string, number> = { slow: 100, fast: 10 };
    const chat = new ConversationController(source({
      ask: (_, s) => { signal = s; return silent(text('a')); },
      open: async (id) => { await new Promise((r) => setTimeout(r, waits[id])); return { title: id, turns: [stored()] }; },
    }));
    chat.ask('q');
    await settle();
    void chat.open('slow');
    void chat.open('fast');
    expect(signal.aborted).toBe(true);
    expect(chat.state).toMatchObject({ id: 'fast', status: 'opening', turns: [] });
    expect(chat.ask('too soon')).toBe(false);
    await settle(200);
    expect(chat.state).toMatchObject({ title: 'fast', status: 'ready', answering: false });
  });

  it('a stored answer still being written goes on; without resume it is shown as cut off', async () => {
    const open = async () => ({ turns: [stored({ state: 'running', parts: [{ type: 'text', text: 'a' }] })] });
    const chat = new ConversationController(source({ open, resume: () => stream(text('b'), done) }));
    await chat.open('c');
    expect(chat.state.answering).toBe(true);
    await settle();
    expect(words(chat)).toBe('ab');
    const other = new ConversationController(source({ open }));
    await other.open('c');
    expect(other.state).toMatchObject({ answering: false, turns: [{ state: 'interrupted' }] });
  });

  it('says so when a conversation cannot be opened', async () => {
    const error = new Error('gone');
    const chat = new ConversationController(source({ open: async () => { throw error; } }));
    await chat.open('c');
    expect(chat.state).toMatchObject({ id: 'c', status: 'failed', error });
  });

  it('asks the same question again as a new turn', async () => {
    const chat = new ConversationController(source());
    chat.ask('q');
    await settle();
    expect(chat.retry(chat.state.turns[0].id)).toBe(true);
    await settle();
    expect(chat.state.turns.map((t) => t.question)).toEqual(['q', 'q']);
    expect(new Set(chat.state.turns.map((t) => t.id)).size).toBe(2);
    expect(chat.retry('unknown')).toBe(false);
  });

  it('makes ids where crypto.randomUUID does not exist', () => {
    vi.stubGlobal('crypto', { getRandomValues: (b: Uint8Array) => b.fill(7) });
    expect(new ConversationController(source()).state.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    vi.unstubAllGlobals();
  });

  it('rates at once, sends in order, and takes back what the source did not accept', async () => {
    const sent: unknown[] = [];
    let accept = true;
    const rate = vi.fn(async (_c: string, _t: string, rating: unknown) => { await new Promise((r) => setTimeout(r, sent.length ? 0 : 50)); sent.push(rating); if (!accept) throw new Error('no'); });
    const chat = new ConversationController(source({ open: async () => ({ turns: [stored()] }), rate }));
    await chat.open('c');
    expect(chat.canRate).toBe(true);
    const first = chat.rate('s', { value: 'bad' });
    const second = chat.rate('s', { value: 'bad', reason: 'late' });
    expect(chat.state.turns[0].rating).toEqual({ value: 'bad', reason: 'late' });
    await settle(100);
    expect(await Promise.all([first, second])).toEqual([true, true]);
    expect(sent).toEqual([{ value: 'bad' }, { value: 'bad', reason: 'late' }]);
    accept = false;
    const third = chat.rate('s', null);
    expect(chat.state.turns[0].rating).toBeUndefined();
    await settle(100);
    expect(await third).toBe(false);
    expect(chat.state.turns[0].rating).toEqual({ value: 'bad', reason: 'late' });
    // 둘 다 받지 않았으면 첫째가 아니라 마지막으로 받은 것으로 돌아간다.
    const both = [chat.rate('s', { value: 'good' }), chat.rate('s', { value: 'bad', reason: 'other' })];
    await settle(100);
    expect(await Promise.all(both)).toEqual([false, false]);
    expect(chat.state.turns[0].rating).toEqual({ value: 'bad', reason: 'late' });
  });

  it('has no rating without a source that takes one', async () => {
    const chat = new ConversationController(source({ open: async () => ({ turns: [stored()] }) }));
    await chat.open('c');
    expect(chat.canRate).toBe(false);
    expect(await chat.rate('s', { value: 'good' })).toBe(false);
    expect(chat.state.turns[0].rating).toBeUndefined();
  });
});
