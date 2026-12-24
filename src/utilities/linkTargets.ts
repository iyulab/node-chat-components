import { sanitizeHref } from './sanitizers.js';

/**
 * 모델이 쓴 링크 주소를 앱이 풀어 준다. 프로토콜 검사를 거친 `href` 를 받아 이끌 주소를 돌려준다 —
 * `null`(또는 `undefined`)이면 그 링크는 갈 데가 없는 것이고, 링크가 아니라 글자로 그려진다.
 */
export type LinkResolver = (href: string) => string | null | undefined;

/**
 * 마크다운 링크의 주소를 푸는 자리 — 페이지 전체에 하나다(이미지 출처 정책과 같은 범위).
 *
 * 다른 문서에서 온 글의 상대 주소(`guide.md` · `#install`)는 이 페이지의 주소를 기준으로 풀려 없는 화면을 가리킨다.
 * 이동을 막는 것(`link-activate`)만으로는 여전히 누를 수 있는 링크로 보이고 읽힌다.
 */
let resolver: LinkResolver | undefined;

/**
 * 마크다운 링크(표 셀 안까지)의 주소를 푸는 함수를 정합니다. 렌더하기 전에 한 번 부르세요 —
 * 이미 그려진 블록은 다음 렌더 때 따릅니다. `undefined` 면 쓰인 주소 그대로입니다(기본값).
 *
 * 돌려준 주소도 프로토콜 검사를 거칩니다. 링크를 그리는 동안 불리므로 가볍고 부수효과가 없어야 합니다.
 *
 * @example
 * // 절대 주소만 링크로, 나머지는 글자로
 * setLinkResolver((href) => (/^[a-z][a-z0-9+.-]*:/i.test(href) ? href : null));
 * // 저장소 문서의 상대 주소를 그 저장소로
 * setLinkResolver((href) => new URL(href, 'https://example.com/docs/').href);
 */
export function setLinkResolver(resolve?: LinkResolver): void {
  resolver = resolve;
}

/** 현재 링크 풀이 함수를 돌려줍니다(`undefined` = 쓰인 주소 그대로). */
export function getLinkResolver(): LinkResolver | undefined {
  return resolver;
}

/** 모델이 쓴 링크 주소 → 프로토콜 검사를 거친 주소. 갈 데가 없으면 `null`(글자로 그릴 것). */
export function resolveLinkTarget(href: string): string | null {
  const safe = sanitizeHref(href);
  if (!resolver) return safe;
  const target = resolver(safe);
  return target == null ? null : sanitizeHref(target);
}
