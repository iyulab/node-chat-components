import { css } from 'lit';

export const styles = css`
  /* 좁은 자리에서 그림은 글자를 읽을 수 있는 크기까지만 줄고, 그 뒤로는 옆으로 민다. */
  .viewport {
    overflow-x: auto;
  }
  .viewport:focus-visible {
    outline: 2px solid var(--u-primary-color);
    outline-offset: 2px;
  }
  svg {
    display: block;
    width: 100%;
    height: auto;
    min-width: calc(var(--drawing-width) * var(--drawing-floor, 0.8));
    max-width: var(--drawing-width);
  }
`;
