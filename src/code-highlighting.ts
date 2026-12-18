// 코드 강조를 켜는 진입점 — import 하면 코드 블록이 색을 입는다(highlight.js 는 첫 코드가 나올 때 불러온다).
// 요소만 깊은 경로로 import 하는 앱은 이것을 한 번 import 한다. 패키지 루트(배럴)는 이것을 함께 싣는다.
import { codeHighlighter, withExtraLanguages } from './utilities/codeHighlighter.js';

/**
 * 흔한 언어 묶음(highlight.js `lib/common`)에 답 글에 자주 나오는 둘(PowerShell · Dockerfile)을 더한다. 나머지는
 * `registerCodeLanguage` 로.
 */
codeHighlighter.provide(async () => {
  const [{ default: hljs }, { default: powershell }, { default: dockerfile }] = await Promise.all([
    import('highlight.js/lib/common'),
    import('highlight.js/lib/languages/powershell'),
    import('highlight.js/lib/languages/dockerfile'),
  ]);
  hljs.registerLanguage('powershell', powershell);
  hljs.registerLanguage('dockerfile', dockerfile);
  return withExtraLanguages(hljs);
});
