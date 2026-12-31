import { resolve } from 'path';
import { existsSync, readFileSync } from 'fs';
import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';
import stripCssComments from '@iyulab/components/plugins/vite-plugin-strip-css-comments.js';
import react, { toSourceTarget } from "@iyulab/components/plugins/vite-plugin-react-wrapper.js"
import raw from '@iyulab/components/plugins/vite-plugin-glob-resolve.js';

/**
 * 빌드 엔트리 = `exports` 가 가리키는 소스 모듈 전부 — 키를 더하면 엔트리도 따라온다. 게시 워크플로는 빌드 전에 대상을
 * `./dist/` 로 바꾼다 — 그래도 같은 엔트리가 나와야 한다(`toSourceTarget`).
 */
const exportEntries: string[] = Object.values(
  JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf-8')).exports as Record<string, unknown>,
)
  .flatMap(v => (typeof v === 'string' ? [v] : typeof v === 'object' && v ? Object.values(v) : []))
  .filter((v): v is string => typeof v === 'string' && v.endsWith('.js') && !v.includes('*'))
  .map(v => resolve(__dirname, toSourceTarget(v).replace(/\.js$/, '.ts')))
  .filter(existsSync); // 생성물(`./react`)은 소스가 없다

export default defineConfig({
  // 개발용 서버 설정
  server: {
    port: 5174,
    open: 'tests/index.html',
  },

  // 빌드 설정
  build: {
    target: 'esnext',
    outDir: 'dist',
    emptyOutDir: true,
    copyPublicDir: false,
    minify: false,
    lib: {
      entry: [...new Set([resolve(__dirname, 'src/index.ts'), ...exportEntries])],
      formats: ['es'],
      fileName: (format, entry) => {
        return format === 'es' ? `${entry}.js` : `${entry}.${format}.js`;
      }
    },
    rolldownOptions: {
      external: [
        // 형제 패키지는 밖에 둔다 — 단 `?inline` 시트는 글자로 묶는다(소비자의 번들러가 그 물음표를 모른다).
        /^@iyulab(?!.*\?inline$).*/,
        /^@formdown.*/,
        /^lit.*/,
        /^chart.js.*/,
        /^marked.*/,
        /^highlight.js.*/,
        /^katex.*/,
        /^mermaid.*/,
      ],
      output: {
        preserveModules: true,
        preserveModulesRoot: 'src',
      },
      treeshake: true,
    }
  },
  plugins: [
    // `css` 템플릿 안 주석은 문자열이라 번들러가 지우지 못한다 — 정본 플러그인으로 걷는다(components `plugins/`).
    stripCssComments(),
    dts({
      include: ['src/**/*'],
    }),
    react({
      input: 'src',
      output: 'react',
      // 엔진을 따로 설치해야 하는 블록 — 묶음 진입점에 넣으면 쓰지 않는 앱도 그 엔진을 찾는다.
      exclude: ['src/components-extra/UChartBlock.ts', 'src/components-extra/UDiagramBlock.ts', 'src/components-extra/UFormBlock.ts', 'src/components-extra/USceneBlock.ts', 'src/components-extra/UWidgetBlock.ts'],
    }),
    raw(),
  ]
});