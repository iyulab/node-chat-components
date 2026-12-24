import type { FileBlockItem } from './BlockItem';
import type { PromptPick } from './PromptPicker';
import type { Turn, TurnEvent, TurnRating } from './Turn';

/** 사람이 보낸 질문 하나. `turnId` 는 화면이 만든다 — 같은 질문이 두 번 닿아도 서버가 한 번만 답할 수 있게. */
export interface AskRequest {
  conversationId: string;
  turnId: string;
  question: string;
  files?: FileBlockItem[];
  picks?: PromptPick[];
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
