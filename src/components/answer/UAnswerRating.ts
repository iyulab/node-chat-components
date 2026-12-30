import { html, nothing, type PropertyValues } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';

import '@iyulab/components/button';
import '@iyulab/components/icon-button';
import '@iyulab/components/textarea';
import type { UTextarea } from '@iyulab/components/textarea';
import { UElement } from '@iyulab/components/base';
import '../../utilities/icons.js';
import type { RateEventDetail } from '../../events/AnswerEvents.js';
import type { TurnRating } from '../../types/Turn.js';
import { messages } from '../../utilities/messages.js';
import { styles } from './UAnswerRating.styles.js';

/**
 * 답이 좋았는지 매깁니다. 별로라고 하면 곧바로 매기고 까닭을 더 묻습니다 — 까닭을 적지 않고 닫아도 평가는 남습니다. 누른 것을 다시
 * 누르면 지웁니다. 매긴 것을 스스로 바꾸지 않습니다: 이벤트를 받은 쪽이 `rating` 을 고칩니다.
 *
 * @event {CustomEvent<RateEventDetail>} rate - 매기거나(`rating`) 지웠다(`null`)
 */
@customElement('u-answer-rating')
export class UAnswerRating extends UElement {
  static styles = [super.styles, styles];

  /** 지금 매겨진 것 */
  @property({ type: Object }) rating?: TurnRating;
  /** 별로일 때 고를 까닭들. 없으면 적는 칸만 있다. */
  @property({ type: Array }) reasons: readonly string[] = [];

  @state() private asking = false;
  @state() private picked?: string;

  @query('u-textarea') private more?: UTextarea;
  @query('form') private form?: HTMLFormElement;

  protected willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    // 밖에서 지웠거나 되돌렸다.
    if (changed.has('rating') && changed.get('rating')?.value === 'bad' && this.rating?.value !== 'bad') this.asking = false;
  }

  render() {
    const { value, reason } = this.rating ?? {};
    const said = value === 'good' ? messages.text('ratedGood')
      : value === 'bad' ? (reason ? messages.text('ratedBadFor', { reason }) : messages.text('ratedBad')) : '';
    return html`
      <div class="buttons">
        <u-icon-button class="good" lib="internal-chat" name="thumb-up" aria-pressed=${value === 'good' ? 'true' : 'false'}
          @click=${() => this.press('good')}>${messages.text('rateGood')}</u-icon-button>
        <u-icon-button class="bad" lib="internal-chat" name="thumb-down" aria-pressed=${value === 'bad' ? 'true' : 'false'}
          @click=${() => this.press('bad')}>${messages.text('rateBad')}</u-icon-button>
        <span class="said" role="status" dir="auto">${this.asking ? '' : said}</span>
      </div>
      ${this.asking ? this.renderForm() : nothing}
    `;
  }

  private renderForm() {
    return html`<form tabindex="-1" aria-labelledby="question" @submit=${this.send} @keydown=${this.handleKeydown}>
      <div class="question" id="question">${messages.text('ratingQuestion')}</div>
      ${this.reasons.length ? html`<div class="reasons" role="group" aria-labelledby="question">${this.reasons.map((reason) => html`
        <button type="button" aria-pressed=${this.picked === reason ? 'true' : 'false'}
          @click=${() => { this.picked = this.picked === reason ? undefined : reason; }}>${reason}</button>`)}</div>` : nothing}
      <u-textarea min-rows="2" maxlength="500" aria-label=${messages.text('ratingMore')} placeholder=${messages.text('ratingMore')}></u-textarea>
      <div class="end">
        <u-button appearance="plain" @click=${this.close}>${messages.text('ratingClose')}</u-button>
        <u-button @click=${this.send}>${messages.text('ratingSend')}</u-button>
      </div>
    </form>`;
  }

  private async press(value: TurnRating['value']): Promise<void> {
    const clear = this.rating?.value === value;
    this.asking = value === 'bad' && !clear;
    this.picked = undefined;
    this.rate(clear ? null : { value });
    if (!this.asking) return;
    await this.updateComplete;
    this.form?.focus();
  }

  private send = (e: Event): void => {
    e.preventDefault();
    const reason = [this.picked, this.more?.value?.trim()].filter(Boolean).join(' — ');
    if (reason) this.rate({ value: 'bad', reason });
    this.close();
  };

  private close = (): void => {
    this.asking = false;
    this.renderRoot.querySelector<HTMLElement>('.bad')?.focus();
  };

  private handleKeydown(e: KeyboardEvent): void {
    if (e.key !== 'Escape' || e.isComposing) return;
    e.stopPropagation();
    this.close();
  }

  private rate(rating: TurnRating | null): void {
    this.fire<RateEventDetail>('rate', { detail: { rating } });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'u-answer-rating': UAnswerRating;
  }
}
