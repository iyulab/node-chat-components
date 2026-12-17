/** highlight.js 는 이 진입점의 타입을 `exports` 에 걸지 않았다 — 같은 API 의 «흔한 언어» 묶음이다. */
declare module 'highlight.js/lib/common' {
  import type { HLJSApi } from 'highlight.js';
  const hljs: HLJSApi;
  export default hljs;
}
