// 위젯 블록을 켜는 진입점 — import 하면 `u-widget` 펜스가 차트 · 지표가 되고, 모델에게 주는 글에 쓰는 법이 실린다.
// 엔진은 앱이 설치한다: `npm install @iyulab/u-widgets echarts`.
import { ElementPromptBuilder } from '../utilities/PromptBuilder.js';
import schema from '../components-extra/UWidgetBlock.schema.js';

ElementPromptBuilder.instance.addFence(schema);

export * from '../components-extra/UWidgetBlock.js';
