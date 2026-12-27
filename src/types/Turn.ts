import type { FileBlockItem } from './BlockItem';
import type { PromptPick } from './PromptPicker';

/** 답의 글(마크다운) 조각. */
export interface TextPart {
  type: 'text';
  text: string;
}

export type ReasoningState = 'running' | 'done' | 'stopped';

/** 답에 이르기까지의 생각 — 모델이 내보낸 글. */
export interface ReasoningPart {
  type: 'reasoning';
  id: string;
  text: string;
  state: ReasoningState;
  /** 시작한 때(epoch ms). */
  startedAt?: number;
  /** 끝난 때(epoch ms). */
  endedAt?: number;
}

/** `denied` 는 사람이나 정책이 허락하지 않은 것, `stopped` 는 끝나기 전에 턴이 멈춘 것이다. */
export type ToolState = 'running' | 'done' | 'failed' | 'denied' | 'stopped';

/** 도구 호출 하나. */
export interface ToolPart {
  type: 'tool';
  id: string;
  /** 도구의 이름 — 그리는 법(`registerToolBlock`)을 찾는 열쇠. */
  name: string;
  /** 사람에게 보일 한 줄(«점검 기록에서 찾기»). 없으면 이름. */
  label?: string;
  state: ToolState;
  input?: unknown;
  output?: unknown;
  /** 실패한 까닭 — 접혀 있어도 보인다. */
  error?: string;
  /** 시작한 때(epoch ms). */
  startedAt?: number;
  /** 끝난 때(epoch ms). */
  endedAt?: number;
}

/** 물음에 한 답. 고른 것이 없으면(`keys` 가 비면) 허락이 아니다 — 적은 글만 온 것이다. */
export interface AskAnswer {
  /** 고른 선택지의 `key` */
  keys: string[];
  /** 적은 글 */
  text?: string;
}

/** `sending` 은 사람이 골랐고 아직 받아들여지지 않은 것, `closed` 는 답하지 않은 채 턴이 끝난 것이다. */
export type AskState = 'open' | 'sending' | 'answered' | 'closed';

/** 사람에게 묻는 것 — 승인도 질문도 이 모양이다. 어떤 선택지가 «허락» 인지는 앱만 안다. */
export interface AskPart {
  type: 'ask';
  id: string;
  prompt: string;
  /** 고르면 무엇이 어디까지 열리는지 한 줄로 — 물음과 함께 읽힌다. */
  description?: string;
  /** 무엇에 답하는지(부르려는 명령 · 보낼 내용) — 글자 그대로 전부 보인다. */
  detail?: unknown;
  /** 이 물음이 걸린 도구 호출. */
  toolId?: string;
  /** `instant` 는 여럿을 고르는 물음에서도 이것만으로 곧바로 답한다 — «건너뛰기» 처럼. */
  choices: { key: string; label: string; tone?: 'danger'; instant?: boolean }[];
  /** 여럿을 고를 수 있는가 */
  multiple?: boolean;
  /** 글로도 답할 수 있는가 */
  freeText?: boolean;
  state: AskState;
  answer?: AskAnswer;
  /** 답한 뒤에 덧붙일 말 — 정책이 대신 답했다거나, 얼마나 기억하는지 */
  note?: string;
  /** 답을 보내지 못한 까닭. 있으면 다시 고를 수 있다. */
  error?: string;
}

/** 구조가 있는 답. `u-thread` 는 `data-query`(`DataAnswer`)와 `document-query`(`DocumentAnswer`)를 그리고, 그 밖의 `kind` 는 앱이
 * `renderPart` 로 그린다. */
export interface DataPart {
  type: 'data';
  /** 있으면 같은 `id` 의 사건이 이 조각을 덮어쓴다 — «기다림» 에서 «적용됨» 으로 바뀌는 카드. */
  id?: string;
  kind: string;
  data: unknown;
}

export type TurnPart = TextPart | ReasoningPart | ToolPart | AskPart | DataPart;

export type TurnState = 'running' | 'completed' | 'stopped' | 'failed' | 'interrupted';

/** 사람이 답에 매긴 것 */
export interface TurnRating {
  value: 'good' | 'bad';
  reason?: string;
}

/** 질문 하나와 그 답. 답은 글 하나가 아니라 차례가 있는 조각이다 — 글 · 도구 · 글이 번갈아 온다. */
export interface Turn {
  id: string;
  question: string;
  picks?: PromptPick[];
  files?: FileBlockItem[];
  /** 앞 대화를 이어 고쳐 읽은 질문. */
  readAs?: string;
  askedAt?: string;
  state: TurnState;
  stages: { name: string; detail?: string }[];
  parts: TurnPart[];
  error?: { code?: string; message: string };
  rating?: TurnRating;
}

/** 답이 만들어지는 동안 오는 것. 도구와 물음은 바뀐 것만 싣고, 같은 `id` 면 덮어쓴다(자료도 `id` 가 있으면). */
export type TurnEvent =
  | { type: 'stage'; name: string; detail?: string }
  | { type: 'text'; delta: string }
  | { type: 'reasoning'; id: string; delta?: string; done?: boolean; startedAt?: number; endedAt?: number }
  | ({ type: 'tool'; id: string } & Partial<Omit<ToolPart, 'type' | 'id'>>)
  | ({ type: 'ask'; id: string } & Partial<Omit<AskPart, 'type' | 'id'>>)
  | { type: 'data'; id?: string; kind: string; data: unknown }
  /** 처음부터 다시 온다 — 쌓은 것을 비운다. */
  | { type: 'restart' }
  /** 마지막 — 턴 전체이고, 쌓은 것을 대신한다. */
  | { type: 'turn'; turn: Turn }
  /** 마지막 — 쌓은 것이 답이다. */
  | { type: 'end'; state: Exclude<TurnState, 'running'>; error?: Turn['error'] };
