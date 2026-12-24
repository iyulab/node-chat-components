import type { ReferenceCitation, ReferenceSource } from '../types/References.js';
import { stripZeroWidth } from './sanitizers.js';

/** 코드 · 이스케이프한 괄호 · 링크도 링크 이름도 아닌 `[n]`. */
const MARK = /(?<!`)(`+)(?!`)[^]*?(?<!`)\1(?!`)|\\\[|\[(\d{1,3})\](?!\(|:|\[(?!\d{1,3}\]))/g;
const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/;

/**
 * 글의 `[n]` 을 인용으로 바꿉니다 — 표시를 글에서 걷고 그 자리를 `u-marked-block` 의 `refs` 로 돌려줍니다. 출처를 모르는
 * 번호와 코드 안의 `[n]` 은 글 그대로 둡니다.
 *
 * @param sourceOf - 번호의 출처. 없으면 `undefined`
 *
 * @example
 * const { value, refs } = citationsIn('The limit is 120 [1].', (n) => sources[n - 1]);
 */
export function citationsIn(text: string, sourceOf: (n: number) => ReferenceSource | undefined): { value: string; refs: ReferenceCitation[] } {
  const refs: ReferenceCitation[] = [];
  let value = '';
  let fence = '';
  stripZeroWidth(text).split('\n').forEach((line, at) => {
    if (at > 0) value += '\n';
    const mark = FENCE.exec(line);
    if (fence) {
      if (mark && mark[1][0] === fence[0] && mark[1].length >= fence.length && !mark[2].trim()) fence = '';
      value += line;
      return;
    }
    if (mark && !(mark[1][0] === '`' && mark[2].includes('`'))) {
      fence = mark[1];
      value += line;
      return;
    }
    let done = 0;
    for (const found of line.matchAll(MARK)) {
      const source = found[2] === undefined ? undefined : sourceOf(Number(found[2]));
      if (!source) continue;
      value += line.slice(done, found.index);
      done = found.index + found[0].length;
      refs.push({ startIndex: value.length, endIndex: value.length, label: found[2], sources: [source] });
    }
    value += line.slice(done);
  });
  return { value, refs };
}
