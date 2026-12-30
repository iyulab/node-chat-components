import { describe, it, expect, beforeEach, beforeAll } from 'vitest';

/**
 * **WCAG 2.2 SC 2.5.8 Target Size (Minimum) — 24×24 CSS px** 게이트.
 *
 * `@iyulab/components` 의 같은 이름 파일에서 이식했다. 판정 규칙·간격 예외
 * 모델링·전수 대응 단언은 **같은 형태**이고, 다른 것은 이 패키지의 구성뿐이다. 왜 그렇게
 * 생겼는지의 근거는 그쪽 파일 머리말이 정본이므로 여기서 되풀이하지 않는다 — 여기에는
 * **이 패키지에서만 참인 것**만 적는다.
 *
 * ## ⚠ 이 패키지에서 다른 점 — 엔트리가 둘이다
 *
 * `exports` 가 `.` 말고 **`./extra`** 도 공개한다(chart·images·map·video). 배럴 하나만
 * 임포트하면 그 넷이 **등록되지 않은 채** 도출에서 빠지고, 그러면 「전수 대응」 단언이
 * *"분류표가 완전하다"* 고 **거짓으로** 말한다. ⇒ 둘 다 임포트한다.
 *
 * ## ⚠ 이 패키지의 타깃은 대부분 «블록 안의 부수 컨트롤»이다
 *
 * 대화 블록 자체는 표시물이라 포인터 타깃이 아니고, 재야 할 것은 그 안의 복사 버튼·참조
 * 배지·카드 링크처럼 **사용자가 활성화하는 것**이다. 그래서 `targets()` 를 쓰는 픽스처
 * 비중이 `components` 보다 높다.
 */

const MIN = 24;

interface Measured {
  w: number;
  h: number;
  cx: number;
  cy: number;
}

