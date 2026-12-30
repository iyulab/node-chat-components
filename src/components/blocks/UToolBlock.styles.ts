import { css } from 'lit';

export const styles = css`
  .error {
    margin: -2px 0 6px;
    padding-inline-start: 24px;
    color: var(--u-danger-color-strong, #C62828);
    font-size: max(var(--chat-min-font-size, 0px), calc(13em / 15));
    line-height: 1.5;
    white-space: pre-wrap;
  }

  .body {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
    padding: 4px 0 12px;
    padding-inline-start: 24px;
  }

  .section-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 28px;
    color: var(--u-txt-color-weak, #616161);
    font-size: max(var(--chat-min-font-size, 0px), calc(12em / 15));
  }
  .section-header u-copy-button {
    font-size: 16px;
  }

  pre {
    margin: 0;
    max-height: var(--tool-block-max-height, 240px);
    overflow: auto;
    padding: 10px 12px;
    border-radius: 8px;
    background-color: var(--u-neutral-200, #EEEEEE);
    color: var(--u-txt-color, #212121);
    font-family: var(--u-font-mono, ui-monospace, SFMono-Regular, SF Mono, Menlo, Consolas, Liberation Mono, monospace);
    font-size: max(var(--chat-min-font-size, 0px), calc(12.5em / 15));
    line-height: 1.5;
    white-space: pre-wrap;
    /* 자료의 줄은 페이지의 방향을 따르지 않는다. */
    direction: ltr;
    unicode-bidi: isolate;
    scrollbar-width: thin;
    scrollbar-color: var(--u-scrollbar-color, #BDBDBD) transparent;
  }

  .rest {
    min-height: max(28px, var(--u-target-size, 0px));
    margin-top: 4px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--u-primary-color-strong, #1565C0);
    font: inherit;
    font-size: max(var(--chat-min-font-size, 0px), calc(13em / 15));
    cursor: pointer;
  }
  .rest:hover {
    text-decoration: underline;
  }
`;
