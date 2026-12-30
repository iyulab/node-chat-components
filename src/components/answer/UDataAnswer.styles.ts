import { css } from 'lit';

export const styles = css`
  /* 표의 위아래 틈은 이 요소의 간격이 정한다. */
  u-table-block {
    margin-block: -8px;
  }

  .branches {
    display: flex;
    flex-direction: column;
    gap: 24px;
    margin-inline-start: 11px;
    padding-inline-start: 18px;
    border-inline-start: 2px solid var(--u-border-color, #E0E0E0);
  }
  .branch h3 {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin: 0;
    font-size: 1em;
    font-weight: 600;
    line-height: 1.5;
  }
  .number {
    flex: none;
    display: grid;
    place-items: center;
    box-sizing: border-box;
    width: 22px;
    height: 22px;
    margin-inline-start: -30px;
    border: 1.5px solid var(--u-border-color-strong, #BDBDBD);
    border-radius: 50%;
    background-color: var(--u-bg-color, #FFFFFF);
    color: var(--u-txt-color-weak, #616161);
    font-size: max(var(--chat-min-font-size, 0px), 12px);
    line-height: 1;
  }

  .follow-ups {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .follow-ups button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: max(32px, var(--u-target-size, 0px));
    margin: 0;
    padding: 5px 12px;
    border: 1px solid var(--u-border-color-strong, #BDBDBD);
    border-radius: 16px;
    background: none;
    color: inherit;
    font: inherit;
    font-size: max(var(--chat-min-font-size, 0px), 0.9em);
    line-height: 1.5;
    text-align: start;
    cursor: pointer;
  }
  .follow-ups button:hover {
    border-color: var(--u-primary-color-strong, #1565C0);
    color: var(--u-primary-color-strong, #1565C0);
  }
  .follow-ups u-icon {
    flex: none;
    color: var(--u-txt-color-weak, #616161);
  }
`;
