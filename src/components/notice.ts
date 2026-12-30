import { css, html, nothing } from 'lit';
import '@iyulab/components/icon';

/** 답의 앞이나 끝에 붙는 알림 한 줄 — 스레드와 답 블록이 같은 모양을 쓴다. */
export function notice(tone: 'bad' | 'warn' | 'info', title: string | undefined, detail?: unknown, action?: unknown) {
  return html`<div class="notice ${tone}" part="notice">
    <u-icon lib="internal" name=${tone === 'info' ? 'info-circle-fill' : 'alert-triangle-fill'} aria-hidden="true"></u-icon>
    <div class="said">${title ? html`<b>${title}</b> ` : nothing}${detail}</div>
    ${action ?? nothing}
  </div>`;
}

export const noticeStyles = css`
  .notice {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;
    padding: 10px 12px;
    border-radius: 8px;
    font-size: max(var(--chat-min-font-size, 0px), 0.9em);
    line-height: 1.5;
  }
  /* 글이 설 폭이 없으면 단추가 다음 줄로 간다. */
  .notice .said {
    flex: 1 1 min(200px, calc(100% - 40px));
    min-width: 0;
  }
  .notice u-button,
  .notice u-icon {
    flex: none;
  }
  .notice.bad {
    background-color: var(--u-danger-bg-color, #FFEBEE);
  }
  .notice.bad > u-icon {
    color: var(--u-danger-color-strong, #C62828);
  }
  .notice.warn {
    background-color: var(--u-warning-bg-color, #FFF59D);
  }
  .notice.warn > u-icon {
    color: var(--u-warning-color-strong, #8A4A00);
  }
  .notice.info {
    background-color: var(--u-neutral-200, #EEEEEE);
  }
  .notice.info > u-icon {
    color: var(--u-txt-color-weak, #616161);
  }
`;
