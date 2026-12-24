/**
 * 그림 엔진이 돌려준 SVG 글자를 «아무것도 실행하거나 요청하지 못하는» 노드로 바꾼다.
 *
 * 그림의 글자는 모델이 쓴 선언에서 온다. 엔진이 이스케이프하지만, 문서에 넣는 자리에서 한 번 더 거른다 — 그림에 필요한
 * 요소만 남기고(거부 목록이 아니라 허용 목록), 이벤트 속성 · `style` · 그림 밖을 가리키는 참조를 뗀다.
 */
const ELEMENTS = new Set([
  'svg', 'g', 'defs', 'title', 'desc', 'path', 'polygon', 'polyline', 'line', 'rect', 'circle', 'ellipse', 'text', 'tspan',
  'marker', 'clippath', 'mask', 'pattern', 'lineargradient', 'radialgradient', 'stop',
]);

const SVG_NS = 'http://www.w3.org/2000/svg';

/** 값 안에서 무언가를 불러오는 함수 — 그림 안을 가리키는 것(`url(#…)`)만 남긴다. 역슬래시는 이름을 숨기는 데 쓰인다. */
const LOADS = /(?:url|src|image(?:-set)?)\(\s*(?!['"]?#)|\\/i;

/** `styles` 를 주면 `style` 속성을 담아 두었다가 돌려준다 — 떼고 싣지 않으면 페이지의 CSP 가 막는다. */
function clean(element: Element, styles?: Map<Element, string>): void {
  for (const child of [...element.children]) {
    const known = child.namespaceURI === SVG_NS;
    if (known && child.localName === 'a') {
      // 링크는 걷고 그 안의 그림은 남긴다 — 답 글의 링크는 앱이 정하는 길을 지나야 한다.
      clean(child, styles);
      child.replaceWith(...child.childNodes);
    } else if (!known || !ELEMENTS.has(child.localName.toLowerCase())) child.remove();
    else clean(child, styles);
  }
  for (const attribute of [...element.attributes]) {
    const name = attribute.localName.toLowerCase();
    const outside = name === 'href' ? !attribute.value.trim().startsWith('#') : LOADS.test(attribute.value);
    if (name === 'style' && styles && !outside) styles.set(element, attribute.value);
    if (name.startsWith('on') || name === 'style' || outside) element.removeAttributeNode(attribute);
  }
}

/**
 * SVG 문서면 걸러진 요소를, 아니면 `null` 을 돌려준다.
 *
 * @param options.styles 엔진이 `style` 속성으로 색을 싣는다 — 버리지 않고, 불러오는 것이 없을 때만 CSSOM 으로 옮긴다.
 */
export function safeSvg(markup: string, options: { styles?: boolean } = {}): SVGSVGElement | null {
  const parsed = new DOMParser().parseFromString(markup, 'image/svg+xml');
  const root = parsed.documentElement;
  if (root.localName !== 'svg' || root.namespaceURI !== SVG_NS || parsed.getElementsByTagName('parsererror').length > 0) return null;
  const styles = options.styles ? new Map<Element, string>() : undefined;
  clean(root, styles);
  const svg = document.adoptNode(root) as unknown as SVGSVGElement;
  styles?.forEach((text, element) => { (element as SVGElement).style.cssText = text; });
  return svg;
}
