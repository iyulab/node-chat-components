import type { PromptPick, PromptPicker, PromptPickItem } from '../types/PromptPicker.js';

/**
 * 입력창의 글에서 «무엇을 불렀나» 와 «지금 무엇을 찾나» 를 읽는다. DOM 을 모른다 — 글과 커서 자리만 받는다.
 */

/** 앞 글자가 이것이면 낱말의 처음이다 — 빈칸 · 여는 괄호 · 따옴표. 메일 주소의 `@` 는 아니다. */
const OPENS_WORD = /[\s\p{Ps}\p{Pi}"'`]$/u;
/** 라틴 글자 · 숫자로 끝난 이름은 같은 종류가 이어지면 다른 낱말이다(`@mina` ≠ `@minato`). 한글은 이어져도 된다(`@mina에게`). */
const LATIN_END = /[\p{Script=Latin}\p{N}_]$/u;
const LATIN_NEXT = /^(?:[\p{Script=Latin}\p{N}_]|[-.][\p{Script=Latin}\p{N}])/u;

/** 이 글 바로 뒤가 낱말의 처음인가. */
export const opensWord = (before: string): boolean => before === '' || OPENS_WORD.test(before);

const wordsOf = (item: PromptPickItem): string[] => [item.name, ...(item.aliases ?? [])].filter(Boolean);

/** 여는 글자가 `start` 에서 목록을 열 수 있는 자리인가. */
function opensAt(text: string, start: number, picker: PromptPicker): boolean {
  if (picker.at === 'start') return start === 0;
  return opensWord(text.slice(0, start));
}

/** 이름이 여기서 끝날 수 있는가. 맨 앞에서만 여는 것(명령)은 빈칸이나 글의 끝에서만 끝난다. */
function endsWell(word: string, rest: string, picker: PromptPicker): boolean {
  if (picker.at === 'start') return rest === '' || /^\s/.test(rest);
  return !(LATIN_END.test(word) && LATIN_NEXT.test(rest));
}

/** `start` 의 여는 글자 뒤에 쓰인 이름 — 가장 긴 것. `items` 가 둘 이상이면 이름만으로는 갈리지 않는다. */
export function readName(text: string, start: number, picker: PromptPicker): { items: PromptPickItem[]; end: number } | undefined {
  const from = start + picker.sign.length;
  let length = 0;
  let items: PromptPickItem[] = [];
  for (const item of picker.items) {
    for (const word of wordsOf(item)) {
      if (word.length < length) continue;
      if (text.slice(from, from + word.length).toLowerCase() !== word.toLowerCase()) continue;
      if (!endsWell(word, text.slice(from + word.length), picker)) continue;
      if (word.length > length) {
        length = word.length;
        items = [];
      }
      if (!items.includes(item)) items.push(item);
    }
  }
  return items.length ? { items, end: from + length } : undefined;
}

/** 지금 찾는 자리. `items` 가 비면 «맞는 것이 없다» 를 알릴 때다. */
export interface PromptQuery {
  picker: PromptPicker;
  start: number;
  /** 커서 — 고르면 `start` 부터 여기까지가 바뀐다. */
  caret: number;
  query: string;
  items: PromptPickItem[];
}

/** 커서 바로 앞이 찾는 중이면 그 자리와 맞는 항목. 이름을 다 썼으면 찾는 중이 아니다 — 다음 Enter 는 보내기다. */
export function readQuery(
  text: string,
  caret: number,
  pickers: readonly PromptPicker[],
  matches: (text: string, query: string) => boolean,
): PromptQuery | undefined {
  const head = text.slice(0, caret);
  for (const picker of pickers) {
    const start = picker.sign ? head.lastIndexOf(picker.sign) : -1;
    if (start < 0 || !opensAt(text, start, picker)) continue;
    const query = head.slice(start + picker.sign.length);
    if (/\s/.test(query)) continue;

    const items = rank(picker.items.filter((item) => [...wordsOf(item), item.note ?? ''].some((word) => matches(word, query))), query);
    const written = readName(text, start, picker);
    if (items.length === 1 && written?.items.length === 1 && written.end === caret) continue;
    if (items.length === 0 && (picker.at === 'start' || written)) continue;
    return { picker, start, caret, query, items };
  }
  return undefined;
}

/** 이름이 꼭 맞는 것 → 이름이 그렇게 시작하는 것 → 나머지. 같은 무리 안은 앱이 준 차례다. */
function rank(items: PromptPickItem[], query: string): PromptPickItem[] {
  const q = query.toLowerCase();
  const group = (item: PromptPickItem) => {
    const words = wordsOf(item).map((word) => word.toLowerCase());
    return words.includes(q) ? 0 : words.some((word) => word.startsWith(q)) ? 1 : 2;
  };
  return q ? [0, 1, 2].flatMap((n) => items.filter((item) => group(item) === n)) : items;
}

/**
 * 글에 있는 고른 것 전부, 글에 선 차례로. 목록에서 고른 것(`chosen`)은 그 글자가 그대로 있는 동안 남고, 손으로 친
 * 이름은 하나로 갈릴 때만 친다.
 */
export function readPicks(text: string, pickers: readonly PromptPicker[], chosen: readonly PromptPick[] = []): PromptPick[] {
  const picks: PromptPick[] = [];
  for (const picker of pickers) {
    if (!picker.sign) continue;
    for (let start = text.indexOf(picker.sign); start >= 0; start = text.indexOf(picker.sign, start + picker.sign.length)) {
      if (!opensAt(text, start, picker)) continue;
      const written = readName(text, start, picker);
      const kept = chosen.find((pick) => pick.sign === picker.sign && pick.start === start && stands(text, pick, picker));
      if (kept && (written?.end ?? 0) <= kept.end) picks.push(kept);
      else if (written?.items.length === 1) {
        const [{ key, name }] = written.items;
        picks.push({ sign: picker.sign, key, name, start, end: written.end });
      }
    }
  }
  return picks.sort((a, b) => a.start - b.start);
}

/** 고른 글자가 그 자리에 그대로 있고 낱말로도 끝나는가. */
function stands(text: string, pick: PromptPick, picker: PromptPicker): boolean {
  const word = pick.sign + pick.name;
  return text.slice(pick.start, pick.end) === word && endsWell(word, text.slice(pick.end), picker);
}

/**
 * 글이 고쳐진 뒤의 자리 — 고쳐진 구간에 닿은 것은 빠진다. 고쳐진 구간은 새 글의 커서 앞에서 끝난다: 앞뒤를 견주기만
 * 하면 같은 이름 둘 가운데 앞의 것을 지웠을 때 뒤의 것이 지워진 줄 안다.
 */
export function moveWithEdit<T extends { start: number; end: number }>(ranges: readonly T[], before: string, after: string, caret: number): T[] {
  const most = Math.min(before.length, after.length);
  let tail = 0;
  while (tail < Math.min(most, after.length - caret) && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail++;
  let head = 0;
  while (head < most - tail && before[head] === after[head]) head++;
  const cut = before.length - tail;
  const by = after.length - before.length;
  return ranges.flatMap((range) => {
    if (range.end <= head) return [range];
    return range.start >= cut ? [{ ...range, start: range.start + by, end: range.end + by }] : [];
  });
}
