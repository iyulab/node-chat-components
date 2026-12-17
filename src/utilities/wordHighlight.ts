/**
 * 렌더된 글에서 낱말을 찾아 표시한다(CSS Custom Highlight API — DOM 을 바꾸지 않는다).
 *
 * 맞춤 규칙은 «그 낱말이 혼자 서 있는가» 다. 근거 표시에서 잘못 칠한 낱말은 안 칠한 낱말보다 나쁘다 —
 * 코드 `E2P-7JSI` 안의 7 이나 날짜 `2026-12-17` 안의 12 가 칠해지면 자료에 없는 것이 있는 것처럼 보인다.
 */

/** 등록 이름 — 스타일의 `::highlight(u-chat-highlight)` 와 같다. 등록은 문서 전역이라 모든 블록이 하나를 나눠 쓴다. */
const NAME = 'u-chat-highlight';

/** 한국어 · 한자 · 가나는 낱말 바로 뒤에 조사 · 단위가 붙는다(`1,350,000원은`) — 경계를 막지 않는다. */
const CJK = /[\p{Script=Hangul}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const WORD = /[\p{L}\p{N}_]/u;
/** 숫자와 코드를 한 덩어리로 잇는 기호 — `2026-12-17` · `3.5` · `1,350` · `12:30` · `a/7`. */
const JOINER = /[-−_.,/:@#]/;
const NUMBER = /^[-+−]?\d+(?:,\d{3})*(?:\.\d+)?$/;
const NUMBERS = /[-+−]?(?:\d{1,3}(?:,\d{3})+(?!\d)|\d+)(?:\.\d+)?/g;

const isWord = (ch: string) => ch !== '' && WORD.test(ch) && !CJK.test(ch);

/** `[start, end)` 이 더 긴 낱말 · 숫자 · 코드의 일부가 아닌가. 숫자가 든 낱말은 기호로 이어진 덩어리까지 본다. */
function standsAlone(text: string, start: number, end: number): boolean {
  const strict = /\d/.test(text.slice(start, end));
  const open = (near: string, far: string, inner: string) =>
    !(isWord(near) && isWord(inner)) && !(strict && JOINER.test(near) && isWord(far));
  return open(text.charAt(start - 1), text.charAt(start - 2), text.charAt(start))
    && open(text.charAt(end), text.charAt(end + 1), text.charAt(end - 1));
}

/** 같은 값의 다른 표기를 하나로 — 천 단위 쉼표 · 소수 끝의 0 · 앞의 + · 빼기 기호(−). */
function numberKey(text: string): string {
  let key = text.replace(/,/g, '').replace(/^\+/, '').replace(/^−/, '-');
  if (key.includes('.')) key = key.replace(/0+$/, '').replace(/\.$/, '');
  return key;
}

/** `text` 안에서 `words` 와 맞는 자리 `[start, end)` — 글자 순서대로. 숫자는 값으로, 그 밖은 쓰인 그대로 견준다. */
export function findWords(text: string, words: readonly string[]): Array<[number, number]> {
  const found: Array<[number, number]> = [];
  const numbers = new Set<string>();
  for (const raw of words) {
    const word = typeof raw === 'string' ? raw.trim() : '';
    if (!word) continue;
    if (NUMBER.test(word)) {
      numbers.add(numberKey(word));
      continue;
    }
    for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + word.length)) {
      if (standsAlone(text, at, at + word.length)) found.push([at, at + word.length]);
    }
  }
  if (numbers.size) {
    for (const match of text.matchAll(NUMBERS)) {
      let start = match.index;
      let token = match[0];
      const end = start + token.length;
      // 낱말 뒤의 기호는 부호가 아니라 이음표다(`10-20` · `A+3`) — 떼고 견주면 아래 경계 검사가 가른다.
      if (/^[-+−]/.test(token) && isWord(text.charAt(start - 1))) {
        start += 1;
        token = token.slice(1);
      }
      if (numbers.has(numberKey(token)) && standsAlone(text, start, end)) found.push([start, end]);
    }
  }
  return found.sort((a, b) => a[0] - b[0]);
}

