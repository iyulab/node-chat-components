import type { HLJSApi, LanguageFn } from 'highlight.js';
import { LazyModule } from './LazyModule.js';

/** 앱이 더한 언어 — 강조기가 도착하면 싣는다. */
const extraLanguages = new Map<string, LanguageFn>();
let loaded: HLJSApi | undefined;

/**
 * 코드 강조기 — 색을 입힐 코드가 처음 나올 때 불러온다. 모든 언어(약 1.1MB) 대신 highlight.js 의 «흔한 언어» 묶음에 답 글에
 * 자주 나오는 둘(PowerShell · Dockerfile)을 더했다. 나머지는 앱이 `registerCodeLanguage` 로 더한다.
 */
export const codeHighlighter = new LazyModule<HLJSApi>(async () => {
  const [{ default: hljs }, { default: powershell }, { default: dockerfile }] = await Promise.all([
    import('highlight.js/lib/common'),
    import('highlight.js/lib/languages/powershell'),
    import('highlight.js/lib/languages/dockerfile'),
  ]);
  hljs.registerLanguage('powershell', powershell);
  hljs.registerLanguage('dockerfile', dockerfile);
  extraLanguages.forEach((language, name) => hljs.registerLanguage(name, language));
  return (loaded = hljs);
}, 'The code highlighter did not load; code blocks are shown without colours.');

/**
 * Adds a language to code blocks, beyond the common ones they know. Call it once at startup — blocks that are already
 * coloured are not drawn again.
 *
 * @example
 * import dart from 'highlight.js/lib/languages/dart';
 * registerCodeLanguage('dart', dart);
 */
export function registerCodeLanguage(name: string, language: LanguageFn): void {
  extraLanguages.set(name, language);
  loaded?.registerLanguage(name, language);
}
