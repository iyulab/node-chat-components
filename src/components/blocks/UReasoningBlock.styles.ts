import { css } from 'lit';

export const styles = css`
  .body {
    max-height: var(--reasoning-block-max-height, 240px);
    overflow: auto;
    padding: 2px 0 10px;
    padding-inline-start: 24px;
    color: var(--u-txt-color-weak, #616161);
    font-size: max(var(--chat-min-font-size, 0px), calc(13em / 15));
    line-height: 1.6;
    white-space: pre-wrap;
    unicode-bidi: plaintext;
    scrollbar-width: thin;
    scrollbar-color: var(--u-scrollbar-color, #BDBDBD) transparent;
  }
`;
