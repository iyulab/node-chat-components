/** 도구 이름 하나와, 그 도구의 결과를 그릴 요소. */
export interface ToolBlock {
  /** 도구의 이름(`ToolPart.name`). 대소문자를 가린다. */
  name: string;
  /** 결과를 그릴 요소의 태그 — 정의된 커스텀 엘리먼트여야 그려진다. */
  tag: string;
  /** 호출(`ToolCall`)을 받을 속성 이름. 기본 `call`. */
  property?: string;
}

/** 등록한 요소가 받는 호출. */
export interface ToolCall {
  name: string;
  label?: string;
  input?: unknown;
  output?: unknown;
}

const tools = new Map<string, Readonly<Required<ToolBlock>>>();

/**
 * 도구 하나의 결과를 그릴 요소를 등록합니다. 등록하지 않은 도구의 결과는 글자로 보입니다. 요소는 `ToolCall` 을 속성
 * 하나로 받습니다. 도구의 출력은 믿을 수 없는 값이니 그 요소가 마크업으로 넣지 않아야 합니다.
 * 같은 이름을 다시 등록하면 새 등록으로 바뀌고, 이미 그려진 결과는 다음에 그릴 때 바뀝니다.
 *
 * @example
 * registerToolBlock({ name: 'search_records', tag: 'x-record-hits' });
 */
export function registerToolBlock(tool: ToolBlock): void {
  if (!tool.name) throw new Error('registerToolBlock: name is required');
  tools.set(tool.name, Object.freeze({ name: tool.name, tag: tool.tag.trim().toLowerCase(), property: tool.property ?? 'call' }));
}

/** 등록된 도구면 그 등록을, 아니면 `undefined` 를 돌려줍니다. */
export function getToolBlock(name: string): Readonly<Required<ToolBlock>> | undefined {
  return tools.get(name);
}
