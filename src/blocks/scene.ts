// 공학 장면 블록을 켜는 진입점 — import 하면 `u-scene` 펜스가 그림이 되고, 모델에게 주는 글에 쓰는 법이 실린다.
// 엔진은 앱이 설치한다: `npm install @iyulab/u-scene`.
import { ElementPromptBuilder } from '../utilities/PromptBuilder.js';
import schema from '../components-extra/USceneBlock.schema.js';

ElementPromptBuilder.instance.addFence(schema);

export * from '../components-extra/USceneBlock.js';
