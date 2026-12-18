import type { HLJSApi, LanguageFn } from 'highlight.js';
import { LazyModule } from './LazyModule.js';

/** 앱이 더한 언어 — 강조기가 도착하면 싣는다. */
const extraLanguages = new Map<string, LanguageFn>();
let loaded: HLJSApi | undefined;

/**
 * 코드 강조기. 요소는 highlight.js 를 참조하지 않는다 — 번들러는 동적 import 도 따라가므로, 참조만 해도 쓰지 않는 앱의 빌드
 * 산출물에 그 청크(와 그 안의 바깥 주소)가 남는다. 켜는 것은 `code-highlighting` 진입점이고(배럴은 그것을 함께 싣는다),
 * 켜지 않으면 코드는 색 없이 그려진다.
 */
export const codeHighlighter = new LazyModule<HLJSApi>('The code highlighter did not load; code blocks are shown without colours.');

/** 진입점이 넘기는 강조기에 앱이 더한 언어를 싣는다. */
export function withExtraLanguages(hljs: HLJSApi): HLJSApi {
  extraLanguages.forEach((language, name) => hljs.registerLanguage(name, language));
  return (loaded = hljs);
}

/**
 * Adds a language to code blocks, beyond the common ones they know. Call it once at startup — blocks that are already
 * coloured are not drawn again. Colours need the `code-highlighting` entry (the package root brings it).
 *
 * @example
 * import dart from 'highlight.js/lib/languages/dart';
 * registerCodeLanguage('dart', dart);
 */
export function registerCodeLanguage(name: string, language: LanguageFn): void {
  extraLanguages.set(name, language);
  loaded?.registerLanguage(name, language);
}
