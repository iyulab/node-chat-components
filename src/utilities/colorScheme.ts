/** 요소가 놓인 자리의 밝기 — 상속되는 `color-scheme` 을 읽는다(`:root[theme="dark"]` 와 일부만 어둡게 한 자리 모두). */
export function schemeOf(element: Element): 'light' | 'dark' {
  const scheme = getComputedStyle(element).colorScheme;
  if (!scheme.includes('dark')) return 'light';
  if (!scheme.includes('light')) return 'dark';
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** 페이지의 테마 속성이나 시스템 밝기가 바뀌면 부른다. 돌려준 함수로 그만둔다. */
export function onSchemeChange(listener: () => void): () => void {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['theme'] });
  const system = matchMedia('(prefers-color-scheme: dark)');
  system.addEventListener('change', listener);
  return () => {
    observer.disconnect();
    system.removeEventListener('change', listener);
  };
}
