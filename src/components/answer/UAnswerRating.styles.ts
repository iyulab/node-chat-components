import { css } from 'lit';

export const styles = css`
  :host {
    display: block;
    min-width: 0;
    color: var(--u-txt-color-weak, #616161);
    font-size: max(var(--chat-min-font-size, 0px), 0.85em);
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
  }
  .good[aria-pressed='true'] {
    color: var(--u-primary-color-strong, #1565C0);
  }
  .bad[aria-pressed='true'] {
    color: var(--u-danger-color-strong, #C62828);
  }
  .said {
    margin-inline-start: 6px;
    overflow-wrap: anywhere;
  }

  form {
    display: flex;
    flex-direction: column;
    gap: 10px;
    box-sizing: border-box;
    max-width: 440px;
    margin-top: 8px;
    padding: 14px;
    border: 1px solid var(--u-border-color, #E0E0E0);
    border-radius: 8px;
    background-color: var(--u-bg-color, #FFFFFF);
    color: var(--u-txt-color, #212121);
  }
  .question {
    font-weight: 600;
  }
  .reasons {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .reasons button {
    min-height: max(32px, var(--u-target-size, 0px));
    margin: 0;
    padding: 4px 12px;
    border: 1px solid var(--u-border-color-strong, #BDBDBD);
    border-radius: 16px;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }
  .reasons button[aria-pressed='true'] {
    border-color: var(--u-primary-color-strong, #1565C0);
    background-color: var(--u-primary-bg-color, #E3F2FD);
    color: var(--u-primary-color-strong, #1565C0);
  }
  .end {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
`;
