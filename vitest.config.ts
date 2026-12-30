import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';

// 테스트 전용 설정. vite.config.ts의 빌드 플러그인을 로드하지 않도록
// vitest 전용 config를 분리한다 — 테스트 실행이 dist/를 건드리는
// 부작용을 막기 위함. (packages/components와 동일한 관례)
//
// - browser: 커스텀 엘리먼트의 lifecycle(connectedCallback microtask 등)은 실제
//   브라우저 엔진에서만 재현된다.
// - unit:    소스 규약 대조처럼 DOM 이 필요 없는 검사.
//
// ⚠**`include` 를 좁게 잡으면 그 밖의 테스트는 조용히 실행되지 않는다** — 실패가 아니라
// *부재*로 나타나므로 눈에 띄지 않는다. 프로젝트를 추가할 때 그 반대편도 함께 확인할 것.

/** 처음 쓸 때 불러오는 라이브러리들 — 미리 묶어 두지 않으면 시험 도중 Vite 가 새로 발견해 페이지를 다시 연다. */
const optimizeDeps = {
  include: ['katex', 'mermaid', '@formdown/ui', '@formdown/core', '@formdown/core/messages/ko', '@formdown/core/words/ko', '@iyulab/u-scene', '@iyulab/u-scene/engineering', 'highlight.js/lib/common', 'highlight.js/lib/languages/powershell', 'highlight.js/lib/languages/dockerfile', 'highlight.js/lib/languages/dart',
    ...['echarts/core', 'echarts/charts', 'echarts/components', 'echarts/renderers', '@formdown/core/format', '@formdown/core/parser'].map((name) => `@iyulab/u-widgets > ${name}`),
  ],
  // WebAssembly 를 싣는 패키지 — 미리 묶으면 엔진 조각이 둘로 갈려 뜨지 않는다(앱의 개발 서버도 같다 — README).
  exclude: ['@iyulab/declart-web'],
};

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          include: ['tests/**/*.test.ts'],
          exclude: ['tests/browser/**'],
          environment: 'node',
        },
      },
      {
        optimizeDeps,
        test: {
          name: 'browser',
          // 직렬 — 파일마다 브라우저 페이지가 함께 뜨면 여유 메모리가 바닥나 시험이 «timed out waiting for click»·
          // «Failed to fetch dynamically imported module» 로 비결정적으로 죽는다(메모리가 적은 기계에서 병렬은 여유를 바닥까지 끌어내렸다).
          fileParallelism: false,
          include: ['tests/browser/**/*.test.ts'],
          browser: {
            enabled: true,
            provider: playwright({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } }),
            // headless 고정 — 헤드 있는 창은 OS 표시 배율에 물려 얇은 테두리가 장치 픽셀로 스냅된다(components 설정 주석 참조).
            instances: [{ browser: 'chromium', headless: true }],
          },
          // 고정 포트 이유는 packages/components/vitest.config.ts 참조 —
          // 이 머신의 Windows 동적 포트 제외 범위와 vitest 기본 포트가
          // 충돌해 EACCES 로 실패하던 것을 실측으로 확인했다.
          api: { host: '127.0.0.1', port: 41503 },
        },
      },
      {
        // WebKit 표본 — 키보드 축만. 게시 전 전체 검증에서 `npm run test:webkit` 으로 돈다. 전 파일 실측(2026-11)에서 제품 차이는 0 —
        // 갈린 것은 CDP 시험 · WebKit 의 겹침 스크롤바(폭 0, macOS 처럼) · 계산된 글꼴 이름의 따옴표 표기뿐이었다.
        optimizeDeps,
        test: {
          name: 'webkit',
          include: ['thread', 'answers', 'ask-block', 'conversation', 'tool-group', 'diagram-block', 'widget-block', 'scene-block', 'form-block', 'mermaid-block', 'table-block-sort-keyboard', 'table-block-toolbar-buttons', 'new-tab-link-name', 'prompt-pickers', 'focus-before-render'].map((name) => `tests/browser/${name}.browser.test.ts`),
          browser: {
            enabled: true,
            provider: playwright(),
            instances: [{ browser: 'webkit', headless: true }],
          },
          api: { host: '127.0.0.1', port: 41515 },
          isolate: true,
          fileParallelism: false,
        },
      },
    ],
  },
});
