import { css } from 'lit';

/** `highlights` 로 받은 낱말의 모습 — 색은 `--chat-highlight-background` · `--chat-highlight-color`. 강제 색 모드에서는 시스템 표시 색이다. */
export const wordHighlightStyles = css`
  ::highlight(u-chat-highlight) {
    background-color: var(--chat-highlight-background, light-dark(color-mix(in srgb, var(--u-primary-color, #1976D2) 22%, transparent), color-mix(in srgb, var(--u-primary-color, #1976D2) 50%, transparent)));
    color: var(--chat-highlight-color, currentColor);
  }
  @media (forced-colors: active) {
    ::highlight(u-chat-highlight) {
      background-color: Mark;
      color: MarkText;
    }
  }
`;
