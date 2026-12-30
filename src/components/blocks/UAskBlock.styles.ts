import { css } from 'lit';
import { visuallyHidden } from '../../utilities/visuallyHidden.js';

export const styles = css`
  :host {
    display: block;
    position: relative;
    min-width: 0;
  }
  .base {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
    padding: 14px 16px;
    border: 1px solid var(--u-border-color-strong, #BDBDBD);
    border-radius: 8px;
    background-color: var(--u-bg-color, #FFFFFF);
    line-height: 1.6;
  }
  .prompt {
    font-weight: 600;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  pre {
    box-sizing: border-box;
    max-height: var(--ask-block-max-height, 240px);
    margin: 0;
    padding: 10px 12px;
    overflow: auto;
    border-radius: 6px;
    background-color: var(--u-neutral-200, #EEEEEE);
    font-family: var(--u-font-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
    font-size: max(var(--chat-min-font-size, 0px), 0.85em);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .choices {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .options {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  u-textarea {
    display: block;
    width: 100%;
  }
  .end {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
  }
  .error {
    color: var(--u-danger-color-strong, #C62828);
  }
  /* 테두리의 옅은 빛깔만으로는 위험한 선택지가 구별되지 않는다. */
  u-button[color="danger"] {
    color: var(--u-danger-color-strong, #C62828);
  }

  /* 답하고 나면 답 사이의 조용한 일이다. */
  .settled {
    gap: 4px;
    padding: 10px 14px;
    border-color: var(--u-border-color, #E0E0E0);
  }
  .settled .prompt {
    font-weight: 400;
  }
  .settled b {
    font-weight: 600;
  }
  .said,
  summary {
    color: var(--u-txt-color-weak, #616161);
    font-size: max(var(--chat-min-font-size, 0px), 0.85em);
  }
  summary {
    width: fit-content;
    min-height: max(24px, var(--u-target-size, 0px));
    cursor: pointer;
  }
  details[open] pre {
    margin-top: 6px;
  }
  .visually-hidden {
    ${visuallyHidden}
  }
`;
