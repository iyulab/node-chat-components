import { html, nothing, type PropertyValues } from 'lit';
import { customElement, property, query } from 'lit/decorators.js';

import { UElement } from '@iyulab/components/base';
import { enumeratedValues } from '@iyulab/components/utilities/enumerated';
import type { ReasoningState } from '../../types/Turn.js';
import { Elapsed, took } from '../../utilities/elapsed.js';
import { messages } from '../../utilities/messages.js';
import { stateMark, stepHeader, stepMeta } from './stepHeader.js';
import { stepStyles } from './step.styles.js';
import { styles } from './UReasoningBlock.styles.js';

/**
 * 답에 이르기까지의 생각을 보이는 한 줄. 누르면 글이 펼쳐지고, 쓰는 동안에는 끝을 따라갑니다(위로 올려 읽으면 멈춥니다).
 * 글은 글자 그대로 그립니다. 글이 없으면 하는 중일 때만 보입니다.
 *
 * @csspart header - 한 줄(글이 있으면 단추)
 * @csspart label - «생각하는 중» 글자
 * @csspart body - 펼친 글
 *
 * @cssproperty [--reasoning-block-max-height=240px] - 펼친 글의 최대 높이
 */
@customElement('u-reasoning-block')
export class UReasoningBlock extends UElement {
  /** 목록 밖의 값은 어떤 규칙에도 안 걸린다 — 개발 모드에서 한 번 알린다(`UElement.enumerated`). */
  static override enumerated = {
    ...super.enumerated,
    state: enumeratedValues<ReasoningState>()(['running', 'done', 'stopped']),
  };

  static styles = [super.styles, stepStyles, styles];

  /** 생각의 글 */
  @property({ type: String }) value = '';
  /** 상태 */
  @property({ type: String, reflect: true }) state: ReasoningState = 'running';
  /** 시작한 때(epoch ms). 없으면 하는 중인 것을 처음 본 때부터 센다. */
  @property({ type: Number, attribute: 'started-at' }) startedAt?: number;
  /** 끝난 때(epoch ms). `startedAt` 과 함께 있으면 걸린 시간이 보인다. */
  @property({ type: Number, attribute: 'ended-at' }) endedAt?: number;
  /** 펼침 여부 */
  @property({ type: Boolean, reflect: true }) open = false;

  @query('.body') private body?: HTMLElement;

  private readonly elapsed = new Elapsed(this);
  /** 끝을 보고 있었는가 — 위로 올려 읽는 사람을 끌어내리지 않는다. */
  private following = true;

  protected willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    this.elapsed.watch(this.state === 'running' ? 'thought' : undefined, this.startedAt);
    const body = this.body;
    this.following = !body || body.scrollHeight - body.scrollTop - body.clientHeight < 8;
  }

  protected updated(changed: PropertyValues): void {
    super.updated(changed);
    if (this.state === 'running' && this.following && this.body) this.body.scrollTop = this.body.scrollHeight;
  }

  render() {
    const running = this.state === 'running';
    const text = this.value.trim();
    if (!text && !running) return nothing;
    const open = !!text && this.open;
    const label = messages.text(running ? 'thinking' : 'thought');
    return html`
      ${stepHeader(text ? open : undefined, this.toggle, html`
        ${stateMark(this.state, ['internal-chat', 'bulb'])}
        <span class="label ${running ? 'running' : ''}" part="label">${label}</span>
        ${this.state === 'stopped' ? stepMeta(messages.text('stepStopped')) : nothing}
        ${running ? stepMeta(this.elapsed.text, true) : stepMeta(took(this.startedAt, this.endedAt))}
      `)}
      ${open ? html`<div class="body" part="body" tabindex="0" role="group" aria-label=${label} .textContent=${text}></div>` : nothing}
    `;
  }

  private toggle = (): void => {
    this.open = !this.open;
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'u-reasoning-block': UReasoningBlock;
  }
}
