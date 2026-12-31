import { html, nothing, type PropertyValues } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { guard } from 'lit/directives/guard.js';
import { repeat } from 'lit/directives/repeat.js';

import '@iyulab/components/button';
import '@iyulab/components/copy-button';
import '@iyulab/components/icon';
import '@iyulab/components/icon-button';
import '@iyulab/components/skeleton';
import { UElement } from '@iyulab/components/base';
import { Locale } from '@iyulab/components/utilities/locale';
import '../../utilities/icons.js';
import '../answer/UAnswerRating.js';
import '../answer/UDataAnswer.js';
import '../answer/UDocumentAnswer.js';
import '../blocks/UAskBlock.js';
import '../blocks/UFileBlock.js';
import '../blocks/UMarkedBlock.js';
import '../blocks/UToolGroup.js';
import type { AnswerEvent, AnswerEventDetail } from '../../events/AskEvents.js';
import type { ComposeEventDetail, RateEvent, RateEventDetail } from '../../events/AnswerEvents.js';
import type { DataAnswer, DocumentAnswer } from '../../types/Answer.js';
import type { RetryEventDetail } from '../../events/ThreadEvents.js';
import type { StopEventDetail } from '../../events/StopEvent.js';
import type { AskPart, DataPart, Turn } from '../../types/Turn.js';
import { messages } from '../../utilities/messages.js';
import { groupTurnParts } from '../../utilities/turnEvents.js';
import { notice, noticeStyles } from '../notice.js';
import { styles } from './UThread.styles.js';

/** 단계에 보일 말 — 낱말이면 뒤에 `detail` 이 따로 서고, 함수면 `detail` 을 넣은 말을 스스로 짓는다. */
export type StageLabel = string | ((detail?: string) => string);

/** 이만큼 안이면 맨 아래를 보고 있는 것이다(px). */
const NEAR_END = 40;
/** 사람이 굴린 뒤 이만큼은 그 사람의 스크롤이다(ms) — 손을 뗀 뒤에도 미끄러진다. */
const HAND = 1_000;
const UP_KEYS: ReadonlySet<string> = new Set(['ArrowUp', 'PageUp', 'Home']);
/** 다시 그린 뒤 이만큼은 자리가 저절로 바뀔 수 있다(ms). */
const REDRAWN = 150;

/**
 * 질문과 답을 차례로 그리는 스레드입니다. 서버를 부르지 않습니다 — `turns` 를 받고, 누른 것을 이벤트로 냅니다.
 * 자기 루프를 도는 앱은 이것만 쓰고, 서버의 대화를 잇는 앱은 `ConversationController` 와 함께 씁니다.
 *
 * 스스로 구르는 상자라 높이를 줘야 합니다. 맨 아래를 보고 있으면 자라는 답을 따라가고, 위로 올려 읽으면 그대로 둡니다.
 * 바뀐 턴만 다시 그리므로 턴은 고치지 말고 새 객체로 바꿉니다(`applyTurnEvent` 가 그렇게 합니다).
 *
 * @slot empty - 턴이 하나도 없을 때 보일 것(인사 · 예시 질문)
 *
 * @csspart turn - 질문 하나와 그 답
 * @csspart question - 질문 말풍선
 * @csspart answer - 답
 * @csspart notice - 멈춤 · 끊김 · 실패 · 열지 못함을 알리는 줄
 * @csspart latest - «맨 아래로» 단추
 *
 * @cssproperty [--thread-max-width=920px] - 글줄의 최대 폭
 * @cssproperty [--thread-end-space=40px] - 마지막 답 아래의 빈자리(좁은 곳에서는 24px) — 그 위에 무엇을 겹쳐 띄우는 앱이 늘린다
 *
 * @event {CustomEvent<RetryEventDetail>} retry - 다시 묻기를 눌렀을 때
 * @event {CustomEvent<StopEventDetail>} stop - 답하는 중에 멈추기를 눌렀을 때
 * @event {CustomEvent<ComposeEventDetail>} compose - 입력창에 넣을 글 — 되묻기 칩 · 기간 넣어 다시 묻기 · 읽은 질문 고치기
 * @event {CustomEvent<RateEventDetail>} rate - 답을 매기거나 지웠을 때(`turnId` 와 함께)
 * @event {CustomEvent<AnswerEventDetail>} answer - 물음에 답했을 때(`turnId` 와 함께)
 * @event {CustomEvent<void>} reopen - 열지 못한 대화에서 다시 열기를 눌렀을 때
 */
@customElement('u-thread')
export class UThread extends UElement {
  static styles = [super.styles, noticeStyles, styles];

