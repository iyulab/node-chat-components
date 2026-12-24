import { css } from "lit";

export const styles = css`
  :host {
    display: block;
    /* 글자는 글자 토큰에서 읽는다(#1281). 폴백은 시트 값의 복제다(tokens:sync) — 시트가 있든 없든 같은 모습. */
    font-family: var(--u-font-base, 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif);
    font-size: var(--u-text-body-size, 14px);
    font-weight: 400;
    line-height: var(--u-text-body-leading, 1.6);
    color: currentColor;
    background-color: transparent;
  }

  /* 터치 기기에서 편집 칸의 글자가 16px 아래면 iOS Safari 가 포커스 때 화면을 확대한다 — 편집 중에만 하한을 둔다. */
  @media (pointer: coarse) {
    :host([editable]) {
      font-size: max(16px, var(--u-text-body-size, 14px));
    }
  }

  .container {
    position: relative;
    isolation: isolate;
    display: block;
    overflow: hidden;
  }

  textarea {
    position: absolute;
    /* 표시한 구간의 바탕(pre)이 글자 뒤에 선다. */
    z-index: 1;
    top: 0;
    inset-inline: 0;
    bottom: 0;

    display: block;
    border: none;
    outline: none;
    resize: none;
    color: inherit;
    background-color: inherit;
    
    /* 동일 스타일 크기 싱크 */
    margin: 0;
    padding: 0;
    /* 산문이다 — 폭에 맞춰 접는다(#1284: 좁은 채팅 패널에서 가로 스크롤로 잘렸다). 크기 재기용 pre 와 같은 규칙. */
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    font-family: inherit;
    font-size: inherit;
    line-height: inherit;
    overflow: auto;
    scrollbar-width: thin;
    scrollbar-color: var(--u-scrollbar-color) transparent;
  }
  /* 편집 중에는 높이를 재는 pre 와 늘 같은 폭에서 접는다 — 글이 한꺼번에 들어오면(붙여넣기 · 자동 채움) textarea 가
     잠깐 넘쳐 스크롤바가 생기고, 그 폭만큼 좁게 접혀 pre 가 잰 것보다 한 줄 많아져 넘친 채로 남는다(#1284). 두 쪽이 같은
     자리를 비워 둔다. 읽기 전용은 값이 두 쪽에 함께 들어가 그 순간이 없다 — 보낸 글 상자에 빈 띠를 두지 않는다. */
  :host([editable]) textarea,
  :host([editable]) pre {
    scrollbar-gutter: stable;
  }
  /* 바탕 클래스의 초점 고리(:focus-visible)가 위의 outline: none 을 이긴다. 넘침을 자르는 상자 안이라 고리는 온전히 그려지지 않고
     화면에 따라 조각난 선만 남았다 — 초점은 이 칸을 담는 쪽(u-prompt 의 테두리)이 보인다. */
  textarea:focus-visible {
    outline: none;
  }
  textarea[readonly] {
    cursor: default;
  }

  /* 숨김 처리 */
  pre {
    visibility: hidden;
    position: relative;
    display: block;

    /* 동일 스타일 크기 싱크 */
    margin: 0;
    padding: 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    font-family: inherit;
    font-size: inherit;
    line-height: inherit;
    overflow: auto;
    scrollbar-width: thin;

    pointer-events: none;
    user-select: none;
    min-height: 1.5em;
  }

  /* 표시한 구간 — 바탕만 보인다. 여백을 주면 글자 자리가 textarea 와 어긋나므로 두지 않는다. */
  mark {
    visibility: visible;
    color: transparent;
    border-radius: 3px;
    background-color: var(--text-block-mark-background, light-dark(color-mix(in srgb, var(--u-primary-color, #1976D2) 16%, transparent), color-mix(in srgb, var(--u-primary-color, #1976D2) 42%, transparent)));
    -webkit-box-decoration-break: clone;
    box-decoration-break: clone;
  }
  /* 강제 색 모드는 바탕색을 덮는다 — 테두리로 보인다. */
  @media (forced-colors: active) {
    mark {
      outline: 1px solid Highlight;
    }
  }
`;