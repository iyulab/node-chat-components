// 서식 블록을 켜는 진입점 — import 하면 `formdown` 펜스가 적을 수 있는 서식이 되고, 모델에게 주는 글에 쓰는 법이 실린다.
// 엔진은 앱이 설치한다: `npm install @formdown/ui @formdown/core`.
import { ElementPromptBuilder } from '../utilities/PromptBuilder.js';
import schema from '../components-extra/UFormBlock.schema.js';

ElementPromptBuilder.instance.addFence(schema);

export * from '../components-extra/UFormBlock.js';
