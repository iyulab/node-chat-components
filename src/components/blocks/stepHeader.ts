import { html, nothing, type TemplateResult } from 'lit';

import '@iyulab/components/icon';
import '@iyulab/components/spinner';
import '../../utilities/icons.js';
import type { ToolState } from '../../types/Turn.js';

const ICONS: Record<Exclude<ToolState, 'running'>, [lib: string, name: string]> = {
  done: ['internal', 'check'],
  failed: ['internal', 'alert-triangle-fill'],
  denied: ['internal-chat', 'ban'],
  stopped: ['internal-chat', 'player-stop-fill'],
};

/** 상태를 그림으로 — 뜻은 옆의 글이 말하므로 보조기기에는 숨긴다. */
export function stateMark(state: ToolState, done: [lib: string, name: string] = ICONS.done): TemplateResult {
  if (state === 'running') return html`<span class="mark" aria-hidden="true"><u-spinner color="primary"></u-spinner></span>`;
  const [lib, name] = state === 'done' ? done : ICONS[state];
  return html`<span class="mark ${state === 'failed' ? 'failed' : ''}" aria-hidden="true"><u-icon lib=${lib} name=${name}></u-icon></span>`;
}

/** 펼칠 것이 있으면 단추, 없으면 그냥 줄이다. */
export function stepHeader(open: boolean | undefined, toggle: () => void, content: unknown): TemplateResult {
  if (open === undefined) return html`<div class="header" part="header">${content}</div>`;
  return html`
    <button class="header" part="header" type="button" aria-expanded=${open ? 'true' : 'false'} @click=${toggle}>
      ${content}
      <u-icon class="chevron" lib="internal" name="chevron-right" aria-hidden="true"></u-icon>
    </button>
  `;
}

/** 오른쪽의 작은 글. `ticking` 은 초마다 바뀌는 글이라 보조기기의 이름에서 뺀다. */
export function stepMeta(text: string, ticking = false): TemplateResult | typeof nothing {
  if (!text) return nothing;
  return html`<span class="meta" aria-hidden=${ticking ? 'true' : nothing}>${text}</span>`;
}
