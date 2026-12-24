import { css } from 'lit';

/** 자료의 답과 문서의 답이 함께 쓰는 틀 */
export const answerStyles = css`
  :host {
    display: block;
    min-width: 0;
  }
  .base,
  .branch {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }
`;
