import { css } from "lit";
import { visuallyHidden } from '../../utilities/visuallyHidden.js';

export const styles = css`
  :host {
    display: block;
    /* 위치 지정 — 안의 숨김 문구(절대 위치 · 1px)의 포함 블록이 이 요소가 된다. 없으면 포함 블록이 문서 전체라 호스트의
       overflow 감싸개를 건너뛰고 그 정적 위치에서 문서를 늘렸다(위치 지정되지 않은 스크롤 상자 안에서). */
    position: relative;
    width: 380px;
  }
  /* 상자(여백 · 테두리 · 면)는 섀도 안 .base 가 그린다 — 호스트에 두면 문서의 전역 리셋(Tailwind preflight 류)이 이긴다. */
  .base {
    padding: 6px;
    border: 1px solid var(--u-border-color);
    border-radius: 8px;
    background: var(--u-panel-bg-color);
  }

  a {
    display: flex;
    flex-direction: column;
    padding: 6px;
    color: inherit;
    text-decoration: none;
    transition: all var(--u-duration-normal, 220ms) ease;
  }
  a:hover {
    color: var(--u-txt-color-hover, #1565C0);
    background-color: var(--u-neutral-50);
  }

  .header {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .favicon {
    width: 20px;
    height: 20px;
    object-fit: contain;
  }

  .title {
    font-size: max(var(--chat-min-font-size, 0px), calc(14em / 16));
    font-weight: 600;
    line-height: 1.4;
    white-space: nowrap;
    text-overflow: ellipsis; /* ellipsis-ok: the card links to the source, which carries the full title */
    overflow: hidden;
  }

  .badge {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 4px;
    font-size: max(var(--chat-min-font-size, 0px), calc(12em / 16));
    line-height: 1;
    font-weight: 600;
    text-transform: uppercase;
    padding: 4px 8px;
    border-radius: 4px;
    white-space: nowrap;
  }
  .badge[type="web"] {
    color: var(--u-info-color-strong, #1565C0);
    background: var(--u-blue-0);
  }
  .badge[type="document"] {
    color: var(--u-success-color-strong, #1B5E20);
    background: var(--u-green-0);
  }
  .badge u-icon {
    color: inherit;
  }

  .body {
    display: -webkit-box;
    color: var(--u-txt-color-weak);
    font-size: max(var(--chat-min-font-size, 0px), calc(12em / 16));
    line-height: 1.5;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
    text-overflow: ellipsis; /* ellipsis-ok: the card links to the source, which carries the full text */
    margin-top: 8px;
  }

  /* 출처 미리보기 — 본문 위, 카드 폭 안. 도표·그림이 잘리지 않게 담는다(contain). */
  .preview {
    display: block;
    align-self: flex-start;
    max-width: 100%;
    max-height: 160px;
    margin-top: 8px;
    object-fit: contain;
    border-radius: 4px;
  }
  .preview-blocked {
    margin-top: 8px;
    color: var(--u-txt-color-weak);
    font-size: max(var(--chat-min-font-size, 0px), calc(12em / 16));
    line-height: 1.5;
  }

  .footer {
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
    margin-top: 8px;
  }

  .tag {
    font-size: max(var(--chat-min-font-size, 0px), calc(10em / 16));
    line-height: 1.4;
    color: var(--u-txt-color-weak);
    background: var(--u-neutral-100);
    padding: 2px 6px;
    border-radius: 4px;
    white-space: nowrap;
  }
  /* 새 창 알림 — 화면에는 없고 접근성 이름에만 붙는다(KWCAG 7.2.1). */
  .new-tab-hint {
    ${visuallyHidden}
  }

  /* 남는 자리를 채운다 — 인라인 style 속성은 엄격한 CSP(style-src)에 막힌다. */
  .spacer {
    flex: 1;
  }
`;
