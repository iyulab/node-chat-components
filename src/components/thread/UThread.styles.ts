import { css } from 'lit';
import { visuallyHidden } from '../../utilities/visuallyHidden.js';

export const styles = css`
  :host {
    position: relative;
    display: block;
    min-height: 0;
    height: 100%;
  }
  .scroller {
    height: 100%;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
    scrollbar-color: var(--u-scrollbar-color, #BDBDBD) transparent;
  }
  .scroller:focus-visible {
    outline-offset: -2px;
  }
  .turns {
    position: relative;
    box-sizing: border-box;
    max-width: var(--thread-max-width, 920px);
    margin: 0 auto;
    padding: 24px 28px 40px;
    display: flex;
    flex-direction: column;
    gap: 36px;
  }
  .turn,
  .answer {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }

  .asked {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    align-self: flex-end;
    gap: 6px;
    max-width: 78%;
  }
  .files {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
  }
  .question {
    padding: 10px 14px;
    border-radius: 14px;
    border-end-end-radius: 4px;
    background-color: var(--u-neutral-200, #EEEEEE);
    line-height: 1.6;
    white-space: pre-wrap;
  }
  .read-as,
  .folded,
  .stages {
    color: var(--u-txt-color-weak, #616161);
    font-size: max(var(--chat-min-font-size, 0px), 0.85em);
    line-height: 1.5;
  }
  .read-as b {
    color: var(--u-txt-color, #212121);
    font-weight: 600;
  }

  .stages {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 14px;
  }
  /* 단계와 단추가 한 줄 흐름에 선다 — 좁은 곳에서 단추가 마지막 줄 끝에 들어간다. */
  .stages ol {
    display: contents;
    list-style: none;
  }
  .stages .stop {
    margin-inline-start: auto;
  }
  .stages li {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .stages .now {
    color: var(--u-txt-color, #212121);
    font-weight: 600;
  }
  .stages .detail {
    color: var(--u-txt-color-weaker, #757575);
    font-weight: 400;
  }
  .dot {
    display: grid;
    place-items: center;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    font-size: 11px;
  }
  .past .dot {
    background-color: var(--u-success-color, #2E7D32);
    color: var(--u-success-txt-color, #FFFFFF);
  }
  .now .dot {
    box-shadow: inset 0 0 0 2px var(--u-primary-color-strong, #1565C0);
    animation: beat 1.2s ease-in-out infinite;
  }
  @keyframes beat {
    50% { opacity: 0.35; }
  }

  .link {
    min-height: max(24px, var(--u-target-size, 0px));
    margin: 0;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-decoration: underline;
    text-underline-offset: 2px;
    cursor: pointer;
  }
  .link:hover {
    color: var(--u-txt-color, #212121);
  }

  .waiting {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .bar {
    width: 72%;
    height: 14px;
  }
  .bar.short {
    width: 54%;
  }
  .bar.asked {
    width: 40%;
    height: 40px;
    border-radius: 14px;
  }

  .notice {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border-radius: 8px;
    font-size: max(var(--chat-min-font-size, 0px), 0.9em);
    line-height: 1.5;
  }
  .notice .said {
    flex: 1;
    min-width: 0;
  }
  .notice u-button,
  .notice u-icon {
    flex: none;
  }
  .notice.bad {
    background-color: var(--u-danger-bg-color, #FFEBEE);
  }
  .notice.bad > u-icon {
    color: var(--u-danger-color-strong, #C62828);
  }
  .notice.warn {
    background-color: var(--u-warning-bg-color, #FFF59D);
  }
  .notice.warn > u-icon {
    color: var(--u-warning-color-strong, #8A4A00);
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 4px;
    color: var(--u-txt-color-weak, #616161);
  }

  .latest {
    position: absolute;
    inset-block-end: 16px;
    inset-inline: 0;
    width: fit-content;
    margin-inline: auto;
    background-color: var(--u-bg-color, #FFFFFF);
  }
  .latest:hover {
    background-color: var(--u-neutral-200, #EEEEEE);
  }
  .visually-hidden {
    ${visuallyHidden}
  }

  @media (max-width: 640px) {
    .turns {
      padding: 16px 14px 24px;
      gap: 28px;
    }
    .asked {
      max-width: 92%;
    }
    .notice {
      flex-wrap: wrap;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .now .dot {
      animation: none;
    }
  }
`;
