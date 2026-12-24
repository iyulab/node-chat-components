import type { TurnRating } from '../types/Turn.js';

/** 입력창에 넣을 글 — 되묻기 칩 · 기간 넣어 다시 묻기 · 읽은 질문 고치기. 보내기 전에 사람이 고칠 수 있게 보내지는 않는다. */
export interface ComposeEventDetail {
  text: string;
}
export type ComposeEvent = CustomEvent<ComposeEventDetail>;

/** 답의 평가 — `null` 은 매긴 것을 지운다. */
export interface RateEventDetail {
  rating: TurnRating | null;
  /** 어느 답인가 — `u-thread` 가 낼 때 */
  turnId?: string;
}
export type RateEvent = CustomEvent<RateEventDetail>;

declare global {
  interface HTMLElementEventMap {
    'compose': ComposeEvent;
    'rate': RateEvent;
  }
}