/** 글이 이어지는 인라인 요소 — 그 밖의 요소는 글을 끊는다. */
const INLINE = new Set(['A', 'B', 'BDI', 'DEL', 'EM', 'I', 'S', 'SPAN', 'STRONG', 'SUB', 'SUP', 'U']);
/** 읽는 글이 아닌 것 — 코드 · 수식 · 숨김 알림 · 막힌 이미지의 알림. 컴포넌트(이름에 `-`)도 제 글을 스스로 그린다. */
const SKIPPED = 'code, pre, script, style, math, svg, .katex, .new-tab-hint, .image-blocked';

/** 글자가 곧 주소인 링크(자동 링크) — 주소의 조각은 글의 낱말이 아니다. */
function isBareLink(el: Element): boolean {
  if (el.tagName !== 'A') return false;
  const href = el.getAttribute('href') ?? '';
  return /^(?:https?:\/\/|www\.)/i.test(el.textContent?.trim() ?? '') || href.startsWith('mailto:');
}

/** `root` 안의 읽는 글에서 `words` 의 자리를 찾는다. 인라인 서식으로 갈린 글자는 이어진 글로 읽는다. */
function rangesIn(root: ParentNode, words: readonly string[]): Range[] {
  const ranges: Range[] = [];
  let text = '';
  let pieces: Array<{ node: Text; at: number }> = [];

  const locate = (offset: number, end: boolean): [Text, number] => {
    const piece = pieces.findLast((p) => (end ? p.at < offset : p.at <= offset))!;
    return [piece.node, offset - piece.at];
  };
  const flush = () => {
    if (pieces.length) {
      for (const [start, end] of findWords(text, words)) {
        const range = new Range();
        range.setStart(...locate(start, false));
        range.setEnd(...locate(end, true));
        ranges.push(range);
      }
    }
    text = '';
    pieces = [];
  };
  const visit = (parent: ParentNode) => {
    for (const node of parent.childNodes) {
      if (node instanceof Text) {
        pieces.push({ node, at: text.length });
        text += node.data;
      } else if (node instanceof Element) {
        const skipped = node.localName.includes('-') || node.matches(SKIPPED) || isBareLink(node);
        if (!skipped && INLINE.has(node.tagName)) {
          visit(node);
          continue;
        }
        flush();
        if (!skipped) visit(node);
        flush();
      }
    }
  };
  visit(root);
  flush();
  return ranges;
}

function sharedHighlight(): Highlight | undefined {
  const registry = typeof CSS !== 'undefined' ? CSS.highlights : undefined;
  if (!registry || typeof Highlight === 'undefined') return undefined;
  let highlight = registry.get(NAME);
  if (!highlight) registry.set(NAME, (highlight = new Highlight()));
  return highlight;
}

/** 한 블록이 공유 하이라이트에 더한 범위들 — 다시 그릴 때 · 떼어질 때 걷는다. API 가 없는 브라우저에서는 아무것도 하지 않는다. */
export class WordHighlighter {
  private ranges: Range[] = [];

  paint(root: ParentNode | null | undefined, words: readonly string[] | undefined): void {
    this.clear();
    // 떼어진 뒤에 도는 갱신이 범위를 남기지 않게 한다 — 걷을 기회가 다시 오지 않는다.
    if (!root?.isConnected || !words?.length) return;
    const highlight = sharedHighlight();
    if (!highlight) return;
    this.ranges = rangesIn(root, words);
    for (const range of this.ranges) highlight.add(range);
  }

  clear(): void {
    if (!this.ranges.length) return;
    const highlight = sharedHighlight();
    for (const range of this.ranges) highlight?.delete(range);
    this.ranges = [];
  }
}
