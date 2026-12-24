import { resolveImageSource } from './imageSources.js';

/**
 * 모델이 쓴 위젯 선언에서 그려도 되는 것만 남긴다.
 *
 * 위젯 엔진은 페이지의 개발자가 쓴 선언을 전제로 한다 — 단추(`actions` 의 `navigate` 는 새 창을 연다)와 입력 양식, 바깥
 * 주소를 요청하는 매체, 차트 라이브러리로 그대로 넘기는 옵션(`options.echarts` — 툴팁 서식 문자열이 HTML 로 그려진다)이 그
 * 안에 있다. 답 글 안의 위젯은 «자료를 보이는 것» 만이고, 나머지는 그리지 않는다.
 */
export const DATA_WIDGETS: ReadonlySet<string> = new Set([
  'chart.bar', 'chart.line', 'chart.area', 'chart.pie', 'chart.scatter', 'chart.radar', 'chart.heatmap', 'chart.box',
  'chart.funnel', 'chart.waterfall', 'chart.treemap', 'chart.histogram', 'chart.gantt',
  'metric', 'stat-group', 'gauge', 'progress', 'bar-list', 'table', 'list', 'kv',
  'status', 'status-card', 'status-grid', 'steps', 'callout', 'header', 'divider', 'code', 'math', 'compose',
]);

/** 겹친 묶음(`compose` 안의 `compose`)의 끝 — 끝없는 선언이 화면을 멈추지 않게. */
const MAX_DEPTH = 5;

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value);

export interface ReadWidget {
  spec: Json & { widget: string };
  /** 선언에 나온 위젯 이름 전부(묶음의 자식까지) — 무엇을 불러와야 하는지. */
  widgets: ReadonlySet<string>;
}

/** 그려도 되는 선언이면 거른 사본을, 아니면 이유를 돌려준다. */
export function readWidgetSpec(value: unknown): ReadWidget | { refused: string } {
  const widgets = new Set<string>();
  try {
    return { spec: read(value, widgets, 0), widgets };
  } catch (error) {
    return { refused: error instanceof Error ? error.message : String(error) };
  }
}

function read(value: unknown, widgets: Set<string>, depth: number): ReadWidget['spec'] {
  if (!isObject(value) || typeof value.widget !== 'string') throw new Error('a widget is an object with a "widget" name');
  if (!DATA_WIDGETS.has(value.widget)) throw new Error(`"${value.widget}" is not a widget an answer can draw`);
  if (depth > MAX_DEPTH) throw new Error(`widgets are nested more than ${MAX_DEPTH} deep`);
  widgets.add(value.widget);

  // 단추 · 입력에 쓰이는 자리는 옮기지 않는다.
  const { actions: _actions, fields: _fields, formdown: _formdown, fieldStates: _states, children, options, ...rest } = value;
  const avatar = isObject(rest.mapping) && typeof rest.mapping.avatar === 'string' ? rest.mapping.avatar : undefined;
  const spec: ReadWidget['spec'] = { ...(withoutImages(rest, avatar) as Json), widget: value.widget };
  if (isObject(options)) {
    const { echarts: _echarts, ...own } = options;
    spec.options = withoutImages(own);
  }
  if (Array.isArray(children)) spec.children = children.map((child) => read(child, widgets, depth + 1));
  return spec;
}

/** 그림 주소가 놓이는 이름. 목록의 얼굴 그림은 선언이 이름을 정하므로 따로 받는다. */
const IMAGE_KEYS = new Set(['image', 'avatar', 'src', 'poster']);

/** 이미지 출처 정책(`setAllowedImagePrefixes`)이 막는 주소와 차트 표식의 `image://` 를 뺀 사본. */
function withoutImages(value: unknown, imageKey?: string): unknown {
  if (Array.isArray(value)) return value.map((item) => withoutImages(item, imageKey));
  if (!isObject(value)) return value;
  const kept: Json = {};
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === 'string') {
      if (/^\s*image:\/\//i.test(item)) continue;
      if ((IMAGE_KEYS.has(key) || key === imageKey) && looksLikeAddress(item) && resolveImageSource(item) === null) continue;
    }
    kept[key] = withoutImages(item, imageKey);
  }
  return kept;
}

/** `image` 라는 이름의 열에 그냥 글자가 들어 있을 수 있다 — 주소로 읽힐 것만 정책에 댄다. */
const looksLikeAddress = (text: string) => /^\s*([a-z][a-z0-9+.-]*:|\/|\.{1,2}\/)/i.test(text) || /\.(png|jpe?g|gif|webp|svg|avif)([?#]|$)/i.test(text);
