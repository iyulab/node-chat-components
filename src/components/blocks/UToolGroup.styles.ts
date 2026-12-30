import { css } from 'lit';

export const styles = css`
  .rows {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    margin-inline-start: 7px;
    padding-inline-start: 16px;
    border-inline-start: 1px solid var(--u-border-color, #E0E0E0);
  }
`;
