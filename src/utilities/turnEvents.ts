import type { AskPart, DataPart, ReasoningPart, ToolPart, Turn, TurnEvent, TurnPart } from '../types/Turn.js';

/**
 * 턴에 사건 하나를 더한 새 턴을 돌려줍니다. 순수 함수라 화면 없이도 같은 규칙으로 쌓습니다. 바뀐 조각만 새 객체이고
 * 받은 턴은 고치지 않습니다.
 *
 * 끝난 턴에 늦게 온 사건은 버립니다(같은 턴이 돌아옵니다). `restart` · `turn` 은 언제나 받고, 끊긴 턴
 * (`interrupted`)은 이어진 사건을 받아 다시 `running` 이 됩니다.
 *
 * @example
 * for await (const event of events) turn = applyTurnEvent(turn, event);
 * if (turn.state === 'running') turn = applyTurnEvent(turn, { type: 'end', state: 'interrupted' });
 */
export function applyTurnEvent(turn: Turn, event: TurnEvent): Turn {
  if (event.type === 'turn') return settleTurn(event.turn);
  if (event.type === 'restart') return { ...turn, state: 'running', stages: [], parts: [], error: undefined };
  if (turn.state !== 'running' && turn.state !== 'interrupted') return turn;

  switch (event.type) {
    case 'end':
      return settleTurn({ ...turn, state: event.state, error: event.error });
    case 'stage':
      return { ...turn, state: 'running', stages: [...turn.stages, { name: event.name, ...defined({ detail: event.detail }) }] };
    case 'text': {
      const last = turn.parts.at(-1);
      if (last?.type === 'text') return withParts(turn, [...turn.parts.slice(0, -1), { ...last, text: last.text + event.delta }]);
      // 빈 조각은 새 글을 열지 않는다 — 도구 묶음이 둘로 갈린다.
      return event.delta ? opened(turn, { type: 'text', text: event.delta }) : withParts(turn, turn.parts);
    }
    case 'reasoning': {
      const { id, delta = '', done, startedAt, endedAt } = event;
      const times = defined({ startedAt, endedAt });
      const state = done ? 'done' : 'running';
      return merged<ReasoningPart>(turn, 'reasoning', id,
        (part) => ({ ...part, ...times, text: part.text + delta, state }),
        () => ({ type: 'reasoning', id, text: delta, state, ...times }));
    }
    case 'tool': {
      const { id, name, label, state, input, output, error, startedAt, endedAt } = event;
      const change = defined({ name, label, state, input, output, error, startedAt, endedAt });
      return merged<ToolPart>(turn, 'tool', id,
        (part) => ({ ...part, ...change }),
        () => ({ type: 'tool', id, name: '', state: 'running', ...change }));
    }
    case 'ask': {
      const { id, prompt, description, detail, toolId, choices, multiple, freeText, state, answer, note, error } = event;
      const change = defined({ prompt, description, detail, toolId, choices, multiple, freeText, state, answer, note, error });
      return merged<AskPart>(turn, 'ask', id,
        // 상태가 바뀌면 앞 상태의 것은 남지 않는다 — 다시 열린 물음에 고른 답이, 답한 물음에 실패한 까닭이.
        (part) => ({ ...part, ...(state && { error: undefined }), ...(state === 'open' && { answer: undefined }), ...change }),
        () => ({ type: 'ask', id, prompt: '', choices: [], state: 'open', ...change }));
    }
    case 'data': {
      const { id, kind, data } = event;
      return id === undefined ? opened(turn, { type: 'data', kind, data })
        : merged<DataPart & { id: string }>(turn, 'data', id, () => ({ type: 'data', id, kind, data }), () => ({ type: 'data', id, kind, data }));
    }
    default:
      return turn;
  }
}

/**
 * 끝난 턴에 «하는 중» 으로 남은 조각을 닫습니다 — 도구와 추론은 `stopped`, 열린 물음은 `closed`. 저장된 턴을 열 때 쓰고,
 * `applyTurnEvent` 도 마지막 사건에서 이것을 지납니다. 물음을 답한 것으로 바꾸는 일은 없습니다. 서버가 빈 목록을 빼고 보낸
 * 턴은 `stages` · `parts` 를 채워 돌려줍니다 — 한 턴 때문에 대화 전체가 그려지지 않는 일이 없게.
 */
export function settleTurn(turn: Turn): Turn {
  if (!turn.stages || !turn.parts) turn = { ...turn, stages: turn.stages ?? [], parts: turn.parts ?? [] };
  if (turn.state === 'running') return turn;
  return {
    ...turn,
    parts: turn.parts.map((part): TurnPart => {
      if ((part.type === 'tool' || part.type === 'reasoning') && part.state === 'running') return { ...part, state: 'stopped' };
      if (part.type === 'ask' && (part.state === 'open' || part.state === 'sending')) {
        const { answer: _answer, error: _error, ...asked } = part;
        return { ...asked, state: 'closed' };
      }
      return part;
    }),
  };
}

/** 이어진 도구와 추론의 묶음 — `u-tool-group` 의 `parts` 로 들어간다. */
export interface TurnSteps {
  type: 'steps';
  /** 첫 조각의 `id` — 묶음이 자라도 바뀌지 않는다. */
  id: string;
  parts: (ToolPart | ReasoningPart)[];
}

/** 조각을 그릴 차례로 묶습니다 — 글과 글 사이의 도구와 추론이 한 묶음이 되고 나머지는 그대로입니다. */
export function groupTurnParts(parts: readonly TurnPart[]): (Exclude<TurnPart, ToolPart | ReasoningPart> | TurnSteps)[] {
  const out: ReturnType<typeof groupTurnParts> = [];
  for (const part of parts) {
    if (part.type !== 'tool' && part.type !== 'reasoning') {
      out.push(part);
      continue;
    }
    const last = out.at(-1);
    if (last?.type === 'steps') last.parts.push(part);
    else out.push({ type: 'steps', id: part.id, parts: [part] });
  }
  return out;
}

const withParts = (turn: Turn, parts: TurnPart[]): Turn => ({ ...turn, state: 'running', parts });

/** 새 조각을 잇는다. 그 앞의 추론은 끝난 것이다 — 끝을 따로 알리지 않는 원천이 있다. */
function opened(turn: Turn, part: TurnPart): Turn {
  const before = turn.parts.map((p): TurnPart => (p.type === 'reasoning' && p.state === 'running' ? { ...p, state: 'done' } : p));
  return withParts(turn, [...before, part]);
}

function merged<T extends TurnPart & { id: string }>(turn: Turn, type: T['type'], id: string, change: (part: T) => T, create: () => T): Turn {
  const at = turn.parts.findIndex((p) => p.type === type && (p as T).id === id);
  if (at < 0) return opened(turn, create());
  return withParts(turn, turn.parts.with(at, change(turn.parts[at] as T)));
}

/** 값이 있는 것만 — 사건에 없는 필드가 앞의 값을 지우지 않는다. */
function defined<T extends object>(values: T): { [K in keyof T]?: Exclude<T[K], undefined> } {
  return Object.fromEntries(Object.entries(values).filter(([, v]) => v !== undefined)) as { [K in keyof T]?: Exclude<T[K], undefined> };
}
