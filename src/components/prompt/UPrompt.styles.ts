import { css } from "lit";
import { visuallyHidden } from "../../utilities/visuallyHidden.js";

export const styles = css`
  /* 상자(여백 · 테두리 · 면)는 섀도 안 .base 가 그린다 — 호스트에 두면 문서의 전역 리셋(Tailwind preflight 류)이 이긴다. */
  :host {
    display: flex;
    flex-direction: column;
  }
  .base {
    position: relative;
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
    padding: 12px;
    border: 1px solid var(--u-border-color, #E0E0E0);
    border-radius: 8px;
    background-color: var(--u-bg-color, #FFFFFF);
  }
  :host(:focus-within) .base {
    outline: none;
    border-color: var(--u-border-color-strong, #BDBDBD);
    box-shadow: 0 0 0 1px var(--u-border-color-weak, #EEEEEE);
  }
  :host([loading]) .base::before {
    content: '';
    position: absolute;
    inset: -2px;
    border-radius: 10px;
    padding: 2px;
    background: linear-gradient(90deg,
      transparent 0%,
      transparent 25%,
      #f9a8d4 45%,
      #fbbf24 55%,
      transparent 75%,
      transparent 100%
    );
    background-size: 300% 100%;
    animation: border-shimmer 2s linear infinite;
    -webkit-mask:
      linear-gradient(#fff 0 0) content-box,
      linear-gradient(#fff 0 0);
    -webkit-mask-composite: xor;
    mask-composite: exclude;
  }

  .files {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 8px;
  }
  .files u-file-block {
    flex: 0 1 auto;
  }

  .input {
    flex: 1;
    padding: 8px;
  }

  /* 고르는 목록 — 입력 상자 위에, 상자와 같은 폭으로 뜬다. 위에 자리가 없으면 아래로 간다(u-popover). */
  .picker {
    box-sizing: border-box;
    width: var(--anchor-width, 100%);
    max-height: var(--prompt-picker-max-height, min(296px, 46vh));
    padding: 6px;
    overflow: hidden auto;
    border: 1px solid var(--u-border-color, #E0E0E0);
    border-radius: var(--u-radius-lg, 6px);
    background-color: var(--u-panel-bg-color, #FFFFFF);
    color: var(--u-txt-color, #212121);
    box-shadow: var(--u-shadow-lg, 0 4px 12px rgba(0, 0, 0, 0.16), 0 2px 4px rgba(0, 0, 0, 0.06));
    font-size: var(--u-text-body-size, 14px);
    line-height: 1.4;
  }
  .option {
    display: grid;
    grid-template-columns: 28px minmax(0, 1fr) auto;
    align-items: center;
    align-content: center;
    column-gap: 10px;
    box-sizing: border-box;
    min-height: 44px;
    padding: 4px 8px;
    border-radius: 4px;
    cursor: pointer;
    user-select: none;
  }
  .option[aria-selected="true"] {
    background-color: light-dark(color-mix(in srgb, var(--u-primary-color, #1976D2) 14%, transparent), color-mix(in srgb, var(--u-primary-color, #1976D2) 32%, transparent));
  }
  .option-image {
    grid-row: 1 / span 2;
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    overflow: hidden;
    border-radius: 50%;
    background-color: color-mix(in srgb, var(--u-txt-color, #212121) 9%, transparent);
    color: var(--u-txt-color-weak, #616161);
    font-weight: 600;
  }
  .option-image img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .option-name {
    grid-column: 2;
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .option-note {
    grid-column: 2;
    grid-row: 2;
    font-size: max(0.875em, var(--chat-min-font-size, 0px));
    color: var(--u-txt-color-weak, #616161);
    overflow-wrap: anywhere;
  }
  .option-kind {
    grid-column: 3;
    grid-row: 1 / span 2;
    font-size: max(0.875em, var(--chat-min-font-size, 0px));
    color: var(--u-txt-color-weak, #616161);
  }
  .option b {
    font-weight: inherit;
    color: var(--u-primary-color-strong, #1565C0);
  }
  .no-match {
    padding: 10px 8px;
    color: var(--u-txt-color-weak, #616161);
    overflow-wrap: anywhere;
  }
  .picker-status {
    ${visuallyHidden}
  }
  /* 강제 색 모드는 바탕색을 덮는다 — 지금 줄은 테두리로 보인다. */
  @media (forced-colors: active) {
    .option[aria-selected="true"] {
      outline: 2px solid Highlight;
      outline-offset: -2px;
    }
  }

  .control {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .send-btn {
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    padding: 0;
    /* 안쪽 <button> 의 여백도 비운다 — 겉만 32px 로 줄이면 u-button 기본 여백으로 원 밖에 넘쳐 아이콘이 밀린다. */
    --btn-padding-block: 0;
    --btn-padding-inline: 0;
    font-size: 16px;
    border-radius: 50%;
  }

  /* 동작 줄이기 — 흐르는 테두리를 멈춘다. 색 띠는 그대로 남아 «응답 중» 은 계속 보인다(메시지의 점 로더와 같은 처리). */
  @media (prefers-reduced-motion: reduce) {
    :host([loading]) .base::before {
      animation: none;
      background-position: 50% 0;
    }
  }

  @keyframes border-shimmer {
    0%   { background-position: 100% 0; }
    100% { background-position: 0% 0; }
  }

  /* 남는 자리를 채운다 — 인라인 style 속성은 엄격한 CSP(style-src)에 막힌다. */
  .spacer {
    flex: 1;
  }
`;
