// 그림 펜스의 계약 — 모델에게 주는 글과, 모델이 쓴 선언에서 그려도 되는 것을 가리는 규칙. 요소도 엔진도 부르지 않아
// 브라우저가 없는 곳(글을 짓고 검사하는 서버)에서 쓴다. 그리는 것은 `./blocks/*` 다.
export { default as diagramFence } from './components-extra/UDiagramBlock.schema.js';
export { default as sceneFence } from './components-extra/USceneBlock.schema.js';
export { default as widgetFence } from './components-extra/UWidgetBlock.schema.js';
export type { FenceBlockSchema } from './utilities/PromptBuilder.js';
export { readWidgetSpec, type ReadWidget } from './utilities/widgetSpec.js';
export { buildScene, readScene, type ScenePreset } from './utilities/sceneSpec.js';
