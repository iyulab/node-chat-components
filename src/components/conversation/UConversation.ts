import { html, nothing, type PropertyValues } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';

import '@iyulab/components/icon-button';
import '@iyulab/components/skeleton';
import { UElement } from '@iyulab/components/base';
import '../../utilities/icons.js';
import '../prompt/UPrompt.js';
import '../thread/UThread.js';
import './UConversationList.js';
import type { ComposeEvent, RateEvent } from '../../events/AnswerEvents.js';
import type { AnswerEvent } from '../../events/AskEvents.js';
import type {
  ConversationChangeEventDetail, ConversationEventDetail, ConversationRenameEventDetail, ConversationSearchEventDetail,
} from '../../events/ConversationEvents.js';
import type { SendEventDetail } from '../../events/SendEvent.js';
import type { RetryEvent } from '../../events/ThreadEvents.js';
import type { ConversationListState, ConversationSource, ConversationState } from '../../types/Conversation.js';
import type { PromptPicker } from '../../types/PromptPicker.js';
import { ConversationController } from '../../utilities/ConversationController.js';
import { ConversationListController } from '../../utilities/ConversationListController.js';
import { messages } from '../../utilities/messages.js';
import type { UPrompt } from '../prompt/UPrompt.js';
import type { UThread } from '../thread/UThread.js';
import { styles } from './UConversation.styles.js';

/** 이보다 좁으면 목록이 스레드를 덮는다(px). */
const NARROW = 760;

/** 빈 대화에 보일 예시 질문. */
export interface ConversationExample {
  question: string;
  /** 질문 아래의 작은 글(«매출») */
  note?: string;
}

/**
 * 대화 화면 하나 — 목록 · 스레드 · 입력을 잇습니다. `source` 하나만 주면 되고, 원천에 없는 기능은 화면에 없습니다(`list` 가 없으면
 * 목록이, `rate` 가 없으면 평가가).
 *
 * 놓인 자리를 채우므로 높이를 줘야 합니다. 폭이 760px 보다 좁으면 목록은 머리의 단추로 여는 덮개가 됩니다. 주소를 맞추려면
 * `conversation-change` 를 듣고 `conversationId` 를 줍니다.
 *
 * 부품만 쓰려면 `u-thread` · `u-conversation-list` · `u-prompt` 와 두 컨트롤러를 직접 잇습니다.
 *
 * @slot empty - 빈 대화에 보일 것. 없으면 인사(`greeting`)와 예시 질문(`examples`)
 * @slot actions - 머리의 끝
 * @slot list-top - 목록의 머리 아래
 * @slot prompt-actions - 입력창 아랫줄의 왼쪽
 * @slot footnote - 입력창 아래의 한 줄
 *
 * @csspart header - 대화의 제목 줄
 * @csspart list - 목록(`u-conversation-list`)
 * @csspart thread - 스레드(`u-thread`)
 * @csspart prompt - 입력창(`u-prompt`)
 *
 * @cssproperty [--conversation-list-width=300px] - 목록의 폭
 *
 * @event {CustomEvent<ConversationChangeEventDetail>} conversation-change - 열린 대화가 바뀌었을 때(새 대화는 첫 질문에서 `id` 가 생긴다)
 */
@customElement('u-conversation')
export class UConversation extends UElement {
  static styles = [super.styles, styles];