function measure(el: Element): Measured {
  const r = el.getBoundingClientRect();
  return { w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
}

/** SC 2.5.8 «간격 예외» — 중심 간 거리가 24px 이상이면 24px 원이 겹치지 않는다. */
function spacingSatisfied(target: Measured, others: Measured[]): boolean {
  return others.every((o) => Math.hypot(target.cx - o.cx, target.cy - o.cy) >= MIN);
}

type Verdict = 'meets-size' | 'exempt-by-spacing' | 'undersized';

function judge(target: Measured, others: Measured[]): Verdict {
  if (target.w >= MIN && target.h >= MIN) return 'meets-size';
  return spacingSatisfied(target, others) ? 'exempt-by-spacing' : 'undersized';
}

/**
 * 섀도 DOM 안쪽에서 셀렉터로 고른다.
 *
 * ⚠`components` 쪽 게이트는 `part` 로 고르는 헬퍼를 따로 두지만 **여기서는 쓰지 않는다** —
 * 이 패키지의 타깃은 대부분 `part` 가 붙지 않은 내부 컨트롤(`button.nav-button` ·
 * `a.caption` · `th`)이라 셀렉터 하나로 충분하다. 쓰지 않는 헬퍼를 «나중에 쓸지도»로
 * 남겨 두면 그것이 곧 고아 코드다.
 */
function inShadow(host: Element, sel: string): Element[] {
  const root = (host as HTMLElement & { shadowRoot?: ShadowRoot }).shadowRoot;
  return root ? Array.from(root.querySelectorAll(sel)) : [];
}

/**
 * 🔴**hit-test 축**(세 게이트 공통) — 타깃의 중심과 1px 안쪽 네 가장자리를 실제로 누르면 그 타깃이 받는가.
 *
 * `getBoundingClientRect` 는 조상의 `overflow` 가 자른 부분도, 닫혀서 보이지 않는 요소의 박스도 그대로 보고한다 — 크기만
 * 재면 ***보이지도 눌리지도 않는 타깃이 통과한다.*** 실제로 그랬다: components 게이트의 `u-input` 접미 아이콘(좁은 필드에서
 * 밖으로 밀려나 잘렸다)과, 닫힌 채 띄운 대화상자 픽스처(닫기 버튼 중심을 누르면 `body` 가 받았다).
 *
 * - **사용자가 스크롤로 닿을 수 있으면 닿는 것이다** — 점마다, 그 점이 보이도록 `overflow: auto|scroll` 조상과 창만 스크롤한
 *   뒤 잰다(표·시트·블록이 러너의 좁은 뷰포트를 넘어 `elementFromPoint` 가 `null` 을 돌려줬고, 뷰포트보다 넓은
 *   타깃은 양 끝을 한 화면에 담을 수 없다). `overflow: hidden|clip` 조상은 사용자가 움직일 수 없으므로 **건드리지 않는다** —
 *   `scrollIntoView` 는 그것까지 스크롤해 잘린 타깃을 통과시킨다. 움직인 스크롤은 점마다 돌려놓는다.
 * - 판정은 타깃이 속한 트리(`getRootNode()`)에서 한다. 그 트리로 retarget 되어 **호스트**가 돌아오면, 그 점이 타깃 안
 *   `<slot>` 에 꽂힌 라이트 DOM 내용 위일 때 타깃이 받은 것으로 센다(링크 안에 꽂힌 글자 등).
 * - ⚠**이웃 타깃이 받은 것은 봐주지 않는다.** 붙어 있는 격자 셀의 경계선 때문에 가장자리를 이웃에 양보하는 면제를
 *   시험해 봤지만, 네거티브 컨트롤로 끄자 **어떤 픽스처도 빨개지지 않았다** — 셀 가장자리의 불일치는 경계선이
 *   아니라 뷰포트 밖이었다. 쓰이지 않는 면제는 조용한 미탐이라 걷어냈다. 필요해지면 그 픽스처가 빨강으로 알린다.
 *
 * ⚠이 헬퍼는 세 게이트(components · chat-components · data-components)에 **같은 코드로** 한 벌씩 있다 — 고치면 셋 다.
 */
type HitPoint = readonly [name: string, fx: number, fy: number, ox: number, oy: number];

const HIT_POINTS: HitPoint[] = [
  ['중심', 0.5, 0.5, 0, 0],
  ['왼', 0, 0.5, 1, 0],
  ['오른', 1, 0.5, -1, 0],
  ['위', 0.5, 0, 0, 1],
  ['아래', 0.5, 1, 0, -1],
];

function describeEl(el: Element | null): string {
  if (!el) return 'null';
  const cls = el.getAttribute('class');
  return `${el.localName}${cls ? `.${cls.split(' ')[0]}` : ''}`;
}

function unreachablePoints(el: Element): Array<{ point: string; hit: string }> {
  const root = el.getRootNode() as Document | ShadowRoot;
  const host = root instanceof ShadowRoot ? root.host : null;
  const at = (p: HitPoint): [number, number] => {
    const r = el.getBoundingClientRect();
    return [r.left + r.width * p[1] + p[3], r.top + r.height * p[2] + p[4]];
  };
  const misses: Array<{ point: string; hit: string }> = [];
  for (const p of HIT_POINTS) {
    const restore = revealPoint(el, () => at(p));
    try {
      const [x, y] = at(p);
      const hit = root.elementFromPoint(x, y);
      const ok = !!hit && (hit === el || el.contains(hit) || (hit === host && slottedContentAt(el, x, y)));
      if (!ok) misses.push({ point: p[0], hit: describeEl(hit) });
    } finally {
      restore();
    }
  }
  return misses;
}

/** 평탄 트리의 부모 — 슬롯에 꽂혔으면 그 슬롯, 섀도 루트면 그 호스트. */
function flatParent(node: Node): Element | null {
  const slot = (node as Element).assignedSlot;
  if (slot) return slot;
  const parent = node.parentNode;
  if (parent instanceof ShadowRoot) return parent.host;
  return parent instanceof Element ? parent : null;
}

/** 그 점이 보이도록 사용자가 스크롤할 수 있는 조상과 창을 움직인다. 돌려놓는 함수를 돌려준다. */
function revealPoint(el: Element, point: () => [number, number]): () => void {
  const moved: Array<[Element, number, number]> = [];
  for (let a = flatParent(el); a && a !== document.documentElement && a !== document.body; a = flatParent(a)) {
    const cs = getComputedStyle(a);
    const canX = /auto|scroll/.test(cs.overflowX) && a.scrollWidth > a.clientWidth;
    const canY = /auto|scroll/.test(cs.overflowY) && a.scrollHeight > a.clientHeight;
    if (!canX && !canY) continue;
    const [x, y] = point();
    const box = a.getBoundingClientRect();
    const left = box.left + a.clientLeft;
    const top = box.top + a.clientTop;
    const before: [Element, number, number] = [a, a.scrollLeft, a.scrollTop];
    if (canX && (x < left || x >= left + a.clientWidth)) a.scrollLeft += x - (left + a.clientWidth / 2);
    if (canY && (y < top || y >= top + a.clientHeight)) a.scrollTop += y - (top + a.clientHeight / 2);
    if (a.scrollLeft !== before[1] || a.scrollTop !== before[2]) moved.push(before);
  }
  const wx = window.scrollX;
  const wy = window.scrollY;
  const [x, y] = point();
  const vw = document.documentElement.clientWidth;
  const vh = document.documentElement.clientHeight;
  const dx = x < 0 || x >= vw ? x - vw / 2 : 0;
  const dy = y < 0 || y >= vh ? y - vh / 2 : 0;
  if (dx || dy) window.scrollBy(dx, dy);
  return () => {
    window.scrollTo(wx, wy);
    for (const [a, l, t] of moved.reverse()) {
      a.scrollLeft = l;
      a.scrollTop = t;
    }
  };
}

/**
 * 🔴**포인터 고아** — 포인터 커서를 보이는데 상호작용 요소가 아닌 것(클릭 핸들러만 가진 `div` 따위). 이 게이트의 대상 도출은
 * 픽스처의 `targets` 선택자에 기대므로 **선택자 밖의 클릭 대상은 크기 판정 전에 시야에서 사라진다** — 그리고 그런 요소는 대개
 * 키보드로도 닿지 않는다(SC 2.1.1). u-widgets e2e 게이트가 인용 링크 `div` 로 실측한 부류다.
 *
 * - 가장 바깥 요소만 센다(자식은 커서를 상속한다). 섀도 루트 안까지 내려간다. `display: none` 인 가지는 건너뛴다 —
 *   숨긴 요소도 계산된 커서를 돌려주므로, 거르지 않으면 보이지 않는 라벨에 발화한다(`u-radio` 의 빈 필드 머리 실측).
 * - **상호작용으로 치는 것**: 네이티브 컨트롤 · 링크 · `summary` · `tabindex` 를 가진 것(로빙 그룹의 `-1` 조각 포함) · 위젯 역할 ·
 *   `label`(누르면 컨트롤을 활성화·포커스하는 대리자 — 키보드는 컨트롤 자신으로 간다) ·
 *   **섀도 안에(몇 겹이든) 상호작용 요소를 가진 커스텀 엘리먼트 호스트** · **컨트롤을 품은 래퍼**(누를 면 확장).
 * - 🔴**면제는 컨트롤 «안쪽» 으로만 물려준다** — `tabindex` 만 가진 컨테이너(격자 호스트)는 자기만 면제되고 자손은 따로 잰다.
 * - ⚠원리적 한계 둘: 키 처리가 실제로 있는지는 재지 못한다(역할·탭인덱스의 «존재» 만 본다) · 컨트롤을 품었지만 **다른 동작**을
 *   하는 래퍼(정렬하는 머리 칸이 메뉴 버튼을 품는 경우)는 래퍼 면제에 가려진다.
 * - 지목됐지만 아직 고치지 않은 것은 게이트마다 `POINTER_ORPHAN_PINS` 에 이유와 함께 둔다(크기 핀과 같은 규율).
 */
const POINTER_INTERACTIVE =
  'button, a[href], input, select, textarea, summary, [tabindex], [contenteditable=""], [contenteditable="true"], ' +
  '[role="button"], [role="link"], [role="checkbox"], [role="radio"], [role="switch"], [role="tab"], ' +
  '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="option"], [role="slider"], ' +
  '[role="treeitem"], [role="gridcell"], [role="spinbutton"], [role="combobox"]';

function pointerOrphans(root: Element): string[] {
  const found = new Set<string>();
  // 섀도 안의 섀도까지 본다 — 링크를 감싼 래퍼(`<u-sidebar-link>` → `<u-link>` → `<a>`)는 컨트롤이 두 겹 아래에 있다.
  const interactiveHost = (el: Element): boolean => {
    const sr = (el as HTMLElement & { shadowRoot?: ShadowRoot }).shadowRoot;
    if (!sr) return false;
    if (sr.querySelector(POINTER_INTERACTIVE)) return true;
    return Array.from(sr.querySelectorAll('*')).some((d) => d.localName.includes('-') && interactiveHost(d));
  };
  const visit = (el: Element, parentPointer: boolean, insideInteractive: boolean): void => {
    const style = getComputedStyle(el);
    if (style.display === 'none') return;
    const pointer = style.cursor === 'pointer';
    const control = el.matches(POINTER_INTERACTIVE.replace('[tabindex], ', '')) || el.localName === 'label';
    // 컨트롤을 품은 «누를 면 확장» 래퍼(별점 기호 줄 · 슬라이더 트랙)는 고아가 아니다 — 키보드는 안의 컨트롤로 간다.
    //   ⚠그래서 «컨트롤을 품었지만 다른 동작을 하는» 래퍼(머리 칸이 정렬하면서 메뉴 버튼을 품는 경우)는 원리적으로 못 잡는다.
    const wrapsControl = !!el.querySelector(POINTER_INTERACTIVE);
    const interactive = insideInteractive || control || el.matches('[tabindex]') || interactiveHost(el) || wrapsControl;
    if (pointer && !parentPointer && !interactive) found.add(describeEl(el));
    // 🔴면제는 «컨트롤 안쪽» 에만 물려준다 — 포커스를 받는 «컨테이너»(`tabindex` 를 가진 격자 호스트 따위) 아래를 통째로
    //   면제하면 그 안의 클릭 전용 조각이 전부 가려진다(flex-table 정렬 헤더가 호스트의 `tabindex=0` 뒤에 숨었다).
    const sr = (el as HTMLElement & { shadowRoot?: ShadowRoot }).shadowRoot;
    for (const child of Array.from(sr ? [...sr.children, ...el.children] : el.children)) {
      visit(child, pointer, insideInteractive || control);
    }
  };
  visit(root, false, false);
  return [...found].sort();
}

/** 타깃 안 `<slot>` 에 꽂힌 라이트 DOM 내용 중 그 점을 덮는 것이 있는가. */
function slottedContentAt(el: Element, x: number, y: number): boolean {
  for (const slot of Array.from(el.querySelectorAll('slot'))) {
    for (const n of slot.assignedNodes({ flatten: true })) {
      let rects: DOMRect[];
      if (n instanceof Element) {
        rects = [n.getBoundingClientRect()];
      } else {
        const range = document.createRange();
        range.selectNodeContents(n);
        rects = Array.from(range.getClientRects());
      }
      if (rects.some((q) => x >= q.left && x <= q.right && y >= q.top && y <= q.bottom)) return true;
    }
  }
  return false;
}

// ---------------------------------------------------------------------------
// 규칙 — 손으로 쓴다 (도출할 수 없는 우리 지식)
// ---------------------------------------------------------------------------

/**
 * 포인터 타깃이 아닌 것 — 대화 스트림에 그려지는 **표시물**과 레이아웃 컨테이너.
 * 사용자가 «활성화»하는 영역이 아니므로 자를 대면 정당한 블록 전건에 발화한다.
 */
const NOT_A_TARGET = new Set<string>([
  // 표시 전용 — 사용자가 활성화하는 영역이 없다.
  'u-element-block', 'u-text-block', 'u-message', 'u-video-block', 'u-mermaid-block',

  // 🔴**타깃이 «형제 컴포넌트»인 것 — 그 크기는 `@iyulab/components` 의 계약이다.**
  //   `u-code-block` 은 `u-copy-button`, `u-chart-block`·`u-prompt` 는 `u-button` 을 놓을
  //   뿐이고 치수를 정하지 않는다. 여기서 또 재면 판정이 두 곳으로 갈려 드리프트하고,
  //   우리가 고칠 수 없는 미달이 이 스위트를 빨갛게 만든다. 그쪽 게이트가 이미 잰다.
  'u-code-block', 'u-chart-block', 'u-prompt',

  // 🔴**SC 2.5.8 「인라인」 예외** — 마크다운 본문 안의 링크는 문장 안에 놓이고 그 크기는
  //   본문 `line-height` 가 정한다. 자를 대면 ***정당한 산문에 전건 발화***한다.
  'u-marked-block',
]);

/**
 * 타깃을 «갖고 있지만» 아직 대표 픽스처를 쓰지 않은 것.
 * ⚠**이 목록은 「통과」가 아니라 「미판정」이다.**
 */
const NEEDS_FIXTURE = new Set<string>([
  // (비어 있다) `u-file-block` 이 마지막이었다 — 그 타깃은 카드를 눌러 미리보기를 연 뒤에만
  // 렌더되는데, 픽스처가 `prepare` 로 그 상태를 만들어 이제 잰다(아래 FIXTURES).
]);

/**
 * 🔴**측정 결과 미달인데 «치수를 올리는 것이 시각적 공개 계약 변경»이라 사람 판단이 필요한 것.**
 * 여기 있는 동안 이 파일은 그것을 **미달로 단언**하므로 스위트는 초록이고, 치수를 올리면
 * 빨개진다 — 그때 이 집합에서 빼는 것이 완료 신호다.
 */
const UNDERSIZED_PINS = new Set<string>([]);

/**
 * 🔴**SC 2.5.8 「인라인」 예외** — *"타깃이 문장 안에 있거나, 그 크기가 타깃 아닌 텍스트의
 * `line-height` 에 의해 제약되는 경우"* 는 규격이 명시적으로 면제한다.
 *
 * `u-ref-tag` 는 답변 본문 **문장 안에** 삽입되는 인용 배지다(마크다운 렌더가 `ref` 자리
 * 표시자를 이 태그로 바꾼다). 실측 **10×15** 인데, 이것을 24px 로 키우면 ***줄 높이를 밀어
 * 본문 조판이 깨진다*** — 규격이 이 예외를 둔 이유가 정확히 그것이다.
 *
 * ⚠**면제는 이름으로 좁게 준다** — 「인라인처럼 보이는 것」을 자동 판정하려면 문맥을 읽어야
 * 하고, 넓은 면제는 조용한 미탐이 된다(`u-widgets` 게이트가 같은 규칙을 같은 이유로 쓴다).
 * ⚠**면제해도 재기는 한다** — 픽스처를 유지하므로 실측값이 테스트 이름과 함께 보고된다.
 */
const INLINE_PROSE = new Set(['u-ref-tag']);

/**
 * 🔴**포인터 고아 핀** — `pointerOrphans` 가 지목했지만 아직 고치지 않은 것(`요소.첫클래스`). 여기 있는 동안 실측 단언이 그것을 건너뛴다.
 * 고치면 빼는 것이 완료 신호다. 새로 넣을 때는 왜 지금 고치지 않는지를 함께 적는다.
 */
const POINTER_ORPHAN_PINS = new Set<string>([
  // ✅비어 있다 — 도입 시점의 둘(이미지 썸네일 `div.slide` · 파일 카드 `div.card`)은 버튼으로 바꿔 해소했다.
]);

interface Fixture {
  html: string;
  /** 이 픽스처 안의 «타깃»들. 생략하면 태그 자신. */
  targets?: (tag: string) => Element[];
  /**
   * 🔴**이 컴포넌트가 «타깃들 사이의 간격»을 스스로 소유하는가.** 기본값은 «간격 예외를
   * 쓰지 않는다»(크기로만 판정) — 고립 픽스처에 예외를 적용하면 무엇이든 통과한다.
   */
  spacingIsOurs?: true;
  /**
   * 판정하지 않지만 **간격 계산에는 넣는** 이웃 타깃. 간격 예외는 같은 상태의 타깃끼리만 재므로, 같은 픽스처에 함께 그려지는
   * 다른 상태의 타깃(열린 목록 바로 위의 툴바 단추 등)이 보이지 않으면 미달 타깃이 «간격 예외» 로 통과한다.
   */
  spacingNeighbors?: (tag: string) => Element[];
  /** 렌더가 비동기인 블록(마크다운 파싱·이미지 로드 등)을 위한 추가 대기(ms). */
  settle?: number;
  /**
   * 🔴**타깃이 «열린 상태»에서만 렌더되면 재기 전에 그 상태를 만든다**.
   * 닫힌 상태로 재면 타깃이 없으므로 «타깃 0개» 단언이 빨강을 낸다 — 그것이 정상이다.
   * ⚠사용자와 같은 경로(클릭·키)로 연다. 내부 상태를 직접 세우면 «그 경로로 열리는가»가
   * 빠지고, 열리지 않는 오버레이를 재고 통과하는 미탐이 된다.
   */
  prepare?: (host: Element) => Promise<void>;
  /**
   * 한 태그를 여러 상태로 잴 때 그 상태의 이름(테스트 이름에 붙는다).
   * 🔴**커버리지는 태그가 아니라 상태 단위로 센다** — 태그 단위로 세면 닫힌 상태 하나만 재도
   * «판정» 이 되어, 열린 상태의 타깃이 빠진 것을 아무것도 말하지 않는다(`u-images-block` 실례).
   */
  state?: string;
}

/** 실제로 재는 것 — 대표 픽스처와 그 안의 타깃. 한 태그에 상태가 여럿이면 배열로 둔다. */
const FIXTURES: Record<string, Fixture | Fixture[]> = {
  'u-ref-tag': {
    html: '<u-ref-tag href="https://example.com">1</u-ref-tag>',
    targets: () => inShadow(document.querySelector('u-ref-tag')!, 'a'),
  },
  'u-ref-card': {
    html: '<u-ref-card url="https://example.com" title="Title" snippet="Snippet"></u-ref-card>',
    targets: () => inShadow(document.querySelector('u-ref-card')!, 'a'),
  },
  'u-ref-block': {
    html: '<u-ref-block title="References"></u-ref-block>',
    targets: () => inShadow(document.querySelector('u-ref-block')!, 'button.header'),
  },
  'u-tool-block': {
    // 긴 출력이라 «나머지 보기» 까지 셋 — 줄 · 복사 · 나머지.
    html: '<u-tool-block label="Read" state="done" open></u-tool-block>',
    prepare: async (el) => { Object.assign(el, { output: 'a'.repeat(5000) }); await (el as HTMLElement & { updateComplete: Promise<unknown> }).updateComplete; await new Promise((r) => setTimeout(r, 50)); },
    targets: () => inShadow(document.querySelector('u-tool-block')!, 'button'),
  },
  'u-tool-group': {
    html: '<u-tool-group></u-tool-group>',
    prepare: async (el) => {
      const part = { type: 'tool', name: 'read', state: 'done' };
      Object.assign(el, { parts: [{ ...part, id: '1' }, { ...part, id: '2' }] }); await (el as HTMLElement & { updateComplete: Promise<unknown> }).updateComplete;
    },
    targets: () => inShadow(document.querySelector('u-tool-group')!, 'button'),
  },
  'u-reasoning-block': {
    html: '<u-reasoning-block value="Because." state="done"></u-reasoning-block>',
    targets: () => inShadow(document.querySelector('u-reasoning-block')!, 'button'),
  },
  'u-thread': {
    // 답하는 턴(멈추기) · 끝난 턴(과정 보기 · 복사 · 다시 묻기) · 실패한 턴(다시 묻기).
    html: '<u-thread></u-thread>',
    prepare: async (el) => {
      const turn = { question: 'Q', stages: [{ name: 'run' }], parts: [{ type: 'text', text: 'A' }] };
      Object.assign(el, { turns: [{ ...turn, id: '1', state: 'completed' }, { ...turn, id: '2', state: 'failed' }, { ...turn, id: '3', state: 'running' }] });
      await (el as HTMLElement & { updateComplete: Promise<unknown> }).updateComplete; await new Promise((r) => setTimeout(r, 50));
    },
    targets: () => inShadow(document.querySelector('u-thread')!, 'button, u-button, u-icon-button, u-copy-button'),
  },
  'u-data-answer': {
    html: '<u-data-answer></u-data-answer>',
    prepare: async (el) => {
      Object.assign(el, { text: 'A', question: 'Q', data: { periodIgnored: true, followUps: ['By item', 'By month'] } });
      await (el as HTMLElement & { updateComplete: Promise<unknown> }).updateComplete; await new Promise((r) => setTimeout(r, 50));
    },
    targets: () => inShadow(document.querySelector('u-data-answer')!, 'button, u-button'),
  },
  'u-document-answer': {
    // 구절 목록의 접기 · 긴 구절의 나머지 보기.
    html: '<u-document-answer></u-document-answer>',
    prepare: async (el) => {
      Object.assign(el, { text: 'A [1]', data: { citations: [{ n: 1, title: 'T', content: 'a word '.repeat(100) }] } });
      await (el as HTMLElement & { updateComplete: Promise<unknown> }).updateComplete; await new Promise((r) => setTimeout(r, 50));
    },
    targets: () => inShadow(document.querySelector('u-document-answer')!, 'summary, button'),
  },
  'u-ask-block': {
    html: '<u-ask-block></u-ask-block>',
    prepare: async (el) => {
      Object.assign(el, { ask: { type: 'ask', id: 'a', prompt: 'Go?', state: 'open', freeText: true, choices: [{ key: 'y', label: 'Yes' }, { key: 'n', label: 'No' }] } });
      await (el as HTMLElement & { updateComplete: Promise<unknown> }).updateComplete; await new Promise((r) => setTimeout(r, 50));
    },
    targets: () => inShadow(document.querySelector('u-ask-block')!, 'u-button:not([disabled])'),
  },
  'u-conversation-list': {
    html: '<u-conversation-list style="width:288px;height:300px" renamable></u-conversation-list>',
    prepare: async (el) => {
      Object.assign(el, { items: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }] });
      await (el as HTMLElement & { updateComplete: Promise<unknown> }).updateComplete; await new Promise((r) => setTimeout(r, 50));
    },
    // 줄 전체가 단추이고 그 끝에 메뉴가 얹힌다 — 줄의 끝을 누르면 메뉴가 받는 것이 맞아 줄은 재지 않는다(높이 44px).
    targets: () => inShadow(document.querySelector('u-conversation-list')!, 'u-icon-button, u-button'),
  },
  'u-conversation': {
    html: '<u-conversation style="width:380px;height:600px"></u-conversation>',
    prepare: async (el) => {
      Object.assign(el, { source: { open: async () => ({ turns: [] }), ask: async function* () {}, list: async () => ({ items: [] }) }, examples: [{ question: 'A?' }, { question: 'B?' }] });
      await (el as HTMLElement & { updateComplete: Promise<unknown> }).updateComplete; await new Promise((r) => setTimeout(r, 150));
    },
    targets: () => inShadow(document.querySelector('u-conversation')!, 'header u-icon-button, .hello button'),
  },
  'u-answer-rating': {
    html: '<u-answer-rating></u-answer-rating>',
    prepare: async (el) => {
      Object.assign(el, { reasons: ['Wrong', 'Too long'] });
      inShadow(el, '.bad').forEach((b) => (b as HTMLElement).click());
      await (el as HTMLElement & { updateComplete: Promise<unknown> }).updateComplete; await new Promise((r) => setTimeout(r, 50));
    },
    targets: () => inShadow(document.querySelector('u-answer-rating')!, 'u-icon-button, button, u-button'),
  },
  'u-map-block': {
    html: '<u-map-block lat="37.5" lng="127.0" label="Seoul"></u-map-block>',
    targets: () => inShadow(document.querySelector('u-map-block')!, 'a.caption'),
  },
  'u-ref-card-group': {
    // ⚠헤더(이전/다음)는 **카드가 둘 이상일 때만** 렌더된다 — 하나만 넣으면 `hidden` 이라
    //   0x0 이 나오고 그것을 «통과»로 읽으면 미탐이다(세 번 밟은 함정).
    html: '<u-ref-card-group>' +
      '<u-ref-card url="https://example.com/1" title="A"></u-ref-card>' +
      '<u-ref-card url="https://example.com/2" title="B"></u-ref-card>' +
      '</u-ref-card-group>',
    targets: () => inShadow(document.querySelector('u-ref-card-group')!, 'button.nav-button'),
    /* 🔴**`spacingIsOurs` 를 켜지 않는다 — 켰다가 네거티브 컨트롤이 침묵해서 껐다.**
       이전/다음 버튼은 헤더 **양 끝**에 있어 중심 간 거리가 실측 **354px** 다. 그러면 간격
       예외가 «크기와 무관하게» 항상 성립해, 버튼을 10×10 으로 줄여도 게이트가 초록이었다.
       ⇒ 판정 기준은 «우리가 배치를 소유하는가»가 아니라 ***«그 예외가 실제로 일하는가»*** 다:
       타깃이 서로 붙어 있어(별점 심볼·표 헤더 셀·썸네일) 크기로만 재면 정당한 배치에
       발화하는 경우에만 켠다. 멀리 떨어진 둘에 켜면 예외가 하는 일은 미탐뿐이다. */
  },
  'u-table-block': {
    // 정렬 버튼(헤더 칸을 채운다)이 우리 소유 타깃이다(다운로드 버튼은 형제 `u-button` 이다).
    // ⚠종전엔 클릭만 받는 `th` 를 쟀다 — 포인터 고아 검사가 «키보드로 닿지 않는다» 로 지목해 버튼으로 바꿨다.
    html: `<u-table-block headers='["A","B"]' rows='[["1","2"],["3","4"]]'></u-table-block>`,
    targets: () => inShadow(document.querySelector('u-table-block')!, 'th .sort-button'),
    spacingIsOurs: true,
    // 툴바(검색 · 내려받기 단추)는 머리 줄 바로 위에 같은 픽스처로 그려진다 — 판정하지 않지만 간격에는 넣는다.
    spacingNeighbors: () => inShadow(document.querySelector('u-table-block')!, '.toolbar-search, .toolbar-right u-button'),
  },
  'u-images-block': [
    {
      state: '썸네일',
      // 클릭 핸들러가 붙은 `.slide` 가 우리 소유 타깃이다.
      // ⚠항목 키는 `src` 다(`ImageItem`) — 종전 픽스처는 `url` 을 넘겨 **이미지 없이** 그려지고
      //   있었고, 셀렉터 `.thumb, .item` 은 현재 마크업에 없는 이름이었다(`img` 만 걸렸다).
      html: `<u-images-block items='[{"src":"data:image/gif;base64,R0lGODlhAQABAAAAACw="},` +
        `{"src":"data:image/gif;base64,R0lGODlhAQABAAAAACw="}]'></u-images-block>`,
      targets: () => inShadow(document.querySelector('u-images-block')!, '.slide'),
      spacingIsOurs: true,
      settle: 200,
    },
    {
      state: '라이트박스',
      // 🔴**가운데 장을 연다** — 이전/다음은 첫 장·끝 장에서 `hidden` 이라 셋이 모두 보이는 것은
      //   가운데뿐이다. 둘만 넣고 첫 장을 열면 «이전» 이 0×0 으로 잡혀 빨강이 난다.
      html: `<u-images-block items='[{"src":"data:image/gif;base64,R0lGODlhAQABAAAAACw="},` +
        `{"src":"data:image/gif;base64,R0lGODlhAQABAAAAACw="},` +
        `{"src":"data:image/gif;base64,R0lGODlhAQABAAAAACw="}]'></u-images-block>`,
      settle: 200,
      prepare: async (host) => {
        (host.shadowRoot!.querySelectorAll('.slide')[1] as HTMLElement).click();
        await (host as HTMLElement & { updateComplete: Promise<unknown> }).updateComplete;
        // 🔴**열린 오버레이의 맨 아래 줄이 눌릴 때까지 기다린다** — 포커스 없는 창(macOS 헤드리스 실측)에서는 여는 뒤 ~0.5초 동안 아래 띠(y ≥ 880)의
        //   hit-test 가 오버레이 대신 `html` 을 돌려줬다(중간 점은 처음부터 눌렸다). 단추가 아니라 **오버레이 자신**을 재므로 이전/다음이 가려진
        //   결함은 이 대기가 가리지 않는다 — 그건 아래 본 판정이 그대로 잡는다.
        const root = host.shadowRoot!;
        const overlay = root.querySelector('.lb-overlay') as HTMLElement;
        for (let i = 0; i < 60; i++) {
          const b = overlay.getBoundingClientRect();
          const hit = root.elementFromPoint(b.left + b.width / 2, b.bottom - 1);
          if (hit && overlay.contains(hit)) break;
          await new Promise((r) => setTimeout(r, 50));
        }
      },
      // 닫기(우상단)와 이전/다음(양 끝)은 서로 멀다 — 간격 예외를 켜면 미탐만 한다(`u-ref-card-group` 참조).
      targets: () => inShadow(document.querySelector('u-images-block')!, '.lb-close, .lb-nav'),
    },
  ],
  'u-file-block': {
    // 우리 소유 타깃은 미리보기의 닫기 버튼뿐이다(제거 버튼은 형제 `u-button`).
    // 미리보기는 `url` 이 있고 `type` 이 `image/*`·`video/*` 일 때만 열린다.
    html: '<u-file-block name="a.gif" type="image/gif" size="1024" ' +
      'url="data:image/gif;base64,R0lGODlhAQABAAAAACw="></u-file-block>',
    prepare: async (host) => {
      (host.shadowRoot!.querySelector('.card-main') as HTMLElement).click();
      await (host as HTMLElement & { updateComplete: Promise<unknown> }).updateComplete;
      // 열림 애니메이션(`preview-fadeIn`)은 opacity 만 바꿔 치수에 영향이 없다 — 기다리지 않는다.
    },
    targets: () => inShadow(document.querySelector('u-file-block')!, '.preview-close'),
  },
};

