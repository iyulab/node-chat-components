import { css, unsafeCSS } from 'lit';
// 위젯 토큰을 하우스 토큰에 잇는 시트 — 문서에 싣는 것은 섀도 안에 닿지 않으므로 빌드 때 이 블록 안에 넣는다.
import bridge from '@iyulab/u-widgets/themes/components.css?inline';

export const styles = [unsafeCSS(bridge), css`
  u-widget {
    display: block;
    min-width: 0;
  }
`];
