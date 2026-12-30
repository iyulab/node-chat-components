import { html, nothing, type PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';

import '@iyulab/components/copy-button';
import { UElement } from '@iyulab/components/base';
import { Locale } from '@iyulab/components/utilities/locale';
import { enumeratedValues } from '@iyulab/components/utilities/enumerated';
import type { ToolState } from '../../types/Turn.js';
import { Elapsed, took } from '../../utilities/elapsed.js';
import { getToolBlock, type ToolCall } from '../../utilities/ToolRegistry.js';
import { messages, type ChatMessageKey } from '../../utilities/messages.js';
import { readableValue } from '../../utilities/readableValue.js';
import { stateMark, stepHeader, stepMeta } from './stepHeader.js';
import { stepStyles } from './step.styles.js';
import { styles } from './UToolBlock.styles.js';

/** 처음에 보이는 글자 수 — 도구의 출력은 길이를 모른다. */
const SHOWN_CHARS = 4_000;

const STATE_TEXT: Record<ToolState, ChatMessageKey> = {
  running: 'stepRunning', done: 'stepDone', failed: 'stepFailed', denied: 'stepDenied', stopped: 'stepStopped',
};

/**
 * 도구 호출 하나를 보이는 한 줄. 누르면 넣은 것과 나온 것이 펼쳐지고, 실패한 까닭은 접혀 있어도 보입니다.
 *
 * 입력과 출력은 글자로만 그립니다. 어떤 도구의 결과를 따로 그리려면 `registerToolBlock` 으로 요소를 등록합니다.
 * 10초가 지나면 흐른 시간을, 60초가 지나면 아직 하는 중이라고 보입니다. 여럿을 한 줄로 묶는 것은 `u-tool-group` 입니다.
 *
 * @csspart header - 한 줄(펼칠 것이 있으면 단추)
 * @csspart label - 이름 글자
 * @csspart error - 실패한 까닭
 * @csspart body - 펼친 자리
 *
 * @cssproperty [--tool-block-max-height=240px] - 넣은 것 · 나온 것 상자 하나의 최대 높이
 */
@customElement('u-tool-block')
export class UToolBlock extends UElement {
  /** 목록 밖의 값은 어떤 규칙에도 안 걸린다 — 개발 모드에서 한 번 알린다(`UElement.enumerated`). */
  static override enumerated = {
    ...super.enumerated,
    state: enumeratedValues<ToolState>()(['running', 'done', 'failed', 'denied', 'stopped']),
  };

  static styles = [super.styles, stepStyles, styles];

  /** 도구의 이름 — `registerToolBlock` 의 열쇠. `label` 이 없으면 이것이 보인다. */
  @property({ type: String }) name = '';
  /** 사람에게 보일 한 줄 */
  @property({ type: String }) label?: string;
  /** 호출의 상태 */
  @property({ type: String, reflect: true }) state: ToolState = 'running';
  /** 넣은 것 */
  @property({ attribute: false }) input?: unknown;
  /** 나온 것 */
  @property({ attribute: false }) output?: unknown;
  /** 실패한 까닭 */
  @property({ type: String }) error?: string;
  /** 시작한 때(epoch ms). 없으면 하는 중인 것을 처음 본 때부터 센다. */
  @property({ type: Number, attribute: 'started-at' }) startedAt?: number;
  /** 끝난 때(epoch ms). `startedAt` 과 함께 있으면 걸린 시간이 보인다. */
  @property({ type: Number, attribute: 'ended-at' }) endedAt?: number;
  /** 펼침 여부 */
  @property({ type: Boolean, reflect: true }) open = false;

  @state() private whole = { input: false, output: false };

  private readonly elapsed = new Elapsed(this);
  private custom?: HTMLElement;

  protected willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    this.elapsed.watch(this.state === 'running' ? 'call' : undefined, this.startedAt);
  }

  render() {
    const expandable = this.input !== undefined || this.output !== undefined;
    const open = expandable && this.open;
    const running = this.state === 'running';
    const said = this.state === 'denied' || this.state === 'stopped';
    return html`
      ${stepHeader(expandable ? open : undefined, this.toggle, html`
        ${stateMark(this.state)}
        <span class="label ${running ? 'running' : ''}" part="label"><bdi>${this.label || this.name}</bdi></span>
        ${said ? stepMeta(messages.text(STATE_TEXT[this.state]))
          : html`<span class="visually-hidden">${messages.text(STATE_TEXT[this.state] ?? 'stepRunning')}</span>`}
        ${running ? stepMeta(this.elapsed.text, true) : stepMeta(took(this.startedAt, this.endedAt))}
      `)}
      ${this.error ? html`<div class="error" part="error">${this.error}</div>` : nothing}
      ${open ? html`
        <div class="body" part="body">
          ${this.renderValue('input', this.input)}
          ${this.renderCustom() ?? this.renderValue('output', this.output)}
        </div>
      ` : nothing}
    `;
  }

  private toggle = (): void => {
    this.open = !this.open;
  };

  private renderValue(kind: 'input' | 'output', value: unknown) {
    if (value === undefined) return nothing;
    const text = readableValue(value);
    const name = messages.text(kind === 'input' ? 'toolInput' : 'toolOutput');
    const rest = this.whole[kind] ? 0 : text.length - SHOWN_CHARS;
    return html`
      <section>
        <div class="section-header"><span>${name}</span><u-copy-button .value=${text}></u-copy-button></div>
        <pre tabindex="0" role="group" aria-label=${name} .textContent=${rest > 0 ? text.slice(0, SHOWN_CHARS) : text}></pre>
        ${rest > 0 ? html`
          <button class="rest" type="button" @click=${() => { this.whole = { ...this.whole, [kind]: true }; }}>
            ${messages.text('showRest', { count: rest.toLocaleString(Locale.get()) })}
          </button>` : nothing}
      </section>
    `;
  }

  /** 앱이 등록한 요소 — 결과가 있고 그 태그가 정의돼 있을 때만. */
  private renderCustom(): HTMLElement | undefined {
    const block = this.output === undefined ? undefined : getToolBlock(this.name);
    if (!block || !customElements.get(block.tag)) return undefined;
    if (this.custom?.localName !== block.tag) this.custom = document.createElement(block.tag);
    const call: ToolCall = { name: this.name, label: this.label, input: this.input, output: this.output };
    (this.custom as unknown as Record<string, unknown>)[block.property] = call;
    return this.custom;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'u-tool-block': UToolBlock;
  }
}