async function mount(html: string, settle = 0): Promise<void> {
  document.body.innerHTML = `<div style="padding:40px;width:600px">${html}</div>`;
  await new Promise((r) => setTimeout(r, 80 + settle));
}

/**
 * 두 엔트리가 등록한 태그 중 **이 패키지가 소유한 것**만 — 손으로 열거하지 않는다.
 *
 * 🔴**형제 `@iyulab/components` 의 태그를 걸러야 한다.** 우리 배럴을 임포트하면 그쪽 컴포넌트
 * (`u-button`·`u-icon`·`u-copy-button` 등 실측 8개)도 부수효과로 함께 등록되는데, 그것들은
 * ***그 패키지의 계약이고 거기 같은 게이트가 이미 있다.*** 여기서 또 재면 ⑴판정이 두 곳으로
 * 갈려 드리프트하고 ⑵우리가 고칠 수 없는 미달이 이 스위트를 빨갛게 만든다.
 *
 * ⚠**그 목록을 손으로 쓰지 않는다** — 형제를 «먼저» 임포트해 그때 등록된 것을 걷어내면,
 * 남는 것이 곧 우리 것이다(같은 태그는 두 번 등록되지 않는다). 형제가 컴포넌트를 더하거나
 * 빼도 이 판정은 따라온다.
 */
