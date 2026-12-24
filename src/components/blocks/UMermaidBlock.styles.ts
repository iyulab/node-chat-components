import { css } from 'lit';

/** 그림의 색을 하우스 토큰에 잇는다. 시트가 없는 페이지에서는 엔진의 테마 색이 그대로 나온다(값이 비면 폴백을 쓴다). */
export const styles = css`
  :host {
    --mermaid-background: var(--u-bg-color);
    --mermaid-mainBkg: var(--u-primary-bg-color);
    --mermaid-nodeBorder: var(--u-primary-color);
    --mermaid-primaryBorderColor: var(--u-primary-color);
    --mermaid-lineColor: var(--u-txt-color-weak);
    --mermaid-signalColor: var(--u-txt-color-weak);
    --mermaid-textColor: var(--u-txt-color);
    --mermaid-primaryTextColor: var(--u-txt-color);
    --mermaid-strokeWidth: 1.5px;
    --mermaid-dropShadow: none;
  }
  /* 엔진은 sankey 의 띠를 바탕에 곱한다 — 어두운 바탕에서는 사라진다. */
  svg [style*='mix-blend-mode'] {
    mix-blend-mode: normal !important;
  }
`;
