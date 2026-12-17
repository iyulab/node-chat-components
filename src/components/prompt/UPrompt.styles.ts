import { css } from "lit";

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
    border: 1px solid var(--u-border-color);
    border-radius: 8px;
    background-color: var(--u-bg-color);
  }
  :host(:focus-within) .base {
    outline: none;
    border-color: var(--u-border-color-strong);
    box-shadow: 0 0 0 1px var(--u-border-color-weak);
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
