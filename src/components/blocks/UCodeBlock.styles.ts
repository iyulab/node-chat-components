import { css } from "lit";

export const styles = css`
  :host {
    --hljs-text-color: #24292e;
    --hljs-keyword-color: #d73a49;
    --hljs-entity-color: #6f42c1;
    --hljs-constant-color: #005cc5;
    --hljs-string-color: #032f62;
    --hljs-variable-color: #e36209;
    --hljs-comment-color: #6a737d;
    --hljs-entity-tag-color: #22863a;
    --hljs-markup-heading-color: #005cc5;
    --hljs-markup-list-color: #735c0f;
    --hljs-addition-color: #22863a;
    --hljs-addition-bg-color: #f0fff4;
    --hljs-deletion-color: #b31d28;
    --hljs-deletion-bg-color: #ffeef0;
  }
  /* ★다크 팔레트는 light-dark() 로 싣는다 — 종전에는 :host-context([theme="dark"]) 였고,
     그 선택자는 **Firefox·Safari 에서 미지원**이라 두 브라우저에서 다크 구문 강조가 적용된
     적이 없다(라이트용 색이 어두운 코드블록 위에 그대로 남았다).

     왜 light-dark() 인가: 테마 표시(theme 속성)는 문서 루트에 있고 이 팔레트는 섀도 루트
     안에 있다. 그 경계를 넘는 수단 중 상속되는 것은 color-scheme 뿐이고, 토큰 시트가
     :root[theme="dark"] { color-scheme: dark } 로 이미 선언한다 — 상속 프로퍼티라
     섀도 안까지 닿는다.

     ⚠**:host 에 color-scheme 을 선언하지 말 것.** 선언하면 루트에서 상속받은 값을 덮어
     OS 선호를 따르게 되어, 앱이 라이트인데 OS 가 다크면 코드블록만 어두워진다.

     ⚠**이 방식을 --u-* 디자인 토큰으로 확대하지 말 것.** getComputedStyle 로 읽는 소비자
     (같은 패키지의 UChartBlock 이 Chart.js 기본값을 그렇게 세팅한다)에게는 해석된 색이
     아니라 light-dark(...) **문자열 그대로** 돌아온다. 여기 팔레트는 CSS 안에서만 쓰이므로
     안전하다. */
  @supports (color: light-dark(#000, #fff)) {
    :host {
      --hljs-text-color: light-dark(#24292e, #c9d1d9);
      --hljs-keyword-color: light-dark(#d73a49, #ff7b72);
      --hljs-entity-color: light-dark(#6f42c1, #d2a8ff);
      --hljs-constant-color: light-dark(#005cc5, #79c0ff);
      --hljs-string-color: light-dark(#032f62, #a5d6ff);
      --hljs-variable-color: light-dark(#e36209, #ffa657);
      --hljs-comment-color: light-dark(#6a737d, #8b949e);
      --hljs-entity-tag-color: light-dark(#22863a, #7ee787);
      --hljs-markup-heading-color: light-dark(#005cc5, #1f6feb);
      --hljs-markup-list-color: light-dark(#735c0f, #f2cc60);
      --hljs-addition-color: light-dark(#22863a, #aff5b4);
      --hljs-addition-bg-color: light-dark(#f0fff4, #033a16);
      --hljs-deletion-color: light-dark(#b31d28, #ffdcd7);
      --hljs-deletion-bg-color: light-dark(#ffeef0, #67060c);
    }
  }

  /* 상자(여백 · 테두리 · 면)는 섀도 안 .base 가 그린다 — 호스트에 두면 문서의 전역 리셋(Tailwind preflight 류)이 이긴다. */
  :host {
    display: block;
    width: 100%;
  }
  .base {
    padding: 8px 16px;
    border: 1px solid var(--u-border-color);
    border-radius: 8px;
    background-color: var(--u-neutral-100);
  }

  .header {
    width: 100%;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 12px;
    user-select: none;
  }
  .header .status {
    display: inline-flex;
    font-size: max(var(--chat-min-font-size, 0px), calc(12em / 16));
    color: var(--u-txt-color-strong);
  }
  .header .lang {
    font-family: var(--u-font-base, Arial, Helvetica, sans-serif);
    font-size: max(var(--chat-min-font-size, 0px), calc(12em / 16));
    font-weight: 300;
    color: var(--u-txt-color-strong);
  }
  /* 복사 버튼의 기본 크기(18px)는 블록의 글자 크기를 따라 줄고 는다 — 머리 줄의 다른 글자와 같은 비례다. */
  .header u-copy-button {
    font-size: calc(18em / 16);
  }

  /* highlight.js styles */
  .hljs {
    display: block;
    margin: 0;
    padding: 0;
    color: var(--hljs-text-color);
    font-family: var(--u-font-mono, ui-monospace, SFMono-Regular, SF Mono, Menlo, Consolas, Liberation Mono, monospace);
    font-size: max(var(--chat-min-font-size, 0px), calc(14em / 16));
    line-height: 1.45;
    white-space: pre;
    /* 코드는 읽는 방향이 페이지가 아니라 언어다 — RTL 페이지에서 문단 방향이 rtl 이면 괄호 · 세미콜론이 줄 끝에서 뒤집혀 코드가 깨진다. */
    direction: ltr;
    unicode-bidi: isolate;
    overflow: auto;
    scrollbar-width: thin;
    scrollbar-color: var(--u-scrollbar-color) transparent;
  }

  .hljs-doctag,
  .hljs-keyword,
  .hljs-meta .hljs-keyword,
  .hljs-template-tag,
  .hljs-template-variable,
  .hljs-type,
  .hljs-variable.language_ {
    color: var(--hljs-keyword-color);
  }

  .hljs-title,
  .hljs-title.class_,
  .hljs-title.class_.inherited__,
  .hljs-title.function_ {
    color: var(--hljs-entity-color);
  }

  .hljs-attr,
  .hljs-attribute,
  .hljs-literal,
  .hljs-meta,
  .hljs-number,
  .hljs-operator,
  .hljs-variable,
  .hljs-selector-attr,
  .hljs-selector-class,
  .hljs-selector-id {
    color: var(--hljs-constant-color);
  }

  .hljs-regexp,
  .hljs-string,
  .hljs-meta .hljs-string {
    color: var(--hljs-string-color);
  }

  .hljs-built_in,
  .hljs-symbol {
    color: var(--hljs-variable-color);
  }

  .hljs-comment,
  .hljs-code,
  .hljs-formula {
    color: var(--hljs-comment-color);
  }

  .hljs-name,
  .hljs-quote,
  .hljs-selector-tag,
  .hljs-selector-pseudo {
    color: var(--hljs-entity-tag-color);
  }

  .hljs-subst {
    color: var(--hljs-text-color);
  }

  .hljs-section {
    color: var(--hljs-markup-heading-color);
    font-weight: bold;
  }

  .hljs-bullet {
    color: var(--hljs-markup-list-color);
  }

  .hljs-emphasis {
    color: var(--hljs-text-color);
    font-style: italic;
  }

  .hljs-strong {
    color: var(--hljs-text-color);
    font-weight: bold;
  }

  .hljs-addition {
    color: var(--hljs-addition-color);
    background-color: var(--hljs-addition-bg-color);
  }

  .hljs-deletion {
    color: var(--hljs-deletion-color);
    background-color: var(--hljs-deletion-bg-color);
  }

  .hljs-char.escape_,
  .hljs-link,
  .hljs-params,
  .hljs-property,
  .hljs-punctuation,
  .hljs-tag {
    color: currentColor;
  }

  /* 남는 자리를 채운다 — 인라인 style 속성은 엄격한 CSP(style-src)에 막힌다. */
  .spacer {
    flex: 1;
  }
`;