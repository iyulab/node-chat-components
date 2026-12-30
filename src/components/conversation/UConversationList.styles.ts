import { css } from 'lit';
import { visuallyHidden } from '../../utilities/visuallyHidden.js';

export const styles = css`
  :host {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    height: 100%;
  }
  .top {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 16px 14px 10px;
  }
  .header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  /* 제목이 단추 옆에 안 들어가면 단추가 다음 줄로 간다 — 줄이면 낱말이 가운데서 끊긴다. */
  h2 {
    flex: 1 0 auto;
    max-width: 100%;
    margin: 0;
    font-size: 1em;
    font-weight: 600;
  }
  .search {
    display: block;
    width: 100%;
  }
  .list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 0 8px 16px;
    scrollbar-width: thin;
    scrollbar-color: var(--u-scrollbar-color, #BDBDBD) transparent;
    outline: none;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .day {
    margin: 14px 8px 4px;
    color: var(--u-txt-color-weak, #616161);
    font-size: max(var(--chat-min-font-size, 0px), 0.8em);
    font-weight: 600;
  }

  .row {
    position: relative;
    border-radius: 8px;
  }
  .item {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 2px 8px;
    box-sizing: border-box;
    width: 100%;
    min-height: max(44px, calc(var(--u-target-size, 0px) + 4px));
    align-content: center;
    margin: 0;
    padding: 9px 10px;
    border: 0;
    border-radius: 8px;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }
  .item:focus-visible {
    outline-offset: -2px;
  }
  .row:hover {
    background-color: var(--u-neutral-200, #EEEEEE);
  }
  .row.current {
    background-color: var(--u-primary-bg-color, #E3F2FD);
    box-shadow: inset 2px 0 0 var(--u-primary-color-strong, #1565C0);
  }
  .row.current:dir(rtl) {
    box-shadow: inset -2px 0 0 var(--u-primary-color-strong, #1565C0);
  }
  .title {
    overflow: hidden;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2; /* ellipsis-ok: opening the conversation shows the whole title */
    overflow-wrap: anywhere;
    font-weight: 500;
  }
  .when,
  .note-line {
    color: var(--u-txt-color-weak, #616161);
    font-size: max(var(--chat-min-font-size, 0px), 0.8em);
    font-weight: 400;
  }
  .when {
    align-self: start;
    line-height: 1.8;
    font-variant-numeric: tabular-nums;
  }
  .note-line {
    grid-column: 1;
    overflow-wrap: anywhere;
  }
  .running {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--u-primary-color-strong, #1565C0);
  }
  .running::before {
    content: '';
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background-color: currentColor;
    animation: beat 1.2s ease-in-out infinite;
  }
  @keyframes beat {
    50% { opacity: 0.35; }
  }

  .has-menu .item {
    padding-inline-end: 44px;
  }
  u-menu-button {
    position: absolute;
    inset-block-start: 2px;
    inset-inline-end: 4px;
  }
  /* 가리키는 기기에서는 쓸 때만 보인다. 터치에는 가리킴이 없어 늘 보인다. */
  @media (hover: hover) {
    .row:not(.current, :hover, :focus-within) u-menu-button:not([open]) {
      opacity: 0;
    }
  }

  .edit {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-block: 4px;
    padding: 10px;
    border: 1px solid var(--u-border-color-strong, #BDBDBD);
    border-radius: 8px;
    background-color: var(--u-bg-color, #FFFFFF);
    overflow-wrap: anywhere;
  }
  .edit u-input {
    display: block;
    width: 100%;
  }
  .edit p {
    margin: 4px 0 8px;
  }
  .acts {
    display: flex;
    justify-content: flex-end;
    gap: 6px;
  }

  .note {
    margin: 24px 12px;
    color: var(--u-txt-color-weak, #616161);
    overflow-wrap: anywhere;
  }
  .note p {
    margin: 0 0 10px;
  }
  .waiting {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 10px;
  }
  .bar {
    width: 80%;
    height: 14px;
  }
  .bar.short {
    width: 55%;
    height: 11px;
  }
  .visually-hidden {
    ${visuallyHidden}
  }
  @media (prefers-reduced-motion: reduce) {
    .running::before {
      animation: none;
    }
  }
`;
