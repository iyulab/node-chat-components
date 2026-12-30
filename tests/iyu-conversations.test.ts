import { describe, expect, it, vi } from 'vitest';
import { ConversationController } from '../src/utilities/ConversationController.js';
import { ConversationRefusal, iyuConversations } from '../src/sources/iyu-conversations.js';
import type { TurnEvent } from '../src/types/Turn.js';

const wire = (over: object = {}) => ({ id: 't', question: 'q', readAs: null, askedAt: '2026-12-01T00:00:00Z', state: 'completed', text: 'Hi', kind: null, data: null, outcome: 'answered', rating: null, ratingReason: null, ...over });
const events = (...list: [string, unknown][]) => new Response(list.map(([name, data]) => `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`).join(''), { headers: { 'Content-Type': 'text/event-stream' } });
const problem = (status: number, code: string) => new Response(JSON.stringify({ title: 'No', detail: 'Not now', code }), { status });
const answering = (...responses: (Response | Error)[]) => vi.fn(async (_url: string, _init: RequestInit) => {
  const next = responses.shift()!;
  if (next instanceof Error) throw next;
  return next;
});
const collect = async (stream: AsyncIterable<TurnEvent>) => { const out: TurnEvent[] = []; for await (const e of stream) out.push(e); return out; };
const request = { conversationId: 'c', turnId: 't', question: 'q' };
const signal = new AbortController().signal;

describe('iyuConversations', () => {
  it('opens a conversation, with its structured answers and ratings', async () => {
    const fetch = answering(new Response(JSON.stringify({ id: 'c', title: 'Sales', turns: [wire({ kind: 'data-query', data: { rows: [] }, readAs: 'q2', rating: 'bad', ratingReason: 'late' }), wire({ state: 'failed', text: '', outcome: 'timed_out' })] })));
    const { title, turns } = await iyuConversations({ baseUrl: '/api/chat/', fetch }).open('a/b', signal);
    expect(fetch.mock.calls[0][0]).toBe('/api/chat/a%2Fb');
    expect(title).toBe('Sales');
    expect(turns[0]).toMatchObject({ readAs: 'q2', state: 'completed', rating: { value: 'bad', reason: 'late' }, parts: [{ type: 'text', text: 'Hi' }, { type: 'data', kind: 'data-query' }] });
    expect(turns[1]).toMatchObject({ state: 'failed', parts: [], error: { code: 'timed_out' } });
  });

  it('asks, and keeps the stages in the final turn', async () => {
    const fetch = answering(events(['stage', { name: 'run', detail: 48 }], ['delta', { text: 'H' }], ['answer', wire()]));
    const got = await collect(iyuConversations({ fetch }).ask(request, signal));
    expect(fetch.mock.calls[0]).toEqual(['/ai/conversations/c/turns', expect.objectContaining({ method: 'POST', body: '{"id":"t","question":"q"}' })]);
    expect(got.map((e) => e.type)).toEqual(['stage', 'text', 'turn']);
    expect(got[2]).toMatchObject({ turn: { stages: [{ name: 'run', detail: '48' }], state: 'completed' } });
    expect(got[0]).toEqual({ type: 'stage', name: 'run', detail: '48' });
  });

  it('is an ended answer when the server refuses, and a cut one when it cannot be reached', async () => {
    expect(await collect(iyuConversations({ fetch: answering(problem(409, 'turn_running')) }).ask(request, signal)))
      .toEqual([{ type: 'end', state: 'failed', error: { code: 'turn_running', message: 'Not now' } }]);
    await expect(collect(iyuConversations({ fetch: answering(problem(503, 'x')) }).ask(request, signal))).rejects.toThrow('Not now');
    await expect(collect(iyuConversations({ fetch: answering(new TypeError('offline')) }).ask(request, signal))).rejects.toThrow('offline');
  });

  it('joins a cut answer from its beginning, without doubling the text', async () => {
    vi.useFakeTimers();
    try {
      const fetch = answering(events(['stage', { name: 'a' }], ['delta', { text: 'Hel' }]), events(['stage', { name: 'a' }], ['delta', { text: 'Hello' }], ['answer', wire({ text: 'Hello' })]));
      const seen = new Set<string>();
      const chat = new ConversationController(iyuConversations({ fetch }), (s) => seen.add((s.turns[0]?.parts ?? []).map((p) => (p.type === 'text' ? p.text : '')).join()));
      chat.ask('q');
      await vi.advanceTimersByTimeAsync(1000);
      expect(fetch).toHaveBeenCalledTimes(2);
      expect(fetch.mock.calls[1][1].body).toBe(fetch.mock.calls[0][1].body);
      expect([...seen]).toEqual(['', 'Hel', 'Hello']);
      expect(chat.state.turns[0]).toMatchObject({ state: 'completed', stages: [{ name: 'a' }] });
    } finally { vi.useRealTimers(); }
  });

  it('stops, rates and clears a rating', async () => {
    const ok = () => new Response(null, { status: 204 });
    const fetch = answering(ok(), ok(), ok(), problem(400, 'reason_too_long'));
    const source = iyuConversations({ fetch });
    await source.stop!('c', 't');
    await source.rate!('c', 't', { value: 'bad', reason: 'late' });
    await source.rate!('c', 't', null);
    expect(fetch.mock.calls.map(([url, init]) => `${init.method} ${url} ${init.body ?? ''}`)).toEqual([
      'POST /ai/conversations/c/turns/t/stop ', 'PUT /ai/conversations/c/turns/t/rating {"rating":"bad","reason":"late"}', 'DELETE /ai/conversations/c/turns/t/rating ',
    ]);
    await expect(source.rate!('c', 't', { value: 'good' })).rejects.toBeInstanceOf(ConversationRefusal);
  });

  it('lists by what is already held, searches, and deletes', async () => {
    const page = (more: boolean) => new Response(JSON.stringify({ items: [{ id: 'c', title: 'Sales', lastAskedAt: '2026-12-01T00:00:00Z' }], more }));
    const fetch = answering(page(true), page(false), new Response(null, { status: 204 }));
    const source = iyuConversations({ fetch });
    expect(await source.list!({ loaded: 0 }, signal)).toEqual({ items: [{ id: 'c', title: 'Sales', updatedAt: '2026-12-01T00:00:00Z' }], cursor: expect.any(String) });
    expect((await source.list!({ loaded: 30, search: 'a&b', cursor: 'more' }, signal)).cursor).toBeUndefined();
    await source.remove!('c');
    expect(fetch.mock.calls.map(([url, init]) => `${init.method} ${url}`)).toEqual([
      'GET /ai/conversations/?skip=0', 'GET /ai/conversations/?skip=30&search=a%26b', 'DELETE /ai/conversations/c',
    ]);
    expect(source.rename).toBeUndefined();
  });
});
