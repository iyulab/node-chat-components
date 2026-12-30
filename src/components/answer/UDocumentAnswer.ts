import { html, nothing, type PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';

import { UElement } from '@iyulab/components/base';
import { Locale } from '@iyulab/components/utilities/locale';
import '../blocks/UMarkedBlock.js';
import type { ReferenceSelectEvent } from '../../events/ReferenceSelectEvent.js';
import type { AnswerPassage, DocumentAnswer } from '../../types/Answer.js';
import type { ReferenceCitation } from '../../types/References.js';
import { citationsIn } from '../../utilities/citations.js';
import { messages } from '../../utilities/messages.js';
import { notice, noticeStyles } from '../notice.js';
import { answerStyles } from './answer.styles.js';
import { styles } from './UDocumentAnswer.styles.js';

/** 구절에서 먼저 보일 글자 수 */
const SHOWN = 280;

/**
 * 문서에서 찾아 만든 답입니다. 글의 `[n]` 이 표시가 되고, 누르면 아래 구절 목록의 그 줄로 갑니다. 글이 인용하지 않은 구절은 흐리게
 * 남습니다.
 *
 * @csspart notice - 거둔 글을 알리는 줄
 * @csspart passages - 찾은 구절의 목록
 */
@customElement('u-document-answer')
export class UDocumentAnswer extends UElement {
  static styles = [super.styles, noticeStyles, answerStyles, styles];

  /** 답의 글(마크다운) — `[n]` 이 구절의 번호다 */
  @property({ type: String }) text = '';
  /** 찾은 구절과 인용한 번호 */
  @property({ type: Object }) data?: DocumentAnswer;

  /** 글에서 누른 번호 */
  @state() private selected?: number;
  @state() private whole: ReadonlySet<number> = new Set();

  private cited: { value: string; refs: ReferenceCitation[] } = { value: '', refs: [] };

  protected willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    if (!changed.has('text') && !changed.has('data')) return;
    this.selected = undefined;
    const passages = new Map(this.data?.citations?.map((p) => [p.n, p]));
    this.cited = citationsIn(this.text, (n) => {
      const passage = passages.get(n);
      return passage && { type: 'document', title: [passage.title, passage.heading].filter(Boolean).join(' · '), snippet: cut(passage.content) };
    });
  }

  render() {
    const passages = this.data?.citations ?? [];
    const marked = this.data?.cited ?? this.cited.refs.map((r) => Number(r.label));
    // 표시를 쓰지 않는 서버의 답은 무엇에 기댔는지 알 수 없다 — «인용한 것 0개» 라고 하지도, 구절을 흐리게 하지도 않는다.
    const known = this.data?.cited !== undefined || marked.length > 0;
    const cited = new Set(marked);
    return html`<div class="base">
      ${this.data?.outcome === 'unverified'
        ? notice('warn', undefined, this.text || messages.text('textWithheld'))
        : this.text ? html`<u-marked-block .value=${this.cited.value} .refs=${this.cited.refs} @reference-select=${this.handleSelect}></u-marked-block>` : nothing}
      ${passages.length ? html`<details class="passages" part="passages" open>
        <summary>${known
          ? messages.text('passagesFound', { count: passages.length, cited: passages.filter((p) => cited.has(p.n)).length })
          : messages.text('passagesOnly', { count: passages.length })}</summary>
        <ol role="list">${passages.map((p) => this.renderPassage(p, !known || cited.has(p.n)))}</ol>
      </details>` : nothing}
    </div>`;
  }

  private renderPassage(passage: AnswerPassage, cited: boolean) {
    const { n, title, heading, content } = passage;
    const rest = this.whole.has(n) ? 0 : content.length - cut(content).length;
    return html`<li data-n=${n} tabindex="-1" class="${cited ? '' : 'uncited'} ${this.selected === n ? 'selected' : ''}">
      <span class="number">${n}</span>
      <div dir="auto"><span class="title">${title}</span>${heading ? html` <span class="heading">· ${heading}</span>` : nothing}</div>
      <div class="content" dir="auto">${rest > 0 ? html`${cut(content)}… <button class="rest" type="button" @click=${() => { this.whole = new Set(this.whole).add(n); }}>${messages.text('showRest', { count: rest.toLocaleString(Locale.get()) })}</button>` : content}</div>
    </li>`;
  }

  /** 누른 번호의 구절로 간다 — 초점도 옮겨 보조기기가 그 구절을 읽는다. */
  private handleSelect = async (e: ReferenceSelectEvent): Promise<void> => {
    e.stopPropagation();
    const ref = this.cited.refs[e.detail.index];
    if (!ref) return;
    this.selected = Number(ref.label);
    await this.updateComplete;
    const list = this.renderRoot.querySelector('details');
    if (list) list.open = true;
    const row = this.renderRoot.querySelector<HTMLElement>(`li[data-n="${this.selected}"]`);
    row?.focus({ preventScroll: true });
    row?.scrollIntoView({ block: 'nearest' });
  };
}

/** 앞부분 — 글자(이모지 · 결합 문자)를 가르지 않게 낱말 사이에서 자른다. */
function cut(content: string): string {
  if (content.length <= SHOWN * 1.2) return content;
  const at = content.lastIndexOf(' ', SHOWN);
  return content.slice(0, at > SHOWN / 2 ? at : SHOWN).replace(/[\uD800-\uDBFF]$/, '');
}

declare global {
  interface HTMLElementTagNameMap {
    'u-document-answer': UDocumentAnswer;
  }
}
