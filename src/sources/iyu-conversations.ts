import type { ConversationSource } from '../types/Conversation.js';
import type { Turn, TurnEvent, TurnPart, TurnRating } from '../types/Turn.js';
import { readServerEvents } from '../utilities/serverEvents.js';

export interface IyuConversationsOptions {
  /** 경로의 앞부분 — `MapIyuAIConversations` 에 준 것 */
  baseUrl?: string;
  /** 요청을 보내는 함수. 인증 헤더를 붙이거나 앱의 클라이언트를 쓸 때 */
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
}

/** 서버가 요청을 받지 않았다 — 다시 보내도 같은 답이다. */
export class ConversationRefusal extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) {
    super(message);
    this.name = 'ConversationRefusal';
  }
}

interface WireTurn {
  id: string;
  question: string;
  readAs?: string | null;
  askedAt?: string;
  state: 'running' | 'completed' | 'stopped' | 'failed';
  text?: string | null;
  kind?: string | null;
  data?: unknown;
  outcome?: string | null;
  rating?: 'good' | 'bad' | null;
  ratingReason?: string | null;
}

/**
 * `Iyu.AI.Conversations` 서버를 `ConversationController` 에 잇습니다. 답의 구조(`data-query` · `document-query`)는 `u-thread` 가
 * 그대로 그립니다.
 *
 * @example
 * const chat = new ConversationController(iyuConversations(), (state) => { thread.turns = state.turns; });
 */
export function iyuConversations(options: IyuConversationsOptions = {}): ConversationSource {
  const base = (options.baseUrl ?? '/ai/conversations').replace(/\/+$/, '');
  const send = options.fetch ?? ((url: string, init: RequestInit) => fetch(url, init));
  const path = (...parts: string[]) => [base, ...parts.map(encodeURIComponent)].join('/');

  async function call(method: string, url: string, body?: object, signal?: AbortSignal, accept = 'application/json'): Promise<Response> {
    const response = await send(url, {
      method, signal, credentials: 'same-origin',
      headers: { Accept: accept, ...(body && { 'Content-Type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
    if (response.ok) return response;
    const problem = await response.json().catch(() => undefined) as { code?: string; title?: string; detail?: string } | undefined;
    const message = problem?.detail ?? problem?.title ?? `HTTP ${response.status}`;
    if (response.status >= 400 && response.status < 500 && response.status !== 408 && response.status !== 429) {
      throw new ConversationRefusal(message, response.status, problem?.code);
    }
    throw new Error(message);
  }

  async function* follow(conversationId: string, turnId: string, question: string, signal: AbortSignal): AsyncGenerator<TurnEvent> {
    let response: Response;
    try {
      response = await call('POST', path(conversationId, 'turns'), { id: turnId, question }, signal, 'text/event-stream');
    } catch (error) {
      if (!(error instanceof ConversationRefusal)) throw error;
      yield { type: 'end', state: 'failed', error: { code: error.code, message: error.message } };
      return;
    }
    // 마지막 턴에는 단계가 없다 — 지나온 단계를 지켜 넣는다.
    const stages: Turn['stages'] = [];
    for await (const { event, data } of readServerEvents(response, signal)) {
      if (event === 'stage') {
        const { name, detail } = JSON.parse(data) as { name: string; detail?: string | number | null };
        const stage = { name, detail: detail == null ? undefined : String(detail) };
        stages.push(stage);
        yield { type: 'stage', ...stage };
      } else if (event === 'delta') {
        yield { type: 'text', delta: (JSON.parse(data) as { text: string }).text };
      } else if (event === 'answer' || event === 'error') {
        yield { type: 'turn', turn: { ...turnOf(JSON.parse(data) as WireTurn), stages } };
        return;
      }
    }
  }

  return {
    async list({ search, loaded }, signal) {
      const query = new URLSearchParams({ skip: String(loaded), ...(search && { search }) });
      const { items, more } = await (await call('GET', `${base}/?${query}`, undefined, signal)).json() as
        { items: { id: string; title: string; lastAskedAt?: string }[]; more: boolean };
      return { items: items.map(({ id, title, lastAskedAt }) => ({ id, title, updatedAt: lastAskedAt })), cursor: more ? 'more' : undefined };
    },
    async remove(id) {
      await call('DELETE', path(id));
    },
    async open(id, signal) {
      const { title, turns } = await (await call('GET', path(id), undefined, signal)).json() as { title?: string; turns: WireTurn[] };
      return { title, turns: turns.map(turnOf) };
    },
    ask: ({ conversationId, turnId, question }, signal) => follow(conversationId, turnId, question, signal),
    /** 같은 요청을 다시 보내면 처음부터 다시 온다. */
    async *resume(conversationId, turn, signal) {
      let first = true;
      for await (const event of follow(conversationId, turn.id, turn.question, signal)) {
        if (first && event.type !== 'turn' && event.type !== 'end') yield { type: 'restart' };
        first = false;
        yield event;
      }
    },
    async stop(conversationId, turnId) {
      await call('POST', path(conversationId, 'turns', turnId, 'stop'));
    },
    async rate(conversationId, turnId, rating) {
      const url = path(conversationId, 'turns', turnId, 'rating');
      await (rating ? call('PUT', url, { rating: rating.value, reason: rating.reason }) : call('DELETE', url));
    },
  };
}

function turnOf(wire: WireTurn): Turn {
  const parts: TurnPart[] = [];
  const failed = wire.state === 'failed';
  if (wire.text) parts.push({ type: 'text', text: wire.text });
  if (wire.kind && wire.data != null) parts.push({ type: 'data', kind: wire.kind, data: wire.data });
  const rating: TurnRating | undefined = wire.rating ? { value: wire.rating, reason: wire.ratingReason ?? undefined } : undefined;
  return {
    id: wire.id, question: wire.question, readAs: wire.readAs ?? undefined, askedAt: wire.askedAt, state: wire.state, stages: [], parts, rating,
    // 서버는 까닭을 코드로만 말한다 — 화면이 이미 «답하지 못했습니다» 를 말하므로 코드를 글로 보이지 않는다.
    ...(failed && { error: { code: wire.outcome ?? undefined, message: '' } }),
  };
}