  /** 대화의 원천 */
  @property({ attribute: false }) source?: ConversationSource;
  /** 열린 대화. 없으면 새 대화 */
  @property({ type: String, attribute: 'conversation-id' }) conversationId?: string;
  /** 입력창의 안내 글 */
  @property({ type: String }) placeholder?: string;
  /** 빈 대화의 인사 */
  @property({ type: String }) greeting?: string;
  /** 인사 아래의 글 */
  @property({ type: String, attribute: 'greeting-note' }) greetingNote?: string;
  /** 빈 대화의 예시 질문 — 누르면 입력창에 넣는다 */
  @property({ type: Array }) examples: readonly ConversationExample[] = [];
  /** 단계 이름 → 보일 낱말(`u-thread`) */
  @property({ attribute: false }) stageLabels: UThread['stageLabels'] = {};
  /** 별로일 때 고를 까닭들(`u-thread`) */
  @property({ attribute: false }) rateReasons: readonly string[] = [];
  /** 구조가 있는 답과 물음을 앱이 그린다(`u-thread`) */
  @property({ attribute: false }) renderPart?: UThread['renderPart'];
  /** 끝난 답 아래에 더 그린다(`u-thread`) */
  @property({ attribute: false }) renderAfter?: UThread['renderAfter'];
  /** 답하는 중인 턴의 맨 아래에 그린다(`u-thread`) */
  @property({ attribute: false }) renderRunning?: UThread['renderRunning'];
  /** 질문 말풍선의 안을 그린다(`u-thread`) */
  @property({ attribute: false }) renderQuestion?: UThread['renderQuestion'];
  /** «다시 묻기» 를 보일 턴(`u-thread`) */
  @property({ attribute: false }) retryable: UThread['retryable'] = true;
  /** 글을 쓰다가 여는 목록들(`u-prompt`) */
  @property({ attribute: false }) pickers?: PromptPicker[];

  @state() private chat?: ConversationState;
  @state() private list?: ConversationListState;
  @state() private narrow = false;
  @state() private listOpen = false;

  @query('u-prompt') private prompt?: UPrompt;
  @query('u-thread') private thread?: UThread;
  @query('u-conversation-list') private listEl?: HTMLElement;
  @query('.to-list') private toList?: HTMLElement;

  private chatControl?: ConversationController;
  private listControl?: ConversationListController;
  /** 보내지 않은 글 — 대화마다. 다른 대화를 열었다 돌아와도 남는다. */
  private readonly drafts = new Map<string, string>();
  /** 마지막으로 넣어 준 뒤의 입력창과, 그 앞에 사람이 쓴 글. */
  private composed?: { after: string; value: string };
  private readonly resized = new ResizeObserver(([entry]) => {
    this.narrow = entry.contentRect.width < NARROW;
    if (!this.narrow) this.listOpen = false;
  });

  connectedCallback(): void {
    super.connectedCallback();
    this.resized.observe(this);
    // 떼었다 다시 붙인 것 — 놓은 흐름을 다시 잇는다.
    if (this.hasUpdated && this.source && !this.chatControl) this.start(this.source);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.resized.disconnect();
    this.release();
  }

  /** 새 대화를 시작합니다. */
  public create(): void {
    this.go(undefined);
  }

  /** 입력창에 글을 넣고 초점을 둡니다. 보내지는 않습니다. 쓰던 글이 있으면 그 뒤에 잇습니다. */
  public compose(text: string): void {
    if (!this.prompt) return;
    const now = this.prompt.value ?? '';
    // 앞서 넣은 것을 고치지 않았으면 그 자리에 바꿔 넣는다 — 다른 것을 다시 고른 것이다.
    const written = now && now === this.composed?.value ? this.composed.after : now;
    const value = written.trim() ? `${written}\n${text}` : text;
    this.prompt.value = value;
    this.composed = { after: written, value };
    this.prompt.focus();
  }