const registered: string[] = [];

// 배럴(형제 + 자기)을 처음 불러오는 훅이다 — 변환이 이 시간 안에 든다. 가장 무거운 배럴(monaco)은 단독으로도 20초 가까이
// 걸려 기본 30초는 부하 아래에서 넘쳤다. 이 제한은 느림이 아니라 멈춤을 잡는다.
const BARREL_LOAD_TIMEOUT = 120_000;

beforeAll(async () => {
  const original = customElements.define.bind(customElements);
  customElements.define = ((name: string, ctor: CustomElementConstructor, opts?: ElementDefinitionOptions) => {
    registered.push(name);
    return original(name, ctor, opts);
  }) as typeof customElements.define;

  await import('@iyulab/components');
  const foreign = registered.length;
  registered.length = 0;

  await import('../../src/index.js');
  await import('../../src/extra.js');
  customElements.define = original;

  // 형제가 실제로 무언가를 등록했는지 확인한다 — 0 이면 위 «걸러내기»가 아무 일도 하지 않은
  // 것이고, 그러면 아래 분류표에 남의 태그가 섞여 들어와도 알 방법이 없다.
  if (foreign === 0) throw new Error('형제 배럴이 아무 태그도 등록하지 않았다 — 소유 판정이 무의미하다');
}, BARREL_LOAD_TIMEOUT);

