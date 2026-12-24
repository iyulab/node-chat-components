import { css } from 'lit';

export const styles = css`
  .passages {
    border: 1px solid var(--u-border-color, #E0E0E0);
    border-radius: 8px;
    font-size: max(var(--chat-min-font-size, 0px), 0.9em);
    line-height: 1.5;
  }
  summary {
    box-sizing: border-box;
    min-height: max(24px, var(--u-target-size, 0px));
    padding: 10px 14px;
    color: var(--u-txt-color-weak, #616161);
    cursor: pointer;
  }
  ol {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 4px 10px;
    padding: 10px 14px;
    border-top: 1px solid var(--u-border-color, #E0E0E0);
    scroll-margin-block: 24px;
  }
  li:focus-visible {
    outline-offset: -2px;
  }
  .number {
    display: grid;
    place-items: center;
    align-self: start;
    min-width: 22px;
    height: 1.5em;
    box-sizing: border-box;
    padding: 0 5px;
    border-radius: 5px;
    background-color: var(--u-neutral-200, #EEEEEE);
    font-weight: 600;
  }
  .selected .number {
    background-color: var(--u-primary-color, #1976D2);
    color: var(--u-primary-txt-color, #FFFFFF);
  }
  .title {
    font-weight: 600;
  }
  .heading,
  .content,
  .uncited .title {
    color: var(--u-txt-color-weak, #616161);
  }
  .uncited .title {
    font-weight: 400;
  }
  .content {
    grid-column: 2;
    white-space: pre-line;
    overflow-wrap: anywhere;
  }
  .rest {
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
`;
