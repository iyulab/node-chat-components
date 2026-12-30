import type { FileBlockItem } from './BlockItem';
import type { PromptPick } from './PromptPicker';
import type { AskAnswer, Turn, TurnEvent, TurnRating } from './Turn';

/** 사람이 보낸 질문 하나. `turnId` 는 화면이 만든다 — 같은 질문이 두 번 닿아도 서버가 한 번만 답할 수 있게. */
export interface AskRequest {
  conversationId: string;
  turnId: string;
  question: string;
  files?: FileBlockItem[];
  picks?: PromptPick[];
}

/** 목록의 대화 하나. */
export interface ConversationSummary {
  id: string;
  title: string;
  /** 마지막으로 물은 때(ISO 8601) — 날짜로 묶고 시각을 보인다. */
  updatedAt?: string;
  /** 제목 아래의 한 줄 */
  note?: string;
  /** 답하는 중인가 */
  running?: boolean;
}

/** 목록에서 무엇을 읽을지. */
export interface ConversationQuery {
  /** 제목에서 찾을 글 */
  search?: string;
  /** 앞의 답이 준 `cursor` */
  cursor?: string;
  /** 이미 가진 수 — 자리로 넘기는 서버가 쓴다. 그 사이 지우거나 더한 것이 셈에 들어 있다. */
  loaded: number;
}

/** 목록의 한 쪽. `cursor` 가 있으면 더 있다. */
export interface ConversationPage {
  items: ConversationSummary[];
  cursor?: string;
}

/**
 * 대화의 원천 — 앱이 자기 서버나 에이전트 루프를 여기에 잇는다. `open` 과 `ask` 만 있으면 되고, 없는 메서드는 화면에 없는
 * 기능이다.
 */
export interface ConversationSource {
  /** 대화 하나를 연다. */
  open(id: string, signal: AbortSignal): Promise<{ title?: string; turns: Turn[] }>;
  /** 묻고, 답이 만들어지는 동안의 사건을 받는다. `turn` 이나 `end` 없이 끝나면 끊긴 것이다. */
  ask(request: AskRequest, signal: AbortSignal): AsyncIterable<TurnEvent>;
  /** 답하는 중이던 턴에 다시 잇는다. 처음부터 다시 보내려면 `restart` 를 먼저 낸다. */
  resume?(conversationId: string, turn: Turn, signal: AbortSignal): AsyncIterable<TurnEvent>;
  /** 답을 멈춘다. 없으면 `ask` 의 `signal` 을 끊는 것이 멈추기다. */
  stop?(conversationId: string, turnId: string): Promise<void>;
  /** 답을 매기거나(`rating`) 매긴 것을 지운다(`null`). */
  rate?(conversationId: string, turnId: string, rating: TurnRating | null): Promise<void>;
  /**
   * 물음에 답한다. 받아들여졌다는 것은 `ask` 사건(`state: 'answered'`)으로 알린다 — 이 약속이 끝나도 화면은 «답함» 으로 바뀌지
   * 않는다.
   */
  answer?(conversationId: string, turnId: string, askId: string, answer: AskAnswer): Promise<void>;
  /** 대화의 목록 — 마지막으로 물은 것부터. */
  list?(query: ConversationQuery, signal: AbortSignal): Promise<ConversationPage>;
  /** 이름을 바꾼다. */
  rename?(id: string, title: string): Promise<void>;
  /** 대화를 지운다. */
  remove?(id: string): Promise<void>;
}

/** 지금 화면에 보일 대화. 바뀔 때마다 새 객체다. */
export interface ConversationState {
  id: string;
  title?: string;
  turns: readonly Turn[];
  /** `opening` 은 여는 중, `failed` 는 열지 못함(`error`). */
  status: 'ready' | 'opening' | 'failed';
  error?: unknown;
  /** 답하는 중인가. */
  answering: boolean;
}

/** 지금 화면에 보일 목록. 바뀔 때마다 새 객체다. */
export interface ConversationListState {
  items: readonly ConversationSummary[];
  /** `loading` 은 첫 쪽을 읽는 중, `failed` 는 읽지 못함(`error`). */
  status: 'ready' | 'loading' | 'failed';
  error?: unknown;
  /** 찾는 글 */
  search: string;
  /** 더 있는가 */
  more: boolean;
  /** 다음 쪽을 읽는 중인가 */
  loadingMore: boolean;
  /** 받아들여지지 않은 일 — 다음 일이 시작되면 없어진다. */
  refused?: 'more' | 'rename' | 'remove';
}
