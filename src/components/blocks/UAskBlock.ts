import { html, nothing, type PropertyValues } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';

import '@iyulab/components/button';
import '@iyulab/components/checkbox';
import '@iyulab/components/textarea';
import type { UCheckbox } from '@iyulab/components/checkbox';
import type { UTextarea } from '@iyulab/components/textarea';
import { UElement } from '@iyulab/components/base';
import { hasFocusWithin } from '@iyulab/components/utilities/elements';
import type { AnswerEventDetail } from '../../events/AskEvents.js';
import type { AskPart } from '../../types/Turn.js';
import { messages } from '../../utilities/messages.js';
import { readableValue } from '../../utilities/readableValue.js';
import { visibleText } from '../../utilities/visibleText.js';
import { styles } from './UAskBlock.styles.js';

/**
 * 사람에게 묻습니다 — 도구를 써도 되는지(승인)와 어느 쪽인지(질문)가 같은 모양입니다. 고를 것과 그 뜻은 앱이 정합니다.
 *
 * 스스로 답하지 않습니다: 권하는 선택지도, 시간이 지나 정해지는 답도 없습니다. 누르면 `answer` 를 낼 뿐이고, 받은 쪽이 `ask` 의
 * `state` 를 바꿔야 «답함» 이 됩니다. 나타날 때 초점을 가져가지 않습니다.
 *
 * 하나를 고르는 물음은 누르면 곧바로 답하고, 여럿을 고르거나 글을 적는 물음은 «보내기» 로 답합니다. 여럿을 고르는 물음의
 * `instant` 선택지(«건너뛰기»)는 확인란이 아니라 단추이고, 그것만으로 답합니다.
 *
 * @csspart base - 물음의 상자
 * @csspart prompt - 묻는 글
 * @csspart description - 고르면 무엇이 열리는지의 한 줄
 * @csspart detail - 무엇에 답하는지
 * @csspart choices - 고를 것들
 *
 * @cssproperty [--ask-block-max-height=240px] - `detail` 의 최대 높이
 *
 * @event {CustomEvent<AnswerEventDetail>} answer - 골랐거나 적었다
 */
@customElement('u-ask-block')
export class UAskBlock extends UElement {
  static styles = [super.styles, styles];

  /** 물음 */
  @property({ type: Object }) ask?: AskPart;

  @state() private text = '';
  @state() private picked: ReadonlySet<string> = new Set();
  @state() private announcement = '';

  @query('.base') private base?: HTMLElement;

  private refocus = false;
  /** 여기서 눌러 답했는가 — 보내는 동안 단추가 꺼지며 초점을 잃는 브라우저가 있다. */
  private pressed = false;

