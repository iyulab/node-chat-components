import { css } from 'lit';
import { visuallyHidden } from '../../utilities/visuallyHidden.js';

/** 도구 · 추론 · 묶음의 한 줄 — 상자를 치지 않는다. 답이 주인공이고 이 줄은 그 사이의 일이다. */
export const stepStyles = css`
  :host {
    display: block;
    position: relative;
    min-width: 0;
    font-size: inherit;
  }

  .header {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-height: max(32px, var(--u-target-size, 0px));
    margin: 0;
    padding: 4px 0;
    border: 0;
    background: none;
    color: var(--u-txt-color-weak, #616161);
    font: inherit;
    font-size: max(var(--chat-min-font-size, 0px), calc(13em / 15));
    line-height: 1.5;
    text-align: start;
  }
  button.header {
    cursor: pointer;
  }
  button.header:hover {
    color: var(--u-txt-color, #212121);
  }
  .header:focus-visible {
    border-radius: 4px;
  }

  .label {
    min-width: 0;
  }
  button.header[aria-expanded="false"] .label {
    overflow: hidden;
    text-overflow: ellipsis; /* ellipsis-ok: opening the line wraps the full text */
    white-space: nowrap;
  }
  .label.running {
    color: var(--u-txt-color, #212121);
  }
  .meta {
    flex: none;
    font-variant-numeric: tabular-nums;
  }
  .meta.failed {
    color: var(--u-danger-color-strong, #C62828);
    font-weight: 600;
  }

  .mark {
    flex: none;
    display: grid;
    place-items: center;
    width: 16px;
    height: 16px;
    font-size: 15px;
  }
  .mark u-icon,
  .mark u-spinner {
    font-size: 1em;
  }
  .mark.failed {
    color: var(--u-danger-color-strong, #C62828);
  }
  .chevron {
    flex: none;
    color: var(--u-txt-color-weaker, #757575);
    font-size: 14px;
    transition: transform var(--u-duration-fast, 140ms) ease;
  }
  [aria-expanded="true"] > .chevron {
    transform: rotate(90deg);
  }
  /* 닫힌 화살표는 읽는 방향을 가리킨다. */
  :host(:dir(rtl)) [aria-expanded="false"] > .chevron {
    transform: scaleX(-1);
  }

  .visually-hidden {
    ${visuallyHidden}
  }

  @media (pointer: coarse) {
    .header {
      min-height: max(44px, var(--u-target-size, 0px));
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .chevron {
      transition: none;
    }
  }
`;