  /** 질문과 답 — 오래된 것부터 */
  @property({ attribute: false }) turns: readonly Turn[] = [];
  /** 대화를 여는 중 — 뼈대를 보인다 */
  @property({ type: Boolean, reflect: true }) loading = false;
  /** 대화를 열지 못한 까닭. 있으면 턴 대신 알림을 보인다 */
  @property({ type: String }) error?: string;
  /** 단계 이름 → 보일 낱말. 없는 이름은 그대로 보인다. 함수면 `detail` 을 받아 그 단계의 말 전부를 짓는다 */
  @property({ attribute: false }) stageLabels: Readonly<Record<string, StageLabel>> = {};
  /**
   * 구조가 있는 답(`data`)과 물음(`ask`)을 그린다. 아무것도 돌려주지 않으면 물음 · `data-query` · `document-query` 는 이 요소가
   * 그리고, 모르는 `kind` 는 그리지 않는다.
   * 렌더마다 새 함수를 주면 모든 턴이 다시 그려진다.
   */
  @property({ attribute: false }) renderPart?: (part: DataPart | AskPart, turn: Turn) => unknown;

  /** 끝난 답 아래에 더 그린다 — 운영자에게만 보일 실행 문장처럼. 렌더마다 새 함수를 주면 모든 턴이 다시 그려진다. */
  @property({ attribute: false }) renderAfter?: (turn: Turn) => unknown;
  /**
   * 답하는 중인 턴의 맨 아래에 그린다 — 오래 조용한 까닭과 흐른 시간처럼. 턴이 끝나면 사라진다.
   * 렌더마다 새 함수를 주면 모든 턴이 다시 그려진다.
   */
  @property({ attribute: false }) renderRunning?: (turn: Turn) => unknown;
  /**
   * 질문 말풍선의 안을 그린다 — 메뉴에서 시킨 일을 모델에 보낸 긴 지시문 대신 «요약 · 보고서.pdf» 로 보일 때. 아무것도 돌려주지
   * 않으면 질문의 글이다. 렌더마다 새 함수를 주면 모든 턴이 다시 그려진다.
   */
  @property({ attribute: false }) renderQuestion?: (turn: Turn) => unknown;

  /**
   * «다시 묻기» 를 보일 턴. 다시 물으면 같은 일을 또 하는 앱은 함수로 고르고(`(t) => t.state === 'failed'`), 읽기만 하는 화면은
   * `false` 다. 렌더마다 새 함수를 주면 모든 턴이 다시 그려진다.
   */
  @property({ attribute: false }) retryable: boolean | ((turn: Turn) => boolean) = true;

  /** 답을 매길 수 있는가 — `rate` 를 받아 저장할 때 켠다 */
  @property({ type: Boolean }) rateable = false;
  /** 별로일 때 고를 까닭들 */
  @property({ attribute: false }) rateReasons: readonly string[] = [];

  /** 단계를 펼친 턴 */
  @state() private unfolded: ReadonlySet<string> = new Set();
  @state() private away = false;
  @state() private announcement = '';

  @query('.scroller') private scroller?: HTMLElement;
  @query('.turns') private content?: HTMLElement;

  /** 맨 아래를 보고 있는가 */
  private pinned = true;
  private lastTop = 0;
  /** 사람이 마지막으로 굴린 때와 누르고 있는가(스크롤 막대를 끄는 중) */
  private handAt = -Infinity;
  private held = false;
  private drawnAt = -Infinity;
  private readonly resized = new ResizeObserver(() => this.follow());

  connectedCallback(): void {
    super.connectedCallback();
    if (this.scroller) this.observe();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.resized.disconnect();
    this.release();
  }

  /** 구르는 자리에 초점을 둡니다 — 화살표로 읽을 수 있게. */
  public override focus(options?: FocusOptions): void {
    super.focus(options); // 대기 중인 렌더(방금 붙었으면 첫 렌더)를 끝낸다 — 초점 받을 것이 그때 생긴다.
    this.scroller?.focus(options);
  }

  /** 맨 아래로 굴리고, 자라는 답을 다시 따라갑니다. */
  public scrollToLatest(): void {
    this.pinned = true;
    this.follow();
  }

