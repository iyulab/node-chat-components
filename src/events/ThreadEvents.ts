/** `u-thread` 의 «다시 묻기». */
export interface RetryEventDetail {
  /** 다시 물을 턴의 `id` */
  turnId: string;
}
export type RetryEvent = CustomEvent<RetryEventDetail>;

declare global {
  interface HTMLElementEventMap {
    'retry': RetryEvent;
    /** `u-thread` 의 «다시 열기». */
    'reopen': CustomEvent<void>;
  }
}
