import type { AskAnswer } from '../types/Turn.js';

/** 물음에 한 답 — 받은 쪽이 보내고, 받아들여지면 물음의 `state` 를 `answered` 로 바꾼다. */
export interface AnswerEventDetail extends AskAnswer {
  askId: string;
  /** 어느 턴의 물음인가 — `u-thread` 가 낼 때 */
  turnId?: string;
}
export type AnswerEvent = CustomEvent<AnswerEventDetail>;

declare global {
  interface HTMLElementEventMap {
    'answer': AnswerEvent;
  }
}
