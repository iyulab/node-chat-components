import { css } from 'lit';

/** 엔진이 그리는 블록 둘(도식 · 위젯)이 함께 쓰는 것 — 자리 · 불러오는 동안 · 못 그렸을 때. */
export const engineBlockStyles = css`
  :host {
    display: block;
    width: 100%;
  }
  /* 여백은 섀도 안이 준다 — 호스트에 두면 문서의 전역 리셋이 이긴다. */
  .base {
    margin: 0.75em 0;
  }
  .refused {
    margin: 0 0 0.5em;
    color: var(--u-txt-color-weak);
    font-size: max(var(--chat-min-font-size, 0px), calc(13em / 16));
  }
`;
