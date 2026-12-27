/** 제목의 글자 → 쪽 안 링크가 쓰는 이름(GitHub 규칙: 소문자 · 글자/숫자/`_`/`-` 만 · 빈칸은 `-`). */
export function slugOf(text: string): string {
  return text.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '').replace(/ /g, '-');
}

/**
 * `#…` 가 가리키는 자리를 그려진 글에서 찾는다 — 제목의 이름, 그다음 `id` · `<a name>`(블록이 자기 섀도 안에 그린 것까지).
 * 브라우저는 섀도 DOM 안의 자리를 조각 주소로 찾지 못한다.
 */
export function findInPage(root: ParentNode, headings: readonly { text: string; element: HTMLElement }[], fragment: string): HTMLElement | undefined {
  let name = fragment;
  try {
    name = decodeURIComponent(fragment);
  } catch {
    // 풀리지 않는 `%` — 적힌 그대로 찾는다
  }
  if (name.trim() === '') return undefined;
  const wanted = slugOf(name);
  const taken = new Map<string, number>();
  for (const { text, element } of headings) {
    const slug = slugOf(text);
    const nth = taken.get(slug) ?? 0;
    taken.set(slug, nth + 1);
    if (wanted !== '' && wanted === (nth ? `${slug}-${nth}` : slug)) return element;
  }
  return named(root, name);
}

function named(root: ParentNode, name: string): HTMLElement | undefined {
  const quoted = CSS.escape(name);
  const here = root.querySelector<HTMLElement>(`[id="${quoted}"], a[name="${quoted}"]`);
  if (here) return here;
  for (const { shadowRoot } of root.querySelectorAll('*')) {
    const inside = shadowRoot && named(shadowRoot, name);
    if (inside) return inside;
  }
  return undefined;
}

/** 그 자리로 옮긴다. 초점도 함께 간다 — 다음 Tab 과 스크린리더의 다음 줄이 거기서 시작한다. */
export function goInPage(element: HTMLElement): void {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  element.scrollIntoView({ block: 'start', behavior: calm ? 'instant' : 'smooth' });
  if (element.tabIndex < 0) {
    element.tabIndex = -1;
    element.style.outline = 'none';
  }
  element.focus({ preventScroll: true });
}
