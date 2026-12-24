import { css } from 'lit';

export const styles = css`
  .form {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
    margin: 0.75em 0;
    padding: 14px 16px;
    border: 1px solid var(--u-border-color-strong, #BDBDBD);
    border-radius: 8px;
    background-color: var(--u-bg-color, #FFFFFF);
    line-height: 1.6;
  }
  p {
    margin: 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .title {
    font-weight: 600;
  }
  .end {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 8px 12px;
  }
  .hint {
    color: var(--u-txt-color-weak, #616161);
    font-size: max(var(--chat-min-font-size, 0px), 0.85em);
  }

  /* 엔진의 색과 모양을 페이지의 토큰에 잇는다. */
  formdown-ui {
    min-width: 0;
    overflow: visible;
    --formdown-font-family: inherit;
    --formdown-font-size-base: 1em;
    --formdown-font-size-sm: 0.9em;
    --formdown-line-height: 1.5;
    --formdown-text-primary: var(--u-txt-color);
    --formdown-text-secondary: var(--u-txt-color-weak);
    --formdown-description-color: var(--u-txt-color-weak);
    --formdown-bg-primary: var(--u-bg-color);
    --formdown-bg-secondary: var(--u-bg-color-raised);
    --formdown-border-color: var(--u-border-color);
    --formdown-section-bg: transparent;
    --formdown-section-border-color: var(--u-border-color);
    --formdown-input-border-color: var(--u-border-color-strong);
    --formdown-input-border-radius: 6px;
    --formdown-input-padding-x: 10px;
    --formdown-input-padding-y: 7px;
    --formdown-input-focus-ring: 0 0 0 1px var(--u-primary-color);
    --formdown-accent-color: var(--u-primary-color);
    --formdown-error-color: var(--u-danger-color-strong);
    --formdown-switch-off-color: var(--u-border-color-strong);
    --formdown-field-gap: 14px;
    --formdown-spacing-md: 10px;
    --formdown-label-margin: 4px;
  }
`;
