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

function clean(element: Element): void {
  for (const child of [...element.children]) {
    if (child.namespaceURI !== SVG_NS || !ELEMENTS.has(child.localName.toLowerCase())) child.remove();
    else clean(child);
  }
  for (const attribute of [...element.attributes]) {
    const name = attribute.localName.toLowerCase();
    const outside = name === 'href' ? !attribute.value.trim().startsWith('#') : /url\(\s*(?!['"]?#)/i.test(attribute.value);
    if (name.startsWith('on') || name === 'style' || outside) element.removeAttributeNode(attribute);
  }
}

/** SVG 문서면 걸러진 요소를, 아니면 `null` 을 돌려준다. */
export function safeSvg(markup: string): SVGSVGElement | null {
  const parsed = new DOMParser().parseFromString(markup, 'image/svg+xml');
  const root = parsed.documentElement;
  if (root.localName !== 'svg' || root.namespaceURI !== SVG_NS || parsed.getElementsByTagName('parsererror').length > 0) return null;
  clean(root);
  return document.importNode(root, true) as unknown as SVGSVGElement;
}