  protected willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    if (!changed.has('ask')) return;
    const was = changed.get('ask');
    const now = this.ask;
    if (was?.id !== now?.id) {
      this.pressed = false;
      this.text = '';
      this.picked = new Set();
    }
    // 단추가 없어지면 초점이 문서로 떨어진다 — 답한 줄로 옮긴다.
    const waiting = (ask?: AskPart) => ask?.state === 'open' || ask?.state === 'sending';
    this.refocus = !!was && waiting(was) && !waiting(now)
      && (hasFocusWithin(this) || (this.pressed && document.activeElement === document.body));
  }

  protected updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    if (!changed.has('ask')) return;
    if (this.refocus) this.base?.focus();
    this.refocus = false;
    // 알림 자리가 선 뒤에 글을 넣어야 읽힌다.
    const news = this.newsOf(changed.get('ask'));
    if (news !== undefined) this.announcement = news;
  }

  /** 선택지에 초점을 둡니다 — 스스로는 하지 않으므로, 위험한 일을 «거절» 에서 시작하려는 앱이 부릅니다. */
  public async focusChoice(key: string): Promise<void> {
    await this.updateComplete;
    this.shadowRoot?.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`)?.focus();
  }

  render() {
    const { ask } = this;
    if (!ask) return nothing;
    const waiting = ask.state === 'open' || ask.state === 'sending';
    return html`
      <span class="visually-hidden" role="status">${this.announcement}</span>
      <div class="base ${waiting ? '' : 'settled'}" part="base" role="group" aria-labelledby="prompt"
        aria-describedby=${ask.description ? 'description' : nothing} tabindex="-1">
        <div class="prompt" part="prompt" dir="auto"><span id="prompt">${visibleText(ask.prompt)}</span>${waiting ? nothing : this.renderAnswer(ask)}</div>
        ${ask.description ? html`<div class="said" id="description" part="description" dir="auto">${visibleText(ask.description)}</div>` : nothing}
        ${waiting ? this.renderQuestion(ask) : this.renderSettled(ask)}
      </div>
    `;
  }

  private renderQuestion(ask: AskPart) {
    const sending = ask.state === 'sending';
    const { choices, multiple, freeText } = ask;
    const boxes = multiple ? choices.filter((c) => !c.instant) : [];
    const buttons = multiple ? choices.filter((c) => c.instant) : choices;
    const pressed = (key: string) => sending && !!ask.answer?.keys.includes(key);
    /** 선택지가 아니라 «보내기» 로 보냈는가 */
    const byButton = sending && !buttons.some((c) => pressed(c.key));
    const button = (c: AskPart['choices'][number]) => html`
      <u-button data-key=${c.key} appearance="outlined" color=${c.tone === 'danger' ? 'danger' : 'neutral'}
        ?loading=${pressed(c.key)} ?disabled=${sending && !pressed(c.key)} @click=${() => this.send([c.key])}>${visibleText(c.label)}</u-button>`;
    return html`
      ${ask.detail === undefined ? nothing : this.renderDetail(ask.detail)}
      ${ask.error !== undefined && !sending ? html`<div class="error" role="alert">${messages.text('askNotSent')}${ask.error ? html` <bdi>${ask.error}</bdi>` : nothing}</div>` : nothing}
      ${!choices.length ? nothing : multiple ? html`
        <div class="options" part="choices">${boxes.map((c) => html`
          <u-checkbox data-key=${c.key} ?disabled=${sending} .checked=${this.picked.has(c.key)} @change=${(e: Event) => this.pick(c.key, (e.target as UCheckbox).checked)}>
            ${visibleText(c.label)}</u-checkbox>`)}</div>` : html`
        <div class="choices" part="choices">${buttons.map(button)}</div>`}
      ${freeText ? html`
        <u-textarea min-rows="1" max-rows="8" ?disabled=${sending} aria-label=${messages.text('askWrite')} placeholder=${messages.text('askWrite')}
          .value=${this.text} @input=${(e: Event) => { this.text = (e.target as UTextarea).value ?? ''; }}></u-textarea>` : nothing}
      ${freeText || multiple ? html`
        <div class="end">${multiple ? buttons.map(button) : nothing}<u-button ?loading=${byButton} ?disabled=${!byButton && (sending || (!this.text.trim() && !this.picked.size))}
          @click=${() => this.send(choices.filter((c) => this.picked.has(c.key)).map((c) => c.key))}>${messages.text('ratingSend')}</u-button></div>` : nothing}
    `;
  }

  private renderAnswer({ choices, answer, state }: AskPart) {
    if (state !== 'answered' || !answer) return nothing;
    const labels = answer.keys.map((key) => choices.find((c) => c.key === key)?.label ?? key);
    return html`${labels.length ? html` <b>${labels.map((l, i) => html`${i ? ', ' : ''}<bdi>${visibleText(l)}</bdi>`)}</b>` : nothing}${
      answer.text ? html` — <bdi class="wrote">${answer.text}</bdi>` : nothing}`;
  }

  private renderSettled(ask: AskPart) {
    return html`
      ${ask.state === 'closed' ? html`<div class="said">${messages.text('askClosed')}</div>` : nothing}
      ${ask.note ? html`<div class="said" dir="auto">${ask.note}</div>` : nothing}
      ${ask.detail === undefined ? nothing : html`
        <details><summary>${messages.text('askDetail')}</summary>${this.renderDetail(ask.detail)}</details>`}
    `;
  }

  private renderDetail(detail: unknown) {
    return html`<pre part="detail" tabindex="0" role="group" aria-label=${messages.text('askDetail')} .textContent=${visibleText(readableValue(detail))}></pre>`;
  }

  private pick(key: string, on: boolean): void {
    const next = new Set(this.picked);
    if (on) next.add(key);
    else next.delete(key);
    this.picked = next;
  }

  private send(keys: string[]): void {
    const { ask } = this;
    if (ask?.state !== 'open') return;
    this.pressed = true;
    const text = ask.freeText ? this.text.trim() : '';
    this.fire<AnswerEventDetail>('answer', { detail: { askId: ask.id, keys, ...(text && { text }) } });
  }

  /** 새로 들을 것 — 물었을 때와 답이 받아들여졌을 때. 끝난 채로 열린 물음은 소식이 아니다. */
  private newsOf(was: AskPart | undefined): string | undefined {
    const now = this.ask;
    if (!now) return '';
    if (now.state === 'open' && was?.id !== now.id) return messages.text('askWaiting', { prompt: [now.prompt, now.description].filter(Boolean).join(' ') });
    if (was?.id !== now.id || was.state === now.state) return undefined;
    if (now.state === 'answered') return messages.text('askAnswered');
    if (now.state === 'closed') return messages.text('askClosed');
    return undefined;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'u-ask-block': UAskBlock;
  }
}
