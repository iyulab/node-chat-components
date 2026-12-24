/** 이보다 긴 글은 줄을 맞추지 않고 그대로 보인다. */
const PRETTY_LIMIT = 200_000;

/**
 * 도구의 입력 · 출력을 사람이 읽을 글로. 객체는 줄을 맞춘 JSON, JSON 으로 온 글도 줄을 맞춘다 — 다만 줄을 맞추면 값이
 * 바뀌는 글(정확히 담지 못하는 긴 수 · 끝이 0 인 소수)은 온 그대로 둔다.
 */
export function readableValue(value: unknown): string {
  if (typeof value === 'string') {
    if (value.length > PRETTY_LIMIT || !/^\s*[[{]/.test(value)) return value;
    try {
      const parsed: unknown = JSON.parse(value);
      return bare(JSON.stringify(parsed)) === bare(value) ? JSON.stringify(parsed, null, 2) : value;
    } catch {
      return value;
    }
  }
  try {
    return JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    return String(value); // 순환 참조 · BigInt
  }
}

/** 글자열 밖의 빈칸과 이스케이프의 표기만 다른 것은 같은 글이다. */
const bare = (json: string): string =>
  json.replace(/"(?:[^"\\]|\\.)*"|\s+/g, (m) => (m[0] === '"' ? JSON.stringify(JSON.parse(m)) : ''));
