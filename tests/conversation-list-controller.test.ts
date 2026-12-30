import { describe, expect, it, vi } from 'vitest';
import { ConversationController } from '../src/utilities/ConversationController.js';
import { ConversationListController } from '../src/utilities/ConversationListController.js';
import type { ConversationPage, ConversationSource } from '../src/types/Conversation.js';
import type { AskPart, TurnEvent } from '../src/types/Turn.js';

const item = (id: string, title = id) => ({ id, title });
const page = (ids: string, cursor?: string): ConversationPage => ({ items: [...ids].map((id) => item(id)), cursor });
const source = (over: Partial<ConversationSource> = {}): ConversationSource => ({
  open: async () => ({ turns: [] }), async *ask() { /* nothing */ }, list: async () => page('abc'), ...over,
});
const ids = (list: ConversationListController) => list.state.items.map((i) => i.id).join('');
const later = <T>() => { let resolve!: (v: T) => void, reject!: (e: unknown) => void; const promise = new Promise<T>((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };

describe('ConversationListController', () => {
  it('reads page after page, telling the source what is held', async () => {
    const list = vi.fn().mockResolvedValueOnce(page('ab', 'x')).mockResolvedValueOnce(page('bc'));
    const c = new ConversationListController(source({ list }));
    expect(c.state.status).toBe('loading');
    await c.load();
    expect(c.state).toMatchObject({ status: 'ready', more: true });
    c.touch(item('new'));
    await c.more();
    expect(list.mock.calls[1][0]).toMatchObject({ cursor: 'x', loaded: 3 });
    expect(c.state.items.map((i) => i.id)).toEqual(['new', 'a', 'b', 'c']);
    expect(c.state.more).toBe(false);
  });

  it('shows the last search, whichever answer comes first', async () => {
    const slow = later<ConversationPage>();
    const c = new ConversationListController(source({ list: ({ search }) => (search === 'one' ? slow.promise : Promise.resolve(page('z'))) }));
    const first = c.load('one');
    await c.load('two');
    slow.resolve(page('abc'));
    await first;
    expect(ids(c)).toBe('z');
    expect(c.state.search).toBe('two');
  });

  it('tells a list that cannot be read from older ones that cannot', async () => {
    const list = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce(page('ab', 'x')).mockRejectedValueOnce(new Error('down'));
    const c = new ConversationListController(source({ list }));
    await c.load();
    expect(c.state.status).toBe('failed');
    await c.load();
    await c.more();
    expect(c.state).toMatchObject({ status: 'ready', refused: 'more', more: true, loadingMore: false });
    expect(ids(c)).toBe('ab');
  });

  it('a new name and a deletion show at once and are taken back when refused', async () => {
    const c = new ConversationListController(source({ rename: async () => { throw new Error(); }, remove: async () => { throw new Error(); } }));
    await c.load();
    const renaming = c.rename('b', ' New ');
    expect(c.state.items[1].title).toBe('New');
    expect(await renaming).toBe(false);
    expect(c.state).toMatchObject({ refused: 'rename', items: [item('a'), item('b'), item('c')] });
    const removing = c.remove('b');
    expect(ids(c)).toBe('ac');
    expect(await removing).toBe(false);
    expect(ids(c)).toBe('abc');
    expect(c.state.refused).toBe('remove');
  });

  it('a deleted conversation does not come back with a page that was read before', async () => {
    const slow = later<ConversationPage>();
    const list = vi.fn().mockResolvedValueOnce(page('abc')).mockReturnValueOnce(slow.promise);
    const c = new ConversationListController(source({ list, remove: async () => {} }));
    await c.load();
    const refreshing = c.refresh();
    await c.remove('b');
    slow.resolve(page('abc'));
    await refreshing;
    expect(ids(c)).toBe('ac');
  });

  it('refreshing takes new titles and keeps the older pages and where to go on', async () => {
    const list = vi.fn().mockResolvedValueOnce(page('ab', '2')).mockResolvedValueOnce(page('cd', '4'))
      .mockResolvedValueOnce({ items: [item('n', 'Named'), item('a')], cursor: '2' }).mockResolvedValueOnce(page('e'));
    const c = new ConversationListController(source({ list }));
    await c.load();
    await c.more();
    await c.refresh();
    expect(ids(c)).toBe('nabcd');
    expect(c.state.items[0].title).toBe('Named');
    await c.more();
    expect(list.mock.calls[3][0]).toMatchObject({ cursor: '4', loaded: 5 });
  });

  it('while searching, a conversation that is not among the results is not added', async () => {
    const c = new ConversationListController(source());
    await c.load('x');
    c.touch(item('new'));
    expect(ids(c)).toBe('abc');
    c.touch(item('b', 'question'));
    expect(c.state.items.map((i) => i.title)).toEqual(['b', 'a', 'c']);
  });
});

describe('answering a question of the source', () => {
  const open = (over: Partial<ConversationSource>) => {
    const said = later<TurnEvent>();
    const chat = new ConversationController(source({
      async *ask() { yield { type: 'ask', id: 'a', prompt: 'Send?', choices: [{ key: 'yes', label: 'Yes' }] }; yield await said.promise; await new Promise(() => {}); }, ...over,
    }));
    chat.ask('q');
    const part = () => chat.state.turns[0].parts[0] as AskPart;
    return { chat, part, said, turn: chat.state.turns[0].id, ready: () => vi.waitFor(() => expect(part()?.state).toBe('open')) };
  };

  it('is answered when the source says so, not when it was sent', async () => {
    const answer = vi.fn(async () => {});
    const { chat, part, said, turn, ready } = open({ answer });
    await ready();
    const sent = chat.answer(turn, 'a', { keys: ['yes'] });
    expect(part()).toMatchObject({ state: 'sending', answer: { keys: ['yes'] } });
    expect(await chat.answer(turn, 'a', { keys: [] })).toBe(false);
    expect(await sent).toBe(true);
    expect(part().state).toBe('sending');
    expect(answer).toHaveBeenCalledOnce();
    said.resolve({ type: 'ask', id: 'a', state: 'answered', note: 'ok' });
    await vi.waitFor(() => expect(part()).toMatchObject({ state: 'answered', answer: { keys: ['yes'] }, note: 'ok' }));
  });

  it('opens again when the answer was refused or cannot be sent', async () => {
    for (const over of [{ answer: async () => { throw new Error('offline'); } }, {}]) {
      const { chat, part, turn, ready } = open(over);
      await ready();
      expect(await chat.answer(turn, 'a', { keys: ['yes'] })).toBe(false);
      expect(part()).toMatchObject({ state: 'open', answer: undefined, error: expect.any(String) });
    }
  });
});