describe('WCAG 2.2 SC 2.5.8 — 타깃 크기(최소) 게이트', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  describe('규칙 자체 — 간격 예외 모델링', () => {
    it('24×24 이상이면 간격과 무관하게 통과한다', () => {
      expect(judge({ w: 24, h: 24, cx: 0, cy: 0 }, [{ w: 24, h: 24, cx: 1, cy: 0 }])).toBe('meets-size');
    });

    it('🔴미달이어도 중심 간 24px 이상이면 «간격 예외»로 통과한다', () => {
      expect(judge({ w: 16, h: 16, cx: 0, cy: 0 }, [{ w: 16, h: 16, cx: 24, cy: 0 }]))
        .toBe('exempt-by-spacing');
    });

    it('🔴미달이고 중심 간 24px 미만이면 위반이다', () => {
      expect(judge({ w: 16, h: 16, cx: 0, cy: 0 }, [{ w: 16, h: 16, cx: 23.9, cy: 0 }]))
        .toBe('undersized');
    });

    it('⚪NEGATIVE — 이웃이 없으면 미달이어도 «간격 예외»다 (혼자 있는 타깃)', () => {
      expect(judge({ w: 10, h: 10, cx: 0, cy: 0 }, [])).toBe('exempt-by-spacing');
    });

    it('⚪NEGATIVE — 대각선 거리도 유클리드로 잰다 (축별로 재면 틀린다)', () => {
      expect(judge({ w: 16, h: 16, cx: 0, cy: 0 }, [{ w: 16, h: 16, cx: 17, cy: 17 }]))
        .toBe('exempt-by-spacing');
    });
  });

  describe('규칙 자체 — hit-test 축', () => {
    const pointsOf = (el: Element) => unreachablePoints(el).map((m) => m.point);
    const ALL = ['중심', '왼', '오른', '위', '아래'];

    it('보이는 버튼은 다섯 점 모두 닿는다 — 자손(글자·아이콘)이 받아도 그 버튼이 받은 것이다', async () => {
      await mount('<button style="width:60px;height:30px"><span style="display:block">OK</span></button>');
      expect(pointsOf(document.querySelector('button')!)).toEqual([]);
    });

    it('🔴조상 overflow 에 통째로 잘린 버튼은 다섯 점 모두 닿지 않는다 — 박스는 그대로 보고되는데도', async () => {
      await mount('<div style="width:40px;height:30px;overflow:hidden;position:relative">' +
        '<button style="position:absolute;left:50px;width:30px;height:30px">x</button></div>');
      const button = document.querySelector('button')!;
      expect(Math.round(button.getBoundingClientRect().width), '크기만 보면 통과처럼 보인다').toBe(30);
      expect(pointsOf(button)).toEqual(ALL);
    });

    it('🔴반쯤 잘린 버튼은 잘린 쪽 가장자리만 닿지 않는다 (중심만 재면 놓친다)', async () => {
      await mount('<div style="width:40px;height:30px;overflow:hidden;position:relative">' +
        '<button style="position:absolute;left:20px;width:30px;height:30px">x</button></div>');
      expect(pointsOf(document.querySelector('button')!)).toEqual(['오른']);
    });

    it('🔴다른 요소에 덮인 버튼은 닿지 않는다', async () => {
      await mount('<div style="position:relative"><button style="width:30px;height:30px">x</button>' +
        '<div style="position:absolute;inset:0;width:30px;height:30px"></div></div>');
      expect(pointsOf(document.querySelector('button')!)).toEqual(ALL);
    });

    it('뷰포트 밖이어도 창을 스크롤해 닿으면 닿는다 — 그리고 스크롤은 돌려놓는다', async () => {
      await mount('<div style="width:3000px"><button style="margin-left:2600px;width:30px;height:30px">x</button></div>');
      expect(pointsOf(document.querySelector('button')!)).toEqual([]);
      expect(window.scrollX).toBe(0);
    });

    it('🔴뷰포트보다 넓은 타깃도 양 끝이 닿는다 — 점마다 드러낸다', async () => {
      await mount('<button style="width:2500px;height:30px">wide</button>');
      expect(pointsOf(document.querySelector('button')!)).toEqual([]);
    });

    it('사용자 스크롤 컨테이너(overflow:auto) 밖에 있는 타깃은 그 컨테이너를 스크롤해 닿는다', async () => {
      // ⚠높이는 가로 스크롤바가 생겨도 버튼(30)이 들어갈 만큼 — 40 이면 스크롤바가 위아래 끝을 가려 픽스처가 틀린다.
      await mount('<div id="sc" style="width:100px;height:60px;overflow:auto"><div style="width:600px">' +
        '<button style="margin-left:500px;width:30px;height:30px">x</button></div></div>');
      expect(pointsOf(document.querySelector('button')!)).toEqual([]);
      expect(document.getElementById('sc')!.scrollLeft).toBe(0);
    });

    it('🔴overflow:hidden 컨테이너는 스크롤하지 않는다 — 잘린 타깃은 잘린 채로 남는다(scrollIntoView 는 이것을 드러낸다)', async () => {
      await mount('<div style="width:100px;height:40px;overflow:hidden"><div style="width:600px">' +
        '<button style="margin-left:500px;width:30px;height:30px">x</button></div></div>');
      expect(pointsOf(document.querySelector('button')!)).toEqual(ALL);
    });

    it('섀도 안 링크에 슬롯으로 꽂힌 글자 위의 점도 그 링크가 받은 것으로 센다(retarget 보정)', async () => {
      const name = 'zz-hit-slot-link';
      if (!customElements.get(name)) {
        customElements.define(name, class extends HTMLElement {
          constructor() {
            super();
            this.attachShadow({ mode: 'open' }).innerHTML =
              '<a href="#x" style="display:inline-block;padding:4px"><slot></slot></a>';
          }
        });
      }
      await mount(`<${name}>Linked text</${name}>`);
      expect(pointsOf(document.querySelector(name)!.shadowRoot!.querySelector('a')!)).toEqual([]);
    });

    it('⚪NEGATIVE — 이웃 타깃이 가장자리를 덮어도 봐주지 않는다 (이웃에 양보하는 면제는 없다)', async () => {
      await mount('<div style="display:flex"><button id="a" style="width:40px;height:30px;margin-right:-3px">a</button>' +
        '<button id="b" style="width:40px;height:30px;position:relative">b</button></div>');
      expect(pointsOf(document.getElementById('a')!)).toEqual(['오른']);
    });

    it('🔴포인터 고아 — 클릭만 되는 div 는 가장 바깥 한 번만 지목된다', async () => {
      await mount('<div class="card" style="cursor:pointer"><span>inherits</span></div>');
      expect(pointerOrphans(document.body)).toEqual(['div.card']);
    });

    it('⚪NEGATIVE — 포인터 고아: 버튼·탭인덱스·라벨·숨긴 요소·섀도에 컨트롤을 가진 호스트는 고아가 아니다', async () => {
      const name = 'zz-orphan-host';
      if (!customElements.get(name)) {
        customElements.define(name, class extends HTMLElement {
          constructor() {
            super();
            this.attachShadow({ mode: 'open' }).innerHTML = '<button>in</button>';
          }
        });
      }
      await mount('<button style="cursor:pointer">b</button>' +
        '<div tabindex="-1" style="cursor:pointer">roving</div>' +
        '<label style="cursor:pointer">name</label>' +
        '<div style="display:none;cursor:pointer">hidden</div>' +
        `<${name} style="cursor:pointer;display:block"></${name}>`);
      expect(pointerOrphans(document.body)).toEqual([]);
    });

    it('🔴포인터 고아 — 포커스를 받는 컨테이너 안의 클릭 전용 조각은 가려지지 않는다', async () => {
      await mount('<div tabindex="0"><div class="cell"><div class="sort" style="cursor:pointer">A</div></div></div>');
      expect(pointerOrphans(document.body)).toEqual(['div.sort']);
    });
  });

  describe('🔴 대상 도출 — 등록된 태그가 규칙 표를 벗어나지 않는다', () => {
    it('두 엔트리가 태그를 실제로 등록한다 (도출이 0건이면 아래 단언이 전부 공허해진다)', () => {
      expect(registered.length).toBeGreaterThan(10);
    });

    it('등록된 모든 태그가 세 집합 중 정확히 하나에 분류돼 있다', () => {
      const unclassified = registered.filter(
        (t) => !NOT_A_TARGET.has(t) && !NEEDS_FIXTURE.has(t) && !(t in FIXTURES),
      );
      expect(unclassified,
        `분류되지 않은 태그가 있다 — 새 컴포넌트라면 규칙 표에 넣을 것: ${unclassified.join(' ')}`,
      ).toEqual([]);
    });

    it('📌커버리지를 보고한다 — 「미판정」은 통과가 아니다', () => {
      const unjudged = [...NEEDS_FIXTURE].sort();
      // ⚠이 단언은 «미판정이 늘지 않았는가»를 지킨다. 픽스처를 쓰면 이 수가 줄고 그때 이
      //   줄을 함께 고치는 것이 그 작업의 완료 신호다. 숫자를 문자열로 고정하는 이유는
      //   `components` 쪽과 같다 — 분류를 바꾸면 반드시 여기도 손대게 만든다.
      // 🔴«판정» 은 태그 수와 **상태 수**를 함께 말한다 — 태그만 세면 한 태그의 열린 상태를
      //   빠뜨려도 이 줄이 변하지 않는다(`u-images-block` 라이트박스가 그렇게 숨어 있었다).
      const states = Object.values(FIXTURES).flat().length;
      expect(
        `판정 ${Object.keys(FIXTURES).length}(${states}상태) · 미판정 ${unjudged.length}(${unjudged.join(' ')})` +
        ` · 대상아님 ${NOT_A_TARGET.size} · 인라인예외 ${INLINE_PROSE.size}`,
      ).toBe('판정 18(19상태) · 미판정 0() · 대상아님 9 · 인라인예외 1');
    });

    it('규칙 표에 «등록되지 않은» 이름이 남아 있지 않다 (표가 낡지 않게)', () => {
      const known = new Set(registered);
      const stale = [...NOT_A_TARGET, ...NEEDS_FIXTURE, ...Object.keys(FIXTURES)]
        .filter((t) => !known.has(t));
      expect(stale, `등록되지 않은 이름: ${stale.join(' ')}`).toEqual([]);
    });
  });

  describe('실측 — 픽스처를 가진 모든 타깃', () => {
    const CASES = Object.entries(FIXTURES).flatMap(([tag, entry]) =>
      (Array.isArray(entry) ? entry : [entry]).map((fixture) => ({ tag, fixture })));
    for (const { tag, fixture } of CASES) {
      const pinned = UNDERSIZED_PINS.has(tag);
      const inline = INLINE_PROSE.has(tag);
      const label = pinned
        ? '📌미달로 «핀»돼 있다 (사람 판단 대기)'
        : inline
          ? '「인라인」 예외 — 크기 하한을 적용하지 않되 실측은 보고한다'
          : 'SC 2.5.8 을 만족한다';
      it(`${tag}${fixture.state ? ` [${fixture.state}]` : ''}: ${label}`, async () => {
        await mount(fixture.html, fixture.settle);
        if (fixture.prepare) await fixture.prepare(document.querySelector(tag)!);
        const els = fixture.targets ? fixture.targets(tag) : [document.querySelector(tag)!];
        const targets = els.map(measure);
        expect(targets.length, '타깃을 하나도 못 찾으면 이 판정은 무의미하다').toBeGreaterThan(0);

        // 🔴크기보다 먼저 — 그 타깃이 실제로 눌리는가. 잘렸거나 가려졌거나 닫혀 있으면 크기 판정은 의미가 없다.
        //   (세 게이트 공통 · 인라인 예외도 «눌린다» 는 전제는 면제하지 않는다.)
        const orphans = pointerOrphans(document.body).filter((o) => !POINTER_ORPHAN_PINS.has(o));
        expect(orphans.join(' · '), '포인터 커서인데 상호작용 요소가 아니다 — 키보드로 닿지 않는 클릭 대상').toBe('');
        const unreachable = els
          .map((el) => ({ el, misses: unreachablePoints(el) }))
          .filter(({ misses }) => misses.length > 0)
          .map(({ el, misses }) => `${describeEl(el)} — ${misses.map((m) => `${m.point}→${m.hit}`).join(' · ')}`);
        expect(unreachable, '누르면 다른 요소가 받는 타깃 — 잘렸거나 가려졌거나 닫혀 있다').toEqual([]);

        const neighborEls = fixture.spacingNeighbors ? fixture.spacingNeighbors(tag) : [];
        // 이웃 셀렉터가 아무것도 못 찾으면 선언이 조용히 무력해진다(간격 예외가 종전처럼 일한다) — 선언했으면 찾아야 한다.
        if (fixture.spacingNeighbors) expect(neighborEls.length, '간격 이웃을 하나도 못 찾았다').toBeGreaterThan(0);
        const neighbors = neighborEls.map(measure);
        const verdicts = targets.map((t, i) =>
          fixture.spacingIsOurs ? judge(t, [...targets.filter((_, j) => j !== i), ...neighbors]) : judge(t, [t]),
        );
        const detail = `실측 ${targets.map((t) => `${Math.round(t.w)}x${Math.round(t.h)}`).join(' ')} · 판정 ${verdicts.join(' ')}`;

        if (pinned) {
          expect(verdicts.some((v) => v === 'undersized'), detail).toBe(true);
        } else if (inline) {
          /* 크기 하한은 적용하지 않는다. 대신 **예외의 전제**를 잰다 — 이 컴포넌트가 실제로
             문장 안을 «인라인으로 흐르는가». 블록이 되면 더 이상 문장 안의 타깃이 아니고
             면제 근거가 사라진다 ⇒ 면제가 조용히 넓어지는 것을 막는 자리다.
             ⚠재는 것은 **호스트**다 — 섀도 안쪽 `a` 는 `display: block` 이어도 무방하다
             (문장의 흐름을 정하는 것은 호스트의 display 다). */
          const host = document.querySelector(tag)!;
          expect(getComputedStyle(host).display, `${detail} · 인라인이 아니면 면제 근거가 없다`)
            .toMatch(/^inline/);
        } else {
          expect(verdicts.every((v) => v !== 'undersized'), detail).toBe(true);
        }
      });
    }
  });

  /**
   * 🔴**호스트 하한 `--u-target-size`** — 호스트가 «모든 타깃 ≥ N» 을 한 곳에서 정하면 위와 **같은 픽스처의
   * 같은 타깃**이 전부 그 값 이상인가. 글자 크기(`--u-density`)와 독립된 축이라, 글자를 키우지 않고 터치 하한만 올린다.
   *
   * ⚠간격 예외를 쓰지 않는다 — 호스트가 하한을 요구한 것은 «타깃 자체가 그만큼 크다» 이지 «이웃과 떨어져 있다» 가 아니다
   * (WCAG 2.5.5 AAA 44px 도 간격 예외가 없다). 타깃을 고르는 규칙은 위 게이트를 그대로 쓴다 — 두 번 쓰면 둘이 갈린다.
   * ⚠미설정(기본값)이 기하를 바꾸지 않는다는 것은 위 게이트와 각 컴포넌트 시험이 이미 재는 값으로 지킨다(폴백 `0px`).
   */
  describe('호스트 하한 --u-target-size — 같은 타깃이 전부 그 값 이상이다', () => {
    const FLOOR = 44;
    /**
     * 하한을 따르지 않는 것이 옳은 타깃 — **이름(상태 포함) → 사유**. WCAG 2.5.5 의 예외 중 이 패키지가 쓰는 것만 적는다
     * (인라인: 문장 속 타깃은 주변 글줄이 크기를 정한다 · 등가: 같은 동작을 하는 하한 이상의 다른 타깃이 있다).
     * 면제된 타깃도 «눌린다» 는 그대로 잰다.
     */
    const EXEMPT: Record<string, string> = {
      'u-ref-tag': '인라인 — 문장 속 인용 표식은 주변 글줄이 크기를 정한다',
    };
    const CASES = Object.entries(FIXTURES).flatMap(([tag, entry]) =>
      (Array.isArray(entry) ? entry : [entry]).map((fixture) => ({ tag, fixture })));
    for (const { tag, fixture } of CASES) {
      const name = `${tag}${fixture.state ? ` [${fixture.state}]` : ''}`;
      const exempt = EXEMPT[name];
      it(`${name}: ${exempt ? `하한 면제 — ${exempt}` : `--u-target-size: ${FLOOR}px 를 따른다`}`, async () => {
        document.documentElement.style.setProperty('--u-target-size', `${FLOOR}px`);
        try {
          await mount(fixture.html, fixture.settle);
          if (fixture.prepare) await fixture.prepare(document.querySelector(tag)!);
          const els = fixture.targets ? fixture.targets(tag) : [document.querySelector(tag)!];
          // 여는 전환(대화상자의 scale 등) 도중에 재면 커진 상자가 작게 잡힌다 — 두 프레임 연속 같을 때까지 기다린다.
          //   (섀도 트리 안의 전환은 document.getAnimations() 에 잡히지 않아 «상자가 멈췄는가» 로 잰다.)
          const frame = () => new Promise((r) => requestAnimationFrame(() => r(undefined)));
          //   ⚠전환은 몇 프레임 뒤에야 시작할 수 있다 — 바로 연속 두 프레임을 보면 «시작 전» 에 멈춘다(실측). 전환 시간만큼 먼저 둔다.
          await new Promise((r) => setTimeout(r, 300));
          for (let i = 0, prev = ''; i < 60; i++) {
            const now = JSON.stringify(els.map(measure));
            if (now === prev) break;
            prev = now;
            await frame();
          }
          const targets = els.map(measure);
          expect(targets.length, '타깃을 하나도 못 찾으면 이 판정은 무의미하다').toBeGreaterThan(0);
          // 반올림 오차(장치 픽셀 스냅)를 0.5px 까지 받는다.
          const under = els
            .map((el, i) => ({ el, t: targets[i] }))
            .filter(({ t }) => t.w < FLOOR - 0.5 || t.h < FLOOR - 0.5)
            .map(({ el, t }) => `${describeEl(el)} ${Math.round(t.w)}x${Math.round(t.h)}`);
          if (!exempt) expect(under, `${FLOOR}px 미만 타깃`).toEqual([]);
          const unreachable = els
            .map((el) => ({ el, misses: unreachablePoints(el) }))
            .filter(({ misses }) => misses.length > 0)
            .map(({ el, misses }) => `${describeEl(el)} — ${misses.map((m) => `${m.point}→${m.hit}`).join(' · ')}`);
          expect(unreachable, '커진 타깃이 실제로 눌린다').toEqual([]);
        } finally {
          document.documentElement.style.removeProperty('--u-target-size');
        }
      });
    }
  });

});
