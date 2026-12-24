import { css } from 'lit';

/** 엔진의 색 이름을 페이지의 토큰에 잇는다 — 어두움은 토큰이 스스로 따라간다. */
export const styles = css`
  :host {
    --u-scene-ink: var(--u-txt-color);
    --u-scene-ink-strong: var(--u-txt-color-strong, var(--u-txt-color));
    --u-scene-muted: var(--u-txt-color-weak);
    --u-scene-faint: var(--u-border-color-strong, var(--u-txt-color-weak));
    --u-scene-line: var(--u-border-color);
    --u-scene-paper: var(--u-bg-color);
    --u-scene-primary: var(--u-chart-color-4);
    --u-scene-accent: var(--u-chart-color-1);
    --u-scene-ok: var(--u-success-color-strong);
    --u-scene-warn: var(--u-warning-color-strong);
    --u-scene-alarm: var(--u-danger-color-strong);
    --u-scene-info: var(--u-info-color-strong);
  }
  svg {
    margin-inline: auto;
    font-family: inherit;
  }
`;
