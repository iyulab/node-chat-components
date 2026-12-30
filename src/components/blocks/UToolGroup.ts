import { html, nothing, type PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';

import { UElement } from '@iyulab/components/base';
import type { ReasoningPart, ToolPart, ToolState } from '../../types/Turn.js';
import { Elapsed, took } from '../../utilities/elapsed.js';
import { messages } from '../../utilities/messages.js';
import { stateMark, stepHeader, stepMeta } from './stepHeader.js';
import { stepStyles } from './step.styles.js';
import { styles } from './UToolGroup.styles.js';
import './UToolBlock.js';
import './UReasoningBlock.js';

/** 접힌 묶음 밖에 보이는 실패한 줄의 수. */
const SHOWN_FAILURES = 3;
/** 이만큼 조용해야 다 끝난 것으로 알린다(ms) — 도구와 도구 사이의 틈은 끝이 아니다. */
const SETTLED_AFTER = 1_000;

/**
 * 글과 글 사이의 도구 호출과 추론을 한 줄로 묶습니다. 하는 중에는 지금 하는 일을, 끝나면 몇 번 썼는지를 보이고 누르면 하나씩
 * 펼쳐집니다. 실패한 호출은 접혀 있어도 까닭과 함께 아래에 남습니다(많으면 마지막 셋).
 *
 * 조각이 하나뿐이면 묶음 줄 없이 그 줄만 그립니다. 조각은 `groupTurnParts` 로 묶을 수 있습니다. 보조기기에는 시작할 때 한 번,
 * 다 끝난 뒤 한 번 알립니다.
 *
 * @csspart header - 묶음의 한 줄
 * @csspart label - 그 줄의 글자
 * @csspart rows - 펼친 줄들(접혀 있으면 실패한 줄)
 */
@customElement('u-tool-group')
export class UToolGroup extends UElement {
  static styles = [super.styles, stepStyles, styles];

  /** 차례대로의 도구 호출과 추론 */
  @property({ attribute: false }) parts: readonly (ToolPart | ReasoningPart)[] = [];
  /** 펼침 여부 */
  @property({ type: Boolean, reflect: true }) open = false;

  @state() private announcement = '';

  private readonly elapsed = new Elapsed(this);
  private wasRunning = false;
  private settling?: ReturnType<typeof setTimeout>;

  disconnectedCallback(): void {
    super.disconnectedCallback();
    clearTimeout(this.settling);
  }

  protected willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (!changed.has('parts')) return;
    const current = this.current;
    this.elapsed.watch(current && `${current.type}:${current.id}`, current?.startedAt);
    this.announce(!!current);
  }

  render() {
    const parts = this.shown;
    if (parts.length === 0) return nothing;
    return html`
      <span class="visually-hidden" role="status">${this.announcement}</span>
      ${parts.length === 1 ? this.renderPart(parts[0]) : this.renderGroup(parts)}
    `;
  }

  private renderGroup(parts: (ToolPart | ReasoningPart)[]) {
    const current = this.current;
    const { tools, failed, denied } = this.counts;
    const halted = !current && parts.some((p) => p.state === 'stopped');
    const state: ToolState = current ? 'running' : halted ? 'stopped' : 'done';
    const facts = [
      current && tools.length > 1 ? messages.text('callNumber', { n: tools.length }) : '',
      denied && (current || denied < tools.length) ? messages.text('deniedCount', { count: denied }) : '',
      halted ? messages.text('stepStopped') : '',
      current ? '' : this.total(parts),
    ].filter(Boolean).join(' · ');
    const rows = this.open ? parts : failed.slice(-SHOWN_FAILURES);
    return html`
      ${stepHeader(this.open, this.toggle, html`
        ${stateMark(state)}
        <span class="label ${current ? 'running' : ''}" part="label"><bdi>${current ? this.nameOf(current) : this.summary}</bdi></span>
        ${stepMeta(facts)}
        ${current ? stepMeta(facts && this.elapsed.text ? `· ${this.elapsed.text}` : this.elapsed.text, true) : nothing}
        ${failed.length ? html`<span class="meta failed">${messages.text('failedCount', { count: failed.length })}</span>` : nothing}
      `)}
      ${rows.length ? html`
        <div class="rows" part="rows">${repeat(rows, (p) => `${p.type}:${p.id}`, (p) => this.renderPart(p))}</div>` : nothing}
    `;
  }

  private renderPart(part: ToolPart | ReasoningPart) {
    if (part.type === 'reasoning') {
      return html`<u-reasoning-block .value=${part.text} .state=${part.state} .startedAt=${part.startedAt} .endedAt=${part.endedAt}></u-reasoning-block>`;
    }
    return html`<u-tool-block .name=${part.name} .label=${part.label} .state=${part.state} .input=${part.input} .output=${part.output}
      .error=${part.error} .startedAt=${part.startedAt} .endedAt=${part.endedAt}></u-tool-block>`;
  }

  private toggle = (): void => {
    this.open = !this.open;
  };

  /** 빈 추론은 줄이 아니다. */
  private get shown(): (ToolPart | ReasoningPart)[] {
    return this.parts.filter((p) => p.type === 'tool' || p.state === 'running' || !!p.text.trim());
  }

  /** 지금 하는 일 — 여럿이 함께 돌면 가장 나중에 시작한 것. */
  private get current(): ToolPart | ReasoningPart | undefined {
    return this.parts.findLast((p) => p.state === 'running');
  }

  private get counts() {
    const tools = this.parts.filter((p) => p.type === 'tool');
    return { tools, failed: tools.filter((p) => p.state === 'failed'), denied: tools.filter((p) => p.state === 'denied').length };
  }

  private get summary(): string {
    const { tools, denied } = this.counts;
    const used = tools.length - denied;
    if (tools.length === 0) return messages.text('thought');
    if (used === 0) return messages.text('deniedCount', { count: denied });
    return messages.text(used === 1 ? 'toolUsedOnce' : 'toolsUsed', { count: used });
  }

  private nameOf(part: ToolPart | ReasoningPart): string {
    return part.type === 'tool' ? part.label || part.name : messages.text('thinking');
  }

  /** 처음부터 끝까지 — 함께 돈 도구를 두 번 세지 않는다. 하나라도 때를 모르면 말하지 않는다. */
  private total(parts: (ToolPart | ReasoningPart)[]): string {
    const ran = parts.filter((p) => p.state !== 'denied');
    if (ran.some((p) => p.startedAt === undefined || p.endedAt === undefined)) return '';
    return took(Math.min(...ran.map((p) => p.startedAt!)), Math.max(...ran.map((p) => p.endedAt!)));
  }

  private announce(running: boolean): void {
    const { tools, failed } = this.counts;
    if (tools.length === 0 || running === this.wasRunning) return;
    this.wasRunning = running;
    clearTimeout(this.settling);
    if (running) {
      // 도구마다 말하지 않는다 — 스무 번 부르는 답에서 낭독기가 답을 읽지 못한다.
      this.announcement ||= messages.text('usingTools');
      return;
    }
    this.settling = setTimeout(() => {
      this.announcement = [this.summary, failed.length ? messages.text('failedCount', { count: failed.length }) : ''].filter(Boolean).join(', ');
    }, SETTLED_AFTER);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'u-tool-group': UToolGroup;
  }
}
