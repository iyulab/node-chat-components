import { nothing, PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { DirectiveResult } from "lit/directive.js";
import { unsafeHTML } from "lit/directives/unsafe-html.js";

import { Marked, Parser, Tokenizer, type Tokens } from "marked";
import { markedKatex } from "../../utilities/markedKatex.js";
import { mathRenderer } from "../../utilities/mathRenderer.js";
import { cjkFriendlyEmphasis } from "../../utilities/cjkFriendlyEmphasis.js";

import "./UCodeBlock.js";
import "./UMermaidBlock.js";
import "../references/URefTag.js";
import "../references/URefCardGroup.js";
import { URefCard } from "../references/URefCard.js";
import { UTableBlock } from "./UTableBlock.js";
import { UElementBlock } from "./UElementBlock.js";
import { getFenceBlock } from "../../utilities/ElementRegistry.js";
import { UElement } from "@iyulab/components/base";
import { escapeHtmlText, escapeHtmlAttr, stripZeroWidth } from "../../utilities/sanitizers.js";
import { resolveImageSource } from "../../utilities/imageSources.js";
import { resolveLinkTarget } from "../../utilities/linkTargets.js";
import { messages } from "../../utilities/messages.js";
import { HtmlBuilder } from "../../utilities/HtmlBuilder.js";
import type { ReferenceCitation } from "../../types/References.js";
import { HtmlPlaceholder, stripRefPlaceholders, extractRefPlaceholders } from "../../utilities/HtmlPlaceholder.js";
import { styles } from "./UMarkedBlock.styles.js";
import { LinkActivationController } from "../../utilities/LinkActivation.js";
import { findInPage, goInPage } from "../../utilities/inPageLinks.js";
import { WordHighlighter } from "../../utilities/wordHighlight.js";
import { wordHighlightStyles } from "../../utilities/wordHighlight.styles.js";

/** 글의 제목 하나 — 목차를 짓는 데 쓴다. */
export interface MarkedHeading {
  /** 1 – 6. */
  level: number;
  /** 서식을 뺀 글자. */
  text: string;
  /** 그려진 제목 — 그리로 스크롤한다. 글이 바뀌면 새 요소일 수 있다. */
  element: HTMLHeadingElement;
}

/**
 * 마크다운 컨텐츠를 렌더링하는 컴포넌트입니다.
 *
 * 주의:
 * - refs로 삽입되는 커스텀 태그(u-ref-*)는 속성/내용을 모두 escape하여 XSS를 방지합니다.
 * - 코드블록 내부는 HTML을 전부 텍스트로 취급(escape)하며, refs 태그는 통째 제거합니다.
 * - 마크다운 소스에 섞인 원시 HTML(html 토큰, 블록/인라인 공통)은 렌더하지 않고
 *   텍스트로 escape합니다 — marked는 v5부터 sanitize 옵션을 제거했고 그 판단을
 *   소비자에게 위임하므로, 이 컴포넌트가 직접 책임집니다.
 * - 마크다운 링크/이미지(`[..](href)`, `![..](src)`, autolink)의 href/src는
 *   `resolveLinkTarget`으로 protocol을 검사합니다(javascript:/data:/vbscript: 차단) —
 *   marked 자신은 URL을 encodeURI할 뿐 protocol을 걸러내지 않습니다.
 * - 이미지 src는 그 위에 출처 정책(`setAllowedImagePrefixes`)을 거칩니다 — 막힌 이미지는
 *   요청하지 않고 대체 텍스트로 그립니다(이미지 URL은 데이터 반출 경로다).
 * - 테이블 셀 인라인 콘텐츠(renderTable)도 위 두 규칙과 같은 렌더러 설정을 공유합니다
 *   — `Parser.parseInline`을 옵션 없이 호출하면 기본(비-sanitize) 렌더러로 되돌아가므로
 *   반드시 `this.parser.defaults`를 함께 넘겨야 합니다.
 * - 인덱스 기반 삽입(ref.endIndex)이 깨지지 않도록 "normalize(제로폭 제거)"를 insertRefs 전에 1회 수행합니다.
 *
 * @event link-activate - 사람이 렌더된 링크를 활성화했다(클릭 · 가운데 클릭 · Enter). 취소 가능 — 막으면 브라우저 이동도 막힌다. detail: `LinkActivateEventDetail`
 * @event headings-change - 글의 제목이 바뀌었다. 목차는 `headings` 를 다시 읽는다
 */
@customElement("u-marked-block")
export class UMarkedBlock extends UElement {
  /** 렌더된 링크를 누르면 `link-activate` 로 호스트에 묻는다(`LinkActivation`). */
  protected readonly linkActivation = new LinkActivationController(this);

  static styles = [super.styles, styles, wordHighlightStyles];

  /** 마크다운 컨텐츠를 렌더링할 때 사용할 값입니다. */
  @property({ type: String }) value?: string;
  /** 컨텐츠의 인용 출처들입니다. */
  @property({ type: Array }) refs?: ReferenceCitation[];
  /**
   * 글에서 표시할 낱말들 — 예: 근거 자료에 실제로 있는 값. 혼자 서 있는 낱말만 맞고(코드 `E2P-7JSI` 안의 7 은 아니다),
   * 숫자는 값으로 견준다(`1350000` = `1,350,000`). 코드 · 수식 · 주소가 곧 글자인 링크는 빠진다. 표는 셀에서 표시한다.
   */
  @property({ type: Array }) highlights?: string[];
  /** 글 안의 표가 도구 줄(검색 · 행 수 · 내려받기)을 세우는 최소 행 수 — `u-table-block` 의 `toolbarMinRows` 로 넘긴다. */
  @property({ type: Number, attribute: 'table-toolbar-min-rows' }) tableToolbarMinRows: number = 0;

  /** 지금 그려진 글의 제목들, 글의 차례대로입니다. 바뀌면 `headings-change` 로 알립니다. */
  get headings(): MarkedHeading[] {
    return [...this.renderRoot.querySelectorAll<HTMLHeadingElement>('h1, h2, h3, h4, h5, h6')].map((element) => {
      const words = element.cloneNode(true) as HTMLElement;
      words.querySelectorAll('u-ref-tag, .new-tab-hint, annotation').forEach((n) => n.remove()); // 인용 번호 · 숨김 알림 · 수식의 원문은 제목의 글자가 아니다
      return { level: Number(element.localName[1]), text: (words.textContent ?? '').trim(), element };
    });
  }

  /** 마지막으로 알린 제목들. */
  private announced = '';

  private readonly wordHighlighter = new WordHighlighter();

  /** 수식 조판기가 도착하면 다시 그린다 — 그때까지 수식은 TeX 글자로 보인다. */
  private readonly redraw = () => this.requestUpdate();

  // Marked 인스턴스: 커스텀 렌더러와 KaTeX 확장 포함
  private parser = new Marked({
    pedantic: false,
    gfm: true,
    breaks: true,
    silent: true,
    renderer: {
      code: (token) => this.renderCode(token),
      table: (token) => this.renderTable(token),
      html: (token) => this.renderHtml(token),
      link: (token) => this.renderLink(token),
      image: (token) => this.renderImage(token),
      codespan: (token) => this.renderCodespan(token),
    },
  })
    .use({
      tokenizer: {
        // 물결 하나(`~a~`)는 취소선으로 읽지 않는다 — 물결 둘(`~~a~~`)만 취소선이다. GFM 은 물결 하나도
        // 허용하지만 이 컴포넌트가 그리는 글에서 물결 하나는 거의 언제나 범위 표기다(«10~20명», «3~5일»,
        // «~5 min»). 한 문단에 범위가 둘이면 그 사이가 통째로 지워진 글처럼 보였다(remark-gfm 의
        // `singleTilde: false` 와 같은 규칙). 내장 규칙은 여는 물결 수만큼 닫는 물결을 요구하므로 그 결과에서
        // 물결 하나짜리만 버린다 — `false` 는 내장 토크나이저로 되돌아가므로 `undefined` 를 돌려준다.
        del(src, maskedSrc, prevChar) {
          const token = Tokenizer.prototype.del.call(this, src, maskedSrc, prevChar);
          return token && token.raw.startsWith("~~") ? token : undefined;
        },
      },
    })
    // 한국어 · 일본어 · 중국어 옆의 강조 — `**`a.txt`**입니다` 가 별표째 남지 않게 한다(CJK-friendly 강조 규칙).
    .use(cjkFriendlyEmphasis())
    .use(markedKatex(() => mathRenderer.use(this.redraw), { output: "mathml" }));

  // Marked 파싱 중 HTML을 임시 보관하는 플레이스홀더
  private placeholder = new HtmlPlaceholder();
  // 렌더링 지연 플래그
  private queued: boolean = false;
  private queuedTimer?: number;
  // 스트리밍 상태 플래그
  @state() private streaming: boolean = false;
  private streamingTimer?: number;
  /** 지금 그리는 블록이 아직 자라는 중인가. */
  private growing = false;

  connectedCallback(): void {
    super.connectedCallback();
    // `linkActivation` 뒤에 듣는다 — 앱이 막은 누름은 따라가지 않는다. 자리가 섀도 루트인 까닭은 `LinkActivation` 참조.
    this.renderRoot.addEventListener('click', this.followInPage);
    // 떨어져 있던 동안 막혀 있던 갱신을 다시 건다(아래 disconnectedCallback 참조).
    this.requestUpdate();
  }

  disconnectedCallback(): void {
    // 타이머만 지우면 그 타이머가 되돌려야 할 상태가 그대로 남는다 — `queued` 가 참으로 남으면
    // `shouldUpdate` 가 영원히 갱신을 막아 스트림 중간 프레임에 굳고, `streaming` 이 참으로 남으면
    // block-json 이 스켈레톤에 굳는다. 타이머와 함께 그 상태도 되돌린다.
    this.renderRoot.removeEventListener('click', this.followInPage);
    clearTimeout(this.queuedTimer);
    clearTimeout(this.streamingTimer);
    this.wordHighlighter.clear();
    this.queued = false;
    this.streaming = false;
    super.disconnectedCallback();
  }

  /** 글 안의 `#제목` 링크(표 셀 안까지)를 이 글 안에서 찾아간다. 새 탭 · 새 창으로 여는 누름은 브라우저에 둔다. */
  private readonly followInPage = (event: Event): void => {
    const e = event as MouseEvent;
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const path = e.composedPath();
    const anchor = path.slice(0, path.indexOf(this)).find((n): n is HTMLAnchorElement => n instanceof HTMLAnchorElement);
    const href = anchor?.getAttribute('href');
    if (!anchor || !href?.startsWith('#')) return;
    const target = findInPage(this.renderRoot, this.headings, href.slice(1));
    if (target) goInPage(target);
    // 갈 자리가 없다. `<base>` 가 있는 페이지에서는 `#…` 가 다른 문서의 주소로 풀려 이 페이지를 떠난다 — 떠나지 않는다.
    else if (anchor.href.split('#')[0] === location.href.split('#')[0]) return;
    e.preventDefault();
  };

  protected updated(changedProperties: PropertyValues): void {
    super.updated(changedProperties);
    // 블록 HTML 이 같으면 노드도 그대로지만, 글이 자라면 새 글자 노드가 생긴다 — 그릴 때마다 다시 찾는다.
    this.wordHighlighter.paint(this.shadowRoot, this.highlights);
    // 표는 자기 섀도에 글자를 그린다. 데이터(JSON)에 싣지 않고 속성으로 넘긴다 — 낱말이 바뀌어도 표가 다시 만들어지지 않는다.
    this.shadowRoot?.querySelectorAll<UTableBlock>("u-table-block").forEach((table) => {
      table.highlights = this.highlights;
      table.toolbarMinRows = this.tableToolbarMinRows;
    });
    const headings = JSON.stringify(this.headings.map(({ level, text }) => [level, text]));
    if (headings === this.announced || (headings === '[]' && this.announced === '')) return;
    this.announced = headings;
    this.fire('headings-change', { bubbles: false, cancelable: false });
  }

  protected shouldUpdate(_changedProperties: PropertyValues): boolean {
    // 대기 중이면 렌더링 건너뛰기
    if (this.queued) return false;
    return true;
  }

  protected willUpdate(changedProperties: PropertyValues): void {
    super.willUpdate(changedProperties);

    if (changedProperties.has("value")) {
      this.streaming = true;
      clearTimeout(this.streamingTimer);
      this.streamingTimer = window.setTimeout(() => {
        this.streaming = false;
      }, 1500);

      if (this.queued) return;
      this.queued = true;

      this.queuedTimer = window.setTimeout(() => {
        this.queued = false;
        this.requestUpdate();
      }, 80);
    }
  }

  render() {
    let value = this.value;
    if (!value) return nothing;

    this.placeholder.reset();
    value = stripZeroWidth(value);

    // 참조객체가 있을 때만 refs 태그를 삽입하여 파싱 안정성 확보
    // (삽입되는 것은 HTML이 아니라 파서가 평문으로만 보는 센티널이다 — HtmlPlaceholder 참조)
    if (this.refs?.length) {
      value = this.insertRefs(value, this.refs);
    }

    // 최상위 블록마다 따로 그린다 — 스트림이 자라는 동안 앞 블록의 HTML 문자열은 그대로이고, Lit 의 `unsafeHTML` 은
    // 같은 문자열을 받으면 DOM 을 건드리지 않는다. 한 문자열로 통째로 돌려주면 갱신마다 모든 블록이 새 노드로 바뀌어
    // 앞 블록의 선택·복사 버튼 포커스가 풀리고 코드 블록·표가 다시 만들어졌다. 블록 렌더의 이음은 전체 렌더와 같다
    // (marked 의 `Parser.parse` 가 토큰 렌더를 이어 붙인다 — `marked-block-incremental` 이 같은 입력으로 대조한다).
    const blocks = this.renderBlocks(value);
    if (blocks) return blocks;

    this.growing = this.streaming;
    const html = this.parser.parse(value, { async: false }) as string;
    // html-sink: 파서 출력 — 원시 HTML 토큰은 글자로, 링크는 프로토콜 검사(모듈 주석 «렌더러 설정» 참조)
    return unsafeHTML(this.placeholder.restore(html));
  }

  /**
   * 최상위 토큰마다 HTML 한 조각. 파서 오류는 전체 렌더(`parse` 의 `silent` 처리)로 되돌린다 — 그 경로가 오류 문장을 만든다.
   * 플레이스홀더는 렌더 앞(`render` 의 `reset` · `insertRefs`)에서 채워져 조각들이 함께 쓴다 — 조각마다 비우면 인용 태그가 사라진다.
   * 조각의 문자열은 복원까지 끝난 HTML 이라 번호가 아니라 내용으로 정해진다(앞 블록은 뒤 블록이 늘어도 같은 문자열이다).
   */
  private renderBlocks(value: string): DirectiveResult[] | null {
    let tokens;
    try {
      tokens = this.parser.lexer(value);
      const walk = this.parser.defaults.walkTokens;
      if (walk) this.parser.walkTokens(tokens, walk);
    } catch {
      return null;
    }
    const out: DirectiveResult[] = [];
    for (const [i, token] of tokens.entries()) {
      // 뒤에 다른 것이 온 블록은 더 자라지 않는다 — «흐르는 중» 을 거기까지 걸면 흐름이 쉴 때 그린 차트와 서식이, 글이 다시
      // 이어질 때마다 뼈대로 돌아가 새로 만들어진다(적던 것이 사라진다).
      this.growing = this.streaming && i === tokens.length - 1;
      const html = this.parser.parser([token]);
      // html-sink: 파서 출력 — 원시 HTML 토큰은 글자로, 링크는 프로토콜 검사(모듈 주석 «렌더러 설정» 참조)
      out.push(unsafeHTML(this.placeholder.restore(html)));
    }
    return out;
  }

  /** 
   * 코드블록은 별도의 컴포넌트로 렌더링 합니다.
   */
  private renderCode(token: Tokens.Code): string {
    const lang = token.lang ?? "plaintext";

    // Extra 코드블록 감지
    // 마지막 블록은 닫혔더라도 메시지가 아직 스트리밍 중이면 loading을 유지합니다.
    if (lang === 'block-json') {
      // JSON 페이로드 안에 인용 센티널이 남으면 전체 복원이 그 자리에 HTML 을 넣어 JSON 을 깨뜨린다.
      // 본문은 JSON 문자열 하나로 싣는다 — 깨진 본문이어도 받은 글자가 정확히 되돌아온다(u-element-block 의 원문 · 펜스 대입).
      return UElementBlock.buildHTML(JSON.stringify(stripRefPlaceholders(token.text)), { loading: this.growing });
    }
    // 등록된 펜스 언어만 블록으로 — 그 밖의 언어는 아래의 코드 블록이다(허용 목록).
    const fence = getFenceBlock(lang);
    if (fence) {
      return UElementBlock.buildHTML(JSON.stringify(stripRefPlaceholders(token.text)), { fence: fence.lang, loading: this.growing });
    }

    // 코드블록은 refs 태그 제거 + HTML escape
    //
    // ⚠순서 중요: escape를 먼저 하면 removeRefs가 찾는 `<u-ref-tag>` 패턴이
    // `&lt;u-ref-tag&gt;` 형태로 바뀌어 매칭되지 않는다 — 반드시 제거 후 escape.
    //
    // escape가 없으면 이 문자열이 `<u-code-block>` 라이트 DOM 콘텐츠로 그대로
    // HtmlBuilder.build에 들어가고, 그 결과 문자열 전체가 render()에서 unsafeHTML()로
    // 파싱된다 — 즉 코드블록 안의 `<img onerror=...>` 같은 실제 태그가 UCodeBlock이
    // slotchange에서 textContent로 안전하게 환원하기도 전에 이미 라이브 엘리먼트로
    // 파싱·부착돼 onerror가 발화한다(실측 확인).
    const safeText = escapeHtmlText(this.removeRefs(token.text));

    return HtmlBuilder.build("u-code-block", { lang: lang }, safeText);
  }

  /**
   * 테이블은 JSON 데이터로 변환하여 별도의 컴포넌트로 렌더링합니다.
   * 셀 내부의 인라인 마크다운(볼드, 코드, br 등)도 HTML로 변환합니다.
   *
   * `Parser.parseInline`은 옵션을 생략하면 marked 기본(비-sanitize) 렌더러로
   * 돌아가 이 컴포넌트의 `html`/`link`/`image` 오버라이드를 건너뛴다 — 셀 안의
   * 원시 HTML이나 `javascript:` 링크가 그대로 통과하는 별도 XSS 경로가 되므로,
   * 반드시 `this.parser.defaults`(우리 렌더러가 병합된 설정)를 함께 넘긴다.
   */
  private renderTable(token: Tokens.Table): string {
    // 셀 안의 인용 센티널은 **JSON 직렬화 전에** 태그로 되돌린다. 직렬화 뒤 `render()` 의
    // 전체 복원에 맡기면 ref 태그의 따옴표와 중첩 `<script>` 가 JSON 문자열 안에 그대로 들어가
    // 표 데이터가 파싱되지 않는다(표가 통째로 빈다). 여기서 되돌리면 `JSON.stringify` 가 escape 한다.
    // 셀마다 서식 마크업(`html`, 화면)과 그 글자(`text`, 검색·정렬·내려받기)를 함께 싣는다 — 글자는 마크업을
    // 비활성 문서로 파싱해 읽는다(스크립트·이벤트가 돌지 않는다).
    const cell = (c: Tokens.TableCell) => {
      const markup = this.placeholder.restore(c.tokens ? Parser.parseInline(c.tokens, this.parser.defaults) : c.text);
      // 숨김 알림(새 탭 링크)은 접근성 이름의 몫이지 셀 값이 아니다 — 검색·정렬·내려받기 글자에서 뺀다.
      const doc = new DOMParser().parseFromString(markup, 'text/html');
      doc.querySelectorAll('.new-tab-hint').forEach((n) => n.remove());
      const text = doc.body.textContent ?? '';
      return { text, html: markup, align: c.align };
    };
    const headers = token.header.map(cell);
    const rows = token.rows.map((row: Tokens.TableCell[]) => row.map(cell));
    return UTableBlock.buildHTML({ headers, rows });
  }

  /**
   * 마크다운 소스에 섞인 원시 HTML(블록/인라인 공통 — marked는 두 경우 모두
   * 같은 `html` 렌더러 훅을 쓴다)을 렌더하지 않고 텍스트로 escape합니다.
   * marked v5+는 sanitize 옵션을 제거하고 이 판단을 소비자에게 위임했다.
   */
  private renderHtml(token: Tokens.HTML | Tokens.Tag): string {
    const text = escapeHtmlText(token.text);
    // 블록 HTML 은 문단이다 — 맨 글자로 두면 앞 블록이 «마지막 요소» 가 되어 둘 사이의 여백이 사라진다.
    return "block" in token && token.block ? `<p>${text.trim()}</p>` : text;
  }

  /**
   * 마크다운 링크의 href는 protocol을 검사하고(javascript:/data:/vbscript: 등은 `#`로 무력화) 앱의
   * 링크 풀이(`setLinkResolver`)를 거칩니다. marked 기본 렌더러는 URL을 encodeURI할 뿐 protocol을 걸러내지 않는다.
   */
  private renderLink(token: Tokens.Link): string {
    const text = token.tokens ? Parser.parseInline(token.tokens, this.parser.defaults) : token.text;
    // 주소·제목 안에 떨어진 인용은 링크 뒤로 옮긴다(속성 값 안에 태그가 복원되지 않게).
    const [href, inHref] = extractRefPlaceholders(token.href);
    const [title, inTitle] = extractRefPlaceholders(token.title ?? "");
    const target = resolveLinkTarget(href);
    // 갈 데 없는 링크는 글자다 — 누를 수 있게 보이지도, 링크로 읽히지도 않는다.
    if (target === null) return text + inHref + inTitle;
    const safeHref = escapeHtmlAttr(target);
    // html-sink: attr url — href is protocol-checked by resolveLinkTarget and attribute-escaped above
    let out = `<a href="${safeHref}"`;
    // 모델 출력의 링크가 호스트 페이지를 떠나게 하지 않는다 — 새 탭이 기본이고, 앱은 `link-activate` 로
    // 가로챈다. 같은 문서 안 조각(`#…` — 막힌 프로토콜이 무력화된 `#` 포함)만 제자리에서 따라간다.
    const newTab = !safeHref.startsWith("#");
    if (newTab) out += ` target="_blank" rel="noopener noreferrer"`;
    if (title) out += ` title="${escapeHtmlAttr(title)}"`;
    // 새 탭으로 연다는 사실을 접근성 이름에 — 인용·지도 링크와 같은 알림(KWCAG 7.2.1).
    const hint = newTab ? `<span class="new-tab-hint">${escapeHtmlText(messages.text('opensInNewTab'))}</span>` : "";
    out += `>${text}${hint}</a>`;
    return out + inHref + inTitle;
  }

  /**
   * 마크다운 이미지의 src도 `renderLink`와 동일하게 protocol을 검사하고, 이미지 출처 정책
   * (`setAllowedImagePrefixes`)에 대어 봅니다. 막힌 이미지는 `<img>` 를 만들지 않는다 —
   * 요청 자체가 반출 경로이므로 대체 텍스트만 그린다.
   */
  private renderImage(token: Tokens.Image): string {
    // 이미지의 속성(주소·대체 텍스트·제목)에 떨어진 인용은 이미지 뒤로 옮긴다.
    const [href, inHref] = extractRefPlaceholders(token.href);
    const [alt, inAlt] = extractRefPlaceholders(token.text);
    const [title, inTitle] = extractRefPlaceholders(token.title ?? "");
    const refs = inHref + inAlt + inTitle;

    const src = resolveImageSource(href);
    if (src === null) {
      const label = alt
        ? messages.text('imageBlockedNamed', { name: alt })
        : messages.text('imageBlocked');
      return `<span class="image-blocked" part="image-blocked">${escapeHtmlText(label)}</span>` + refs;
    }
    // html-sink: attr — src and alt are attribute-escaped (quotes included)
    let out = `<img src="${escapeHtmlAttr(src)}" alt="${escapeHtmlAttr(alt)}"`;
    if (title) out += ` title="${escapeHtmlAttr(title)}"`;
    out += `>`;
    return out + refs;
  }

  /** 인라인 코드 안에 떨어진 인용은 코드 뒤로 옮긴다 — 코드는 글자 그대로여야 한다. */
  private renderCodespan(token: Tokens.Codespan): string {
    const [text, refs] = extractRefPlaceholders(token.text);
    return `<code>${escapeHtmlText(text)}</code>${refs}`;
  }

  /**
   * 인용/출처 참조객체가 있을때 ref 태그 HTML을 this.placeholder에 보관하고
   * 마크다운 문자열의 해당 위치에 플레이스홀더 센티널을 삽입합니다.
   */
  private insertRefs(value: string, refs: ReferenceCitation[]): string {
    // 참조객체를 endIndex 기준 내림차순으로 정렬하여 뒤에서부터 삽입
    // 인덱스가 정수이고 지금 본문 안에 있는 인용만 넣는다. 스트리밍 중 본문보다 먼저 도착한 인용은
    // 그 텍스트가 올 때까지 기다린다(끝에 붙였다가 제자리로 뛰지 않게). 음수는 `slice` 가 끝에서부터
    // 세어 엉뚱한 자리에 들어가므로 버린다.
    const placeable = refs.filter((r) => Number.isInteger(r.endIndex) && r.endIndex >= 0 && r.endIndex <= value.length);
    const sorted = placeable.sort((a, b) => b.endIndex - a.endIndex);

    for (const ref of sorted) {
      const sources = ref.sources ?? [];
      const label = escapeHtmlText(ref.label ?? `[${refs.indexOf(ref) + 1}]`);
      const link = sources.at(0)?.url;

      let tooltip = "";
      if (sources.length > 0) {
        const cards = sources.map((s) => URefCard.buildHTML(s)).join("");
        tooltip = HtmlBuilder.build("u-ref-card-group", { slot: "tooltip" }, cards);
      }

      const html = HtmlBuilder.build("u-ref-tag", { href: link, index: String(refs.indexOf(ref)) }, label + tooltip);
      const key = this.placeholder.store(html);
      value = value.slice(0, ref.endIndex) + key + value.slice(ref.endIndex);
    }

    return value;
  }

  /**
   * 코드블록 내부의 플레이스홀더 센티널과 그 외 refs 태그를 모두 제거하여 HTML이 코드로
   * 렌더링되도록 합니다.
   *
   * ⚠**작성자가 쓴 `<!--ref:N-->` 는 더 이상 지우지 않는다.** 종전에는 그것이 우리 내부
   * 플레이스홀더의 형태와 같아 함께 지워졌지만, 이제 그 문자열은 **작성자의 콘텐츠일 뿐**
   * 이므로 코드블록 안에서 적힌 그대로 보이는 것이 옳다.
   */
  private removeRefs(value: string): string {
    // u-ref-tag 전체 블록 제거(내부 카드/그룹 포함)
    value = value.replace(/<u-ref-tag\b[^>]*>[\s\S]*?<\/u-ref-tag>/gi, "");
    // 우리가 삽입한 플레이스홀더 센티널 제거 — 형태는 HtmlPlaceholder 가 단독으로 안다
    value = stripRefPlaceholders(value);
    // 그 외 HTML은 모두 텍스트로
    return value;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "u-marked-block": UMarkedBlock;
  }
  interface HTMLElementEventMap {
    /** `u-marked-block` 의 제목이 바뀌었다. */
    "headings-change": CustomEvent<null>;
  }
}