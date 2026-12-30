// 도식 블록을 켜는 진입점 — import 하면 `declart` 펜스가 도식이 되고, 모델에게 주는 글에 쓰는 법이 실린다.
// 엔진은 앱이 설치한다: `npm install @iyulab/declart-web`.
import { ElementPromptBuilder } from '../utilities/PromptBuilder.js';
import schema from '../components-extra/UDiagramBlock.schema.js';

ElementPromptBuilder.instance.addFence(schema);

export * from '../components-extra/UDiagramBlock.js';
