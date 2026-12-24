/** 읽는 차례를 뒤집거나 보이지 않는 글자 — 이음에 쓰는 ZWJ · ZWNJ 와 방향 표시(LRM · RLM)는 정당한 글에 있어 뺀다. */
const HIDDEN = /[\u00AD\u200B\u202A-\u202E\u2060-\u2069\uFEFF\u{E0000}-\u{E007F}]/gu;

/** 사람이 허락할 글 — 보이는 것과 실제가 다르지 않게 숨은 글자를 `[U+202E]` 처럼 드러냅니다. */
export function visibleText(text: string): string {
  return text.replace(HIDDEN, (c) => `[U+${c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}]`);
}
