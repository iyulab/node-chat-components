import { html, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';

import '@iyulab/components/button';
import '@iyulab/components/icon';
import { UElement } from '@iyulab/components/base';
import { formatDateRange } from '@iyulab/components/utilities/format';
import '../../utilities/icons.js';
import '../blocks/UMarkedBlock.js';
import '../blocks/UTableBlock.js';
import type { ComposeEventDetail } from '../../events/AnswerEvents.js';
import type { DataAnswer } from '../../types/Answer.js';
import { answerTable, evidenceIn } from '../../utilities/answerTable.js';
import { messages } from '../../utilities/messages.js';
import { notice, noticeStyles } from '../notice.js';
import { answerStyles } from './answer.styles.js';
import { styles } from './UDataAnswer.styles.js';

/**
 * 자료를 조회해 만든 답입니다 — 글과 그 근거인 표가 함께 섭니다. 글에서 자료에 있는 값만 표시하고, 답이 물어본 기간으로 한정되지
 * 않았거나 글을 거뒀으면 먼저 알립니다.
 *
 * 합계는 칸 정보(`total: 'sum'`)가 있을 때만 냅니다. 잘린 표에서는 원천이 준 `totals` 만 쓰고 받은 행을 더하지 않습니다.
 *
 * @csspart notice - 기간 · 거둔 글을 알리는 줄
 * @csspart branch - 여러 가지를 물었을 때 갈래 하나
 * @csspart follow-ups - 이어서 물을 것들
 *
 * @event {CustomEvent<ComposeEventDetail>} compose - 입력창에 넣을 글 — 이어서 물을 것이나 «기간 넣어 다시 묻기» 를 눌렀다
 */
@customElement('u-data-answer')
export class UDataAnswer extends UElement {
  static styles = [super.styles, noticeStyles, answerStyles, styles];

  /** 답의 글(마크다운) */
  @property({ type: String }) text = '';
  /** 표와 그것을 읽는 법 */
  @property({ type: Object }) data?: DataAnswer;
  /** 물어본 것 — 있으면 기간이 반영되지 않은 답에 «기간 넣어 다시 묻기» 가 선다 */
  @property({ type: String }) question?: string;

  render() {
    const data = this.data ?? {};
    return html`<div class="base">
      ${this.renderAnswer(data, this.text, this.question)}
      ${data.parts?.length ? html`<div class="branches">${data.parts.map((part, i) => html`
        <section class="branch" part="branch" aria-labelledby="branch-${i}">
          <h3><span class="number">${i + 1}</span><span id="branch-${i}" dir="auto">${part.question}</span></h3>
          ${this.renderAnswer(part, part.text ?? '', part.question)}
          ${this.renderFollowUps(part.followUps)}
        </section>`)}</div>` : nothing}
      ${this.renderFollowUps(data.followUps)}
    </div>`;
  }

  private renderAnswer(data: DataAnswer, text: string, question?: string) {
    if (data.outcome === 'no_views' && text) return notice('info', undefined, text);
    const withheld = data.outcome === 'unverified';
    return html`
      ${data.periodIgnored ? notice('warn', messages.text('periodIgnored'), messages.text('periodIgnoredHint'),
        question ? html`<u-button appearance="outlined" @click=${() => this.compose(question)}>${messages.text('addPeriod')}</u-button>` : undefined) : nothing}
      ${data.periodIsNow ? notice('info', undefined, messages.text('periodIsNow')) : nothing}
      ${withheld ? notice('warn', undefined, text || messages.text('textWithheld')) : nothing}
      ${text && !withheld ? html`<u-marked-block .value=${text} .highlights=${evidenceIn(data)}></u-marked-block>` : nothing}
      ${this.renderTable(data)}
    `;
  }

  private renderTable(data: DataAnswer) {
    const table = answerTable(data, messages.text('total'));
    if (!table) return nothing;
    const shown = table.rows.length;
    const total = data.rowCount ?? undefined;
    const partial = data.truncated || (total !== undefined && total > shown);
    const note = [
      total !== undefined && total > shown ? messages.text('partOfRows', { shown, total }) : messages.text('firstRowsOnly', { shown }),
      table.footer ? messages.text('totalsOfAll') : '',
    ].filter(Boolean).join(' · ');
    const { from, to } = data.period ?? {};
    return html`<u-table-block row-names footer-in-download
      .headers=${table.headers} .rows=${table.rows} .footer=${table.footer}
      .totalRows=${partial ? total : undefined}
      .caption=${from && to ? formatDateRange(from, to, { dateStyle: 'medium' }) : undefined}
      .note=${partial ? note : undefined}></u-table-block>`;
  }

  private renderFollowUps(list?: readonly string[]) {
    if (!list?.length) return nothing;
    return html`<ul class="follow-ups" part="follow-ups" role="list" aria-label=${messages.text('followUps')}>${list.map((text) => html`
      <li><button type="button" @click=${() => this.compose(text)}>
        <u-icon lib="internal-chat" name="message" aria-hidden="true"></u-icon><bdi>${text}</bdi></button></li>`)}</ul>`;
  }

  private compose(text: string): void {
    this.fire<ComposeEventDetail>('compose', { detail: { text } });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'u-data-answer': UDataAnswer;
  }
}