  protected willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    if (!changed.has('turns')) return;
    const before = changed.get('turns') ?? [];
    const last = this.turns.at(-1);
    const was = before.at(-1);
    // 사람이 물었거나 다른 대화를 열었다 — 그 자리를 보인다.
    if (last?.id !== was?.id) this.pinned = true;
    this.announcement = last ? this.newsOf(last, was) : '';
  }

  protected firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    this.observe();
  }

  protected updated(changed: PropertyValues): void {
    super.updated(changed);
    this.drawnAt = performance.now();
    this.follow();
  }

  render() {
    return html`
      <div class="scroller" role="region" tabindex="0" aria-label=${messages.text('conversation')} aria-busy=${this.loading ? 'true' : 'false'}
        @scroll=${this.handleScroll} @wheel=${this.handleHand} @touchmove=${this.handleHand} @keydown=${this.handleHand}
        @focusin=${this.handleHand} @pointerdown=${this.handlePointerDown}>
        <div class="turns">${this.renderContent()}</div>
      </div>
      ${this.away ? html`
        <u-button class="latest" part="latest" appearance="outlined" rounded @click=${this.scrollToLatest}>
          <u-icon slot="prefix" lib="internal" name="chevron-down"></u-icon>${messages.text('toLatest')}
        </u-button>` : nothing}
      <span class="visually-hidden" role="status">${this.announcement}</span>
    `;
  }

  private renderContent() {
    if (this.loading) {
      return html`
        <span class="visually-hidden">${messages.text('openingConversation')}</span>
        <u-skeleton class="bar asked"></u-skeleton>${this.renderWaiting()}`;
    }
    if (this.error !== undefined) {
      return this.renderNotice('bad', messages.text('openFailed'), this.error, messages.text('openAgain'), () => this.fire('reopen'));
    }
    if (this.turns.length === 0) return html`<slot name="empty"></slot>`;
    return repeat(this.turns, (turn) => turn.id, (turn) =>
      guard([turn, this.unfolded.has(turn.id), this.stageLabels, this.renderPart, this.renderAfter, this.renderRunning, this.renderQuestion, this.retryable, this.rateable, this.rateReasons, Locale.revision], () => this.renderTurn(turn)));
  }

  private renderTurn(turn: Turn) {
    const running = turn.state === 'running';
    return html`
      <article class="turn" part="turn" aria-label=${messages.text('questionAndAnswer')} aria-busy=${running ? 'true' : 'false'}>
        <div class="asked">
          ${turn.files?.length ? html`<div class="files">${turn.files.map((f) =>
            html`<u-file-block .name=${f.name} .type=${f.mimeType} .size=${f.size} .url=${f.url}></u-file-block>`)}</div>` : nothing}
          ${this.renderAsked(turn)}
          ${turn.readAs ? html`<div class="read-as"><span>${messages.text('readAs')} <b><bdi>${turn.readAs}</bdi></b></span>
            <u-icon-button lib="internal-chat" name="pencil" @click=${() => this.compose(turn.readAs!)}>${messages.text('editQuestion')}</u-icon-button></div>` : nothing}
        </div>
        <div class="answer" part="answer">
          ${turn.stages.length ? this.renderStages(turn) : nothing}
          ${this.renderParts(turn)}
          ${running ? this.renderPending(turn) : html`${this.renderAfter?.(turn)}${this.renderEnd(turn)}`}
        </div>
      </article>
    `;
  }

  private renderAsked(turn: Turn) {
    const words = this.renderQuestion?.(turn) ?? turn.question;
    return words === '' ? nothing : html`<div class="question" part="question" dir="auto">${words}</div>`;
  }

  private renderParts(turn: Turn) {
    const parts = groupTurnParts(turn.parts);
    const drawn: unknown[] = [];
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (part.type === 'steps') drawn.push(html`<u-tool-group .parts=${part.parts}></u-tool-group>`);
      else if (part.type !== 'text') drawn.push(this.renderPart?.(part, turn) ?? this.renderAnswer(part, '', turn));
      else {
        // 글 바로 뒤의 자료는 그 글의 근거다 — 한 블록으로 그려야 글의 숫자와 번호가 자료를 가리킨다.
        const next = parts[i + 1];
        const together = next?.type === 'data' && this.renderPart?.(next, turn) == null ? this.renderAnswer(next, part.text, turn) : undefined;
        if (together) i++;
        drawn.push(together ?? html`<u-marked-block .value=${part.text}></u-marked-block>`);
      }
    }
    return drawn;
  }

  /** 이 요소가 그릴 줄 아는 구조의 답 — 모르는 것이면 `undefined`. */
  private renderAnswer(part: DataPart | AskPart, text: string, turn: Turn) {
    if (part.type === 'ask') {
      return html`<u-ask-block .ask=${part} @answer=${(e: AnswerEvent) => {
        e.stopPropagation();
        this.fire<AnswerEventDetail>('answer', { detail: { ...e.detail, turnId: turn.id } });
      }}></u-ask-block>`;
    }
    if (typeof part.data !== 'object' || part.data === null) return undefined;
    if (part.kind === 'data-query') {
      return html`<u-data-answer .text=${text} .data=${part.data as DataAnswer} .question=${turn.readAs ?? turn.question}></u-data-answer>`;
    }
    if (part.kind === 'document-query') {
      return html`<u-document-answer .text=${text} .data=${part.data as DocumentAnswer}></u-document-answer>`;
    }
    return undefined;
  }

  private renderStages(turn: Turn) {
    const running = turn.state === 'running';
    if (!running && !this.unfolded.has(turn.id)) {
      return html`<div class="folded">
        ${[messages.text('stepCount', { count: turn.stages.length }), ...turn.stages.map((s) => this.stageWords(s)).map(({ name, detail, own }) => own ? name : detail).filter(Boolean)].join(' · ')}
        <button class="link" type="button" aria-expanded="false" @click=${() => this.unfold(turn.id)}>${messages.text('showSteps')}</button>
      </div>`;
    }
    return html`<div class="stages">
      <ol role="list">${turn.stages.map((stage, i) => {
        const now = running && i === turn.stages.length - 1;
        const { name, detail } = this.stageWords(stage);
        return html`<li class=${now ? 'now' : 'past'}>
          <span class="dot" aria-hidden="true">${now ? nothing : html`<u-icon lib="internal" name="check"></u-icon>`}</span>
          ${name}
          ${detail ? html`<span class="detail">${detail}</span>` : nothing}
        </li>`;
      })}</ol>
      ${running
        ? html`<u-button class="stop" appearance="outlined" @click=${() => this.fire<StopEventDetail>('stop', { detail: {} })}>
            <u-icon slot="prefix" lib="internal-chat" name="player-stop-fill"></u-icon>${messages.text('stopAnswer')}</u-button>`
        : html`<button class="link" type="button" aria-expanded="true" @click=${() => this.unfold(turn.id)}>${messages.text('hideSteps')}</button>`}
    </div>`;
  }

  /** 답이 아직 보이지 않는 동안의 자리. 도구의 줄은 스스로 «하는 중» 을 말한다. */
  private renderPending(turn: Turn) {
    return html`${turn.parts.length === 0 ? this.renderWaiting() : nothing}${this.renderRunning?.(turn)}`;
  }

  private renderWaiting() {
    return html`<div class="waiting" aria-hidden="true">
      <u-skeleton class="bar long"></u-skeleton><u-skeleton class="bar short"></u-skeleton>
    </div>`;
  }

  private renderEnd(turn: Turn) {
    const text = turn.parts.filter((p) => p.type === 'text').map((p) => p.text).join('\n\n');
    const retryable = typeof this.retryable === 'function' ? this.retryable(turn) : this.retryable;
    const again = retryable ? () => this.fire<RetryEventDetail>('retry', { detail: { turnId: turn.id } }) : undefined;
    if (turn.state === 'failed' || turn.state === 'interrupted') {
      return this.renderNotice(turn.state === 'failed' ? 'bad' : 'warn',
        messages.text(turn.state === 'failed' ? 'answerFailed' : 'answerInterrupted'), turn.error?.message, messages.text('askAgain'), again);
    }
    return html`
      ${turn.state === 'stopped' ? html`<div class="folded" part="notice">${messages.text('answerStopped')}</div>` : nothing}
      <div class="actions">
        ${this.renderRating(turn)}
        ${text ? html`<u-copy-button .value=${text}>${messages.text('copyAnswer')}</u-copy-button>` : nothing}
        ${again ? html`<u-icon-button lib="internal-chat" name="refresh" @click=${again}>${messages.text('askAgain')}</u-icon-button>` : nothing}
      </div>`;
  }

  private renderNotice(tone: 'bad' | 'warn', title: string, detail: string | undefined, action: string, act: (() => void) | undefined) {
    return notice(tone, title, detail, act &&
      html`<u-button appearance="outlined" @click=${act}><u-icon slot="prefix" lib="internal-chat" name="refresh"></u-icon>${action}</u-button>`);
  }

  private compose(text: string): void {
    this.fire<ComposeEventDetail>('compose', { detail: { text } });
  }

  /** 볼 수 있는 자료가 없다는 답은 매길 것이 없다. */
  private renderRating(turn: Turn) {
    const refused = turn.parts.some((p) => p.type === 'data' && p.kind === 'data-query' && (p.data as DataAnswer | null)?.outcome === 'no_views');
    if (!this.rateable || refused) return nothing;
    return html`<u-answer-rating .rating=${turn.rating} .reasons=${this.rateReasons} @rate=${(e: RateEvent) => {
      e.stopPropagation();
      this.fire<RateEventDetail>('rate', { detail: { ...e.detail, turnId: turn.id } });
    }}></u-answer-rating>`;
  }

  /** 한 단계의 말. `own` 이면 앱이 `detail` 까지 넣어 지은 말이다. */
  private stageWords({ name, detail }: Turn['stages'][number]): { name: string; detail?: string; own?: boolean } {
    const label = Object.hasOwn(this.stageLabels, name) ? this.stageLabels[name] : name;
    return typeof label === 'function' ? { name: label(detail), own: !!detail } : { name: label, detail };
  }

  private unfold(id: string): void {
    const next = new Set(this.unfolded);
    if (!next.delete(id)) next.add(id);
    this.unfolded = next;
  }

  /** 마지막 턴에서 새로 들을 것 — 단계가 바뀔 때와 답이 끝날 때뿐이다. 자라는 글은 읽지 않는다. */
  private newsOf(turn: Turn, was: Turn | undefined): string {
    if (turn.state === 'running') {
      const stage = turn.stages.at(-1);
      const words = stage && this.stageWords(stage);
      return words ? [words.name, words.detail].filter(Boolean).join(', ') : messages.text('generating');
    }
    // 끝난 채로 열린 대화는 소식이 아니다.
    if (was?.id !== turn.id || was.state !== 'running') return was?.id === turn.id ? this.announcement : '';
    if (turn.state === 'completed') return messages.text('answerReady');
    return messages.text(turn.state === 'stopped' ? 'answerStopped' : turn.state === 'failed' ? 'answerFailed' : 'answerInterrupted');
  }

  private observe(): void {
    if (this.scroller) this.resized.observe(this.scroller);
    if (this.content) this.resized.observe(this.content);
  }

  private follow(): void {
    const box = this.scroller;
    if (!box) return;
    if (this.pinned) {
      box.scrollTop = box.scrollHeight;
      this.lastTop = box.scrollTop;
    }
    this.away = !this.pinned && this.distance(box) > NEAR_END;
  }

  private distance(box: HTMLElement): number {
    return box.scrollHeight - box.clientHeight - box.scrollTop;
  }

  private handleScroll = (): void => {
    const box = this.scroller!;
    // 글이 자라 멀어진 것과 사람이 올린 것을 가른다 — 올린 것만 따라가기를 멈춘다. 다시 그리는 동안 높이가 잠깐 줄면 브라우저가
    // 자리를 위로 옮긴다. 그것은 사람이 올린 것이 아니다.
    const now = performance.now();
    const up = box.scrollTop < this.lastTop - 1;
    if (this.distance(box) <= NEAR_END) {
      // 부드러운 스크롤의 첫 걸음은 아직 끝 가까이다 — 올리는 중이면 도로 붙잡지 않는다. 막 올리려 한 사람에게는 앞서 따라가며
      // 굴린 것의 `scroll` 이 첫 걸음보다 먼저 오기도 한다(Safari) — 움직이지 않은 그것도 붙잡지 않는다.
      if (box.scrollTop > this.lastTop + 1 || now - this.handAt > HAND) this.pinned = true;
    } else if (up) {
      if (!this.pinned || this.held || now - this.handAt < HAND || now - this.drawnAt > REDRAWN) this.pinned = false;
      else return this.follow();
    }
    this.lastTop = box.scrollTop;
    this.away = !this.pinned && this.distance(box) > NEAR_END;
  };

  private handleHand = (e: Event): void => {
    // 아래로 굴린 것은 올린 것이 아니다.
    if (e instanceof WheelEvent && e.deltaY >= 0) return;
    this.handAt = performance.now();
    const box = this.scroller!;
    const key = e instanceof KeyboardEvent && e.composedPath()[0] === box && (UP_KEYS.has(e.key) || (e.key === ' ' && e.shiftKey));
    // 올리려는 것이 분명하면 곧바로 놓아 준다 — 답이 빨리 자라면 첫 걸음마다 끝으로 되돌아가 올라갈 수 없다.
    if ((key || e instanceof WheelEvent) && box.scrollTop > 0) this.pinned = false;
  };

  /** 누르고 있는 동안은 사람의 스크롤이다 — 막대를 끌거나 글을 끌어 고른다. 상자 밖에서 놓아도 끝난다. */
  private handlePointerDown = (): void => {
    this.held = true;
    window.addEventListener('pointerup', this.release);
    window.addEventListener('pointercancel', this.release);
  };

  private release = (): void => {
    if (this.held) this.handAt = performance.now();
    this.held = false;
    window.removeEventListener('pointerup', this.release);
    window.removeEventListener('pointercancel', this.release);
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'u-thread': UThread;
  }
}
