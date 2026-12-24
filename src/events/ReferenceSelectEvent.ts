/** `u-ref-tag` 의 `reference-select` — 주소가 없는 인용을 눌렀다. */
export interface ReferenceSelectEventDetail {
  /** `u-marked-block` 의 `refs` 가운데 몇째인가(0부터). 글 밖에서 혼자 쓰인 태그에 번호가 없으면 -1. */
  index: number;
}
export type ReferenceSelectEvent = CustomEvent<ReferenceSelectEventDetail>;

declare global {
  interface HTMLElementEventMap {
    'reference-select': ReferenceSelectEvent;
  }
}