  protected willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    if (changed.has('source')) {
      this.release();
      this.drafts.clear();
      if (this.source) this.start(this.source);
    } else if (changed.has('conversationId') && this.chatControl) {
      this.show(changed.get('conversationId'));
    }
  }

  protected updated(changed: PropertyValues): void {
    super.updated(changed);
    if (!changed.has('listOpen') || !this.narrow) return;
    if (this.listOpen) this.listEl?.focus();
    else if (changed.get('listOpen')) this.toList?.focus();
  }

  render() {
    const { chat, list, narrow, listOpen } = this;
    if (!chat) return nothing;
    const covered = !!list && narrow && listOpen;
    return html`<div class="base ${list ? 'with-list' : ''} ${narrow ? 'narrow' : ''}">
      ${list ? html`
        <div class="side" ?hidden=${narrow && !listOpen} @keydown=${this.handleSideKeydown}>
          ${narrow ? html`<u-icon-button class="close" lib="internal" name="x" @click=${() => { this.listOpen = false; }}>${messages.text('closeList')}</u-icon-button>` : nothing}
          <u-conversation-list part="list" searchable
            .items=${this.items} .current=${this.conversationId} ?loading=${list.status === 'loading'} ?failed=${list.status === 'failed'}
            ?more=${list.more} ?loading-more=${list.loadingMore} .refused=${list.refused}
            ?renamable=${this.listControl!.canRename} ?removable=${this.listControl!.canRemove}
            @conversation-select=${this.handleSelect} @conversation-create=${this.handleCreate} @conversation-search=${this.handleSearch}
            @conversation-rename=${this.handleRename} @conversation-remove=${this.handleRemove}
            @conversation-more=${this.handleMore} @conversation-reload=${this.handleReload}>
            <slot name="list-top" slot="top"></slot>
          </u-conversation-list>
        </div>` : nothing}
      <div class="main" ?inert=${covered}>
        <header part="header">
          ${list && narrow ? html`<u-icon-button class="to-list" lib="internal" name="menu-2" tooltip-placement="bottom"
            @click=${() => { this.listOpen = true; }}>${messages.text('conversations')}</u-icon-button>` : nothing}
          <h1 dir="auto">${chat.status === 'opening' && !this.heading ? html`<u-skeleton class="title-bar"></u-skeleton>` : this.heading || messages.text(this.conversationId ? 'conversation' : 'newConversation')}</h1>
          <slot name="actions"></slot>
          ${!list || narrow ? html`<u-icon-button lib="internal" name="plus" tooltip-placement="bottom"
            @click=${this.handleCreate}>${messages.text('newConversation')}</u-icon-button>` : nothing}
        </header>
        <u-thread part="thread" .turns=${chat.turns} ?loading=${chat.status === 'opening'}
          .error=${chat.status === 'failed' ? (chat.error instanceof Error ? chat.error.message : '') : undefined}
          .stageLabels=${this.stageLabels} .renderPart=${this.renderPart} .renderAfter=${this.renderAfter}
          .renderRunning=${this.renderRunning} .renderQuestion=${this.renderQuestion} .retryable=${this.retryable}
          ?rateable=${this.chatControl!.canRate} .rateReasons=${this.rateReasons}
          @retry=${this.handleRetry} @stop=${this.handleStop} @reopen=${this.handleReopen}
          @compose=${this.handleCompose} @rate=${this.handleRate} @answer=${this.handleAnswer}>
          <div slot="empty"><slot name="empty">${this.renderGreeting()}</slot></div>
        </u-thread>
        <div class="composer">
          <u-prompt part="prompt" .loading=${chat.answering} .placeholder=${this.placeholder} .pickers=${this.pickers}
            @send=${this.handleSend} @stop=${this.handleStop}>
            <slot name="prompt-actions" slot="left-actions"></slot>
          </u-prompt>
          <div class="footnote"><slot name="footnote"></slot></div>
        </div>
      </div>
    </div>`;
  }

  private renderGreeting() {
    return html`<div class="hello">
      <h2>${this.greeting ?? messages.text('greeting')}</h2>
      ${this.greetingNote ? html`<p>${this.greetingNote}</p>` : nothing}
      ${this.examples.length ? html`<ul role="list">${this.examples.map(({ question, note }) => html`
        <li><button type="button" @click=${() => this.compose(question)}><b>${question}</b>${note ? html`<span>${note}</span>` : nothing}</button></li>`)}</ul>` : nothing}
    </div>`;
  }

  /** 목록의 이름이 먼저다 — 방금 바꾼 이름이 머리에도 보인다. */
  private get heading(): string {
    const known = this.list?.items.find((i) => i.id === this.conversationId);
    return known?.title || this.chat?.title || this.chat?.turns[0]?.question || '';
  }

  private get items() {
    const { list, chat } = this;
    if (!chat?.answering) return list!.items;
    return list!.items.map((i) => (i.id === chat.id && !i.running ? { ...i, running: true } : i));
  }

  private start(source: ConversationSource): void {
    this.chatControl = new ConversationController(source, this.handleChat);
    this.chat = this.chatControl.state;
    if (source.list) {
      this.listControl = new ConversationListController(source, (state) => { this.list = state; });
      this.list = this.listControl.state;
      void this.listControl.load();
    }
    if (this.conversationId) void this.chatControl.open(this.conversationId);
  }

  private release(): void {
    this.chatControl?.dispose();
    this.listControl?.dispose();
    this.chatControl = this.listControl = this.chat = this.list = undefined;
  }

  private handleChat = (next: ConversationState): void => {
    const ended = this.chat?.answering && !next.answering && this.chat.id === next.id;
    this.chat = next;
    // 새 대화의 제목은 서버가 정한다 — 첫 답이 끝나면 받아 온다.
    if (ended && next.turns.length === 1) void this.listControl?.refresh();
  };

  /** 밖에서 준 `conversationId` 의 대화를 연다. */
  private show(before: string | undefined): void {
    const id = this.conversationId || undefined;
    // 첫 질문에서 스스로 붙인 id 다.
    if (id && id === this.chatControl!.state.id) return;
    if (this.prompt) {
      const draft = this.prompt.value ?? '';
      if (draft.trim()) this.drafts.set(before ?? '', draft);
      else this.drafts.delete(before ?? '');
      this.prompt.value = this.drafts.get(id ?? '') ?? '';
    }
    if (id) void this.chatControl!.open(id);
    else this.chatControl!.create();
  }

  /** 사람이 다른 대화로 갔다. */
  private go(id: string | undefined): void {
    this.listOpen = false;
    if ((id || undefined) === (this.conversationId || undefined)) return;
    this.conversationId = id;
    this.fire<ConversationChangeEventDetail>('conversation-change', { detail: { id } });
  }

  private asked(): void {
    const { id, turns } = this.chatControl!.state;
    const question = turns.at(-1)!.question;
    this.listControl?.touch({ id, title: this.heading || question, updatedAt: new Date().toISOString() });
    if (this.conversationId === id) return;
    this.conversationId = id;
    this.fire<ConversationChangeEventDetail>('conversation-change', { detail: { id } });
  }

  private handleSend = (e: CustomEvent<SendEventDetail>): void => {
    const { value, files, picks } = e.detail;
    // 열지 못했거나 답하는 중이면 묻지 않는다 — 글은 입력창에 남는다.
    if (!this.chatControl!.ask(value, { files, picks })) return;
    this.prompt!.value = '';
    this.prompt!.files = undefined;
    this.asked();
  };

  private handleStop = (): void => void this.chatControl!.stop();
  private handleRetry = (e: RetryEvent): void => {
    if (this.chatControl!.retry(e.detail.turnId)) this.asked();
  };
  private handleReopen = (): void => void this.chatControl!.open(this.conversationId!);
  private handleCompose = (e: ComposeEvent): void => this.compose(e.detail.text);
  private handleRate = (e: RateEvent): void => void this.chatControl!.rate(e.detail.turnId!, e.detail.rating);
  private handleAnswer = ({ detail: { turnId, askId, keys, text } }: AnswerEvent): void =>
    void this.chatControl!.answer(turnId!, askId, { keys, ...(text !== undefined && { text }) });

  private handleSelect = (e: CustomEvent<ConversationEventDetail>): void => {
    this.go(e.detail.id);
    // 좁은 자리에서는 목록이 닫히며 고른 줄이 사라진다 — 연 대화로 간다.
    if (this.narrow) void this.updateComplete.then(() => this.thread?.focus());
  };
  private handleCreate = (): void => {
    this.create();
    void this.updateComplete.then(() => this.prompt?.focus());
  };
  private handleSearch = (e: CustomEvent<ConversationSearchEventDetail>): void => void this.listControl!.load(e.detail.search);
  private handleRename = (e: CustomEvent<ConversationRenameEventDetail>): void => void this.listControl!.rename(e.detail.id, e.detail.title);
  private handleRemove = async (e: CustomEvent<ConversationEventDetail>): Promise<void> => {
    const { id } = e.detail;
    const removed = await this.listControl!.remove(id);
    if (!removed) return;
    this.drafts.delete(id);
    if (this.conversationId === id) this.go(undefined);
  };
  private handleMore = (): void => void this.listControl!.more();
  private handleReload = (): void => void this.listControl!.load();

  private handleSideKeydown = (e: KeyboardEvent): void => {
    if (!this.narrow || e.key !== 'Escape' || e.defaultPrevented || e.isComposing) return;
    this.listOpen = false;
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'u-conversation': UConversation;
  }
}
