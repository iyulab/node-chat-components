import { html, nothing, type PropertyValues } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';

import '@iyulab/components/button';
import '@iyulab/components/icon';
import '@iyulab/components/icon-button';
import '@iyulab/components/input';
import '@iyulab/components/menu-button';
import '@iyulab/components/menu-item';
import '@iyulab/components/skeleton';
import type { UInput } from '@iyulab/components/input';
import { UElement } from '@iyulab/components/base';
import { enumeratedValues } from '@iyulab/components/utilities/enumerated';
import { formatDate } from '@iyulab/components/utilities/format';
import { isImeComposing } from '@iyulab/components/utilities/keyboard';
import '../../utilities/icons.js';
import type {
  ConversationEventDetail, ConversationRenameEventDetail, ConversationSearchEventDetail,
} from '../../events/ConversationEvents.js';
import type { ConversationSummary } from '../../types/Conversation.js';
import { messages, type ChatMessageKey } from '../../utilities/messages.js';
import { notice, noticeStyles } from '../notice.js';
import { styles } from './UConversationList.styles.js';

/** 글을 멈춘 뒤 찾기까지(ms). */
const SEARCH_AFTER = 250;
/** 끝에서 이만큼 남으면 다음 쪽을 청한다(px). */
const NEAR_END = 400;

/**
 * 지난 대화의 목록입니다. 서버를 부르지 않습니다 — `items` 를 받고, 누른 것을 이벤트로 냅니다. 날짜로 묶어 보이므로 마지막으로
 * 물은 것부터 차례로 줍니다.
 *
 * 스스로 구르는 상자라 높이를 줘야 합니다. 끝에 가까워지면 `conversation-more` 를 냅니다.
 *
 * @slot top - 머리와 찾는 칸 사이에 둘 것
 *
 * @csspart header - 이름과 «새 대화» 단추
 * @csspart item - 대화 하나의 줄
 * @csspart day - 날짜 묶음의 이름
 * @csspart notice - 받아들여지지 않은 일을 알리는 줄
 *
 * @event {CustomEvent<ConversationEventDetail>} conversation-select - 대화를 골랐을 때
 * @event {CustomEvent<void>} conversation-create - 새 대화를 눌렀을 때
 * @event {CustomEvent<ConversationSearchEventDetail>} conversation-search - 찾는 글이 바뀌고 잠시 멈췄을 때
 * @event {CustomEvent<ConversationRenameEventDetail>} conversation-rename - 이름을 바꿨을 때
 * @event {CustomEvent<ConversationEventDetail>} conversation-remove - 지우겠다고 확인했을 때
 * @event {CustomEvent<void>} conversation-more - 끝에 가까워졌을 때(`more` 가 참일 때만)
 * @event {CustomEvent<void>} conversation-reload - 읽지 못한 목록에서 다시 읽기를 눌렀을 때
 */
@customElement('u-conversation-list')
export class UConversationList extends UElement {
  static styles = [super.styles, noticeStyles, styles];
  static override enumerated = {
    ...super.enumerated,
    refused: enumeratedValues<'more' | 'rename' | 'remove'>()(['more', 'rename', 'remove']),
  };

  /** 대화들 — 마지막으로 물은 것부터 */
  @property({ attribute: false }) items: readonly ConversationSummary[] = [];
  /** 지금 연 대화의 `id` */
  @property({ type: String }) current?: string;
  /** 첫 쪽을 읽는 중 — 뼈대를 보인다 */
  @property({ type: Boolean, reflect: true }) loading = false;
  /** 목록을 읽지 못했다 */
  @property({ type: Boolean, reflect: true }) failed = false;
  /** 더 있는가 */
  @property({ type: Boolean }) more = false;
  /** 다음 쪽을 읽는 중 */
  @property({ type: Boolean, attribute: 'loading-more' }) loadingMore = false;
  /** 제목으로 찾는 칸을 보인다 */
  @property({ type: Boolean }) searchable = false;
  /** 이름을 바꿀 수 있는가 — `conversation-rename` 을 받아 저장할 때 켠다 */
  @property({ type: Boolean }) renamable = false;
  /** 지울 수 있는가 — `conversation-remove` 를 받아 지울 때 켠다 */
  @property({ type: Boolean }) removable = false;
  /** 받아들여지지 않은 일 — 위에 한 줄로 알린다 */
  @property({ type: String }) refused?: 'more' | 'rename' | 'remove';

  @state() private search = '';
  /** 이름을 바꾸거나 지우기를 묻는 줄 */
  @state() private editing?: { id: string; what: 'rename' | 'remove' };

  @query('.list') private list?: HTMLElement;
  @query('.edit u-input, .edit .cancel') private field?: HTMLElement;

  private timer?: ReturnType<typeof setTimeout>;
  /** 이 수에서 이미 청했다 — 답이 오기 전에 되풀이하지 않는다. */
  private asked = -1;

  disconnectedCallback(): void {
    super.disconnectedCallback();
    clearTimeout(this.timer);
  }

  /** 지금 연 대화의 줄에, 없으면 목록에 초점을 둡니다. */
  public override focus(options?: FocusOptions): void {
    super.focus(options); // 대기 중인 렌더(방금 붙었으면 첫 렌더)를 끝낸다 — 초점 받을 것이 그때 생긴다.
    (this.renderRoot.querySelector<HTMLElement>('.item[aria-current]') ?? this.list)?.focus(options);
  }

  protected updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('editing')) {
      if (this.editing) void this.focusField();
    }
    if (changed.has('items') || changed.has('more')) {
      if (changed.has('items')) this.asked = -1;
      this.reach();
    }
  }

  render() {
    return html`
      <div class="top">
        <div class="header" part="header">
          <h2>${messages.text('conversations')}</h2>
          <u-button size="sm" @click=${() => this.fire('conversation-create')}>
            <u-icon slot="prefix" lib="internal" name="plus"></u-icon>${messages.text('newConversation')}</u-button>
        </div>
        <slot name="top"></slot>
        ${this.searchable ? html`
          <u-input class="search" type="search" clearable aria-label=${messages.text('findConversation')} placeholder=${messages.text('findConversation')}
            .value=${this.search} @input=${this.handleSearch} @change=${this.handleSearch}>
            <u-icon slot="prefix" lib="internal" name="search"></u-icon></u-input>` : nothing}
        ${this.refused ? html`<div role="alert">${notice('bad', undefined, messages.text(REFUSED[this.refused]),
          this.refused === 'more' ? this.renderReload(() => this.fire('conversation-more')) : undefined)}</div>` : nothing}
      </div>
      <div class="list" tabindex="-1" aria-busy=${this.loading || this.loadingMore ? 'true' : 'false'} @scroll=${this.reach}>${this.renderList()}</div>
    `;
  }

  private renderList() {
    if (this.loading) {
      return html`<span class="visually-hidden" role="status">${messages.text('loadingConversations')}</span>
        ${Array.from({ length: 7 }, () => html`<div class="waiting" aria-hidden="true">
          <u-skeleton class="bar"></u-skeleton><u-skeleton class="bar short"></u-skeleton></div>`)}`;
    }
    if (this.failed) {
      return html`<div class="note" role="alert"><p>${messages.text('listFailed')}</p>${this.renderReload(() => this.fire('conversation-reload'))}</div>`;
    }
    if (!this.items.length) {
      return html`<div class="note" role="status">${this.search.trim()
        ? messages.text('noConversationMatches', { search: this.search.trim() }) : messages.text('noConversations')}</div>`;
    }
    const now = new Date();
    return html`${repeat(groupByDay(this.items, now), (g) => g.day ?? '', ({ day, items }) => html`
      <section aria-label=${day ? messages.text(day) : messages.text('conversations')}>
        ${day ? html`<div class="day" part="day" aria-hidden="true">${messages.text(day)}</div>` : nothing}
        <ul role="list">${repeat(items, (i) => i.id, (item) => this.renderItem(item, now))}</ul>
      </section>`)}
      ${this.loadingMore ? html`<div class="waiting" aria-hidden="true"><u-skeleton class="bar"></u-skeleton></div>` : nothing}`;
  }

  private renderItem(item: ConversationSummary, now: Date) {
    const editing = this.editing?.id === item.id ? this.editing.what : undefined;
    if (editing) return html`<li class="edit">${editing === 'rename' ? this.renderRename(item) : this.renderRemove(item)}</li>`;
    const current = item.id === this.current;
    return html`<li class="row ${current ? 'current' : ''} ${this.renamable || this.removable ? 'has-menu' : ''}">
      <button class="item" part="item" type="button" data-id=${item.id} aria-current=${current ? 'true' : nothing}
        @click=${() => this.fire<ConversationEventDetail>('conversation-select', { detail: { id: item.id } })}>
        <span class="title" dir="auto">${item.title}</span>
        ${item.updatedAt ? html`<time class="when" datetime=${item.updatedAt}>${whenOf(item.updatedAt, now)}</time>` : nothing}
        ${item.running ? html`<span class="note-line running">${messages.text('answeringNow')}</span>`
          : item.note ? html`<span class="note-line" dir="auto">${item.note}</span>` : nothing}
      </button>
      ${this.renamable || this.removable ? html`
        <u-menu-button placement="bottom-end">
          <u-icon-button slot="trigger" lib="internal-chat" name="dots" data-id=${item.id}
            aria-label=${messages.text('conversationMenu', { title: item.title })}></u-icon-button>
          ${this.renamable ? html`<u-menu-item @pick=${() => { this.editing = { id: item.id, what: 'rename' }; }}>
            <u-icon slot="prefix" lib="internal-chat" name="pencil"></u-icon>${messages.text('rename')}</u-menu-item>` : nothing}
          ${this.removable ? html`<u-menu-item @pick=${() => { this.editing = { id: item.id, what: 'remove' }; }}>
            <u-icon slot="prefix" lib="internal-chat" name="trash"></u-icon>${messages.text('delete')}</u-menu-item>` : nothing}
        </u-menu-button>` : nothing}
    </li>`;
  }

  private renderRename(item: ConversationSummary) {
    const save = () => {
      const title = (this.field as UInput | null)?.value?.trim() ?? '';
      this.endEditing(item.id);
      if (title && title !== item.title) this.fire<ConversationRenameEventDetail>('conversation-rename', { detail: { id: item.id, title } });
    };
    return html`
      <u-input aria-label=${messages.text('conversationTitle')} .value=${item.title} @keydown=${(e: KeyboardEvent) => {
        if (isImeComposing(e)) return;
        if (e.key === 'Enter') { e.preventDefault(); save(); }
        else this.leaveOnEscape(e, item.id);
      }}></u-input>
      <div class="acts">
        <u-button size="sm" appearance="plain" color="neutral" @click=${() => this.endEditing(item.id)}>${messages.text('cancel')}</u-button>
        <u-button size="sm" @click=${save}>${messages.text('save')}</u-button>
      </div>`;
  }

  private renderRemove(item: ConversationSummary) {
    return html`<div role="group" aria-labelledby="remove-title remove-question" @keydown=${(e: KeyboardEvent) => this.leaveOnEscape(e, item.id)}>
      <b id="remove-title" dir="auto">${item.title}</b>
      <p id="remove-question">${messages.text('removeQuestion')}</p>
      <div class="acts">
        <u-button size="sm" class="cancel" appearance="plain" color="neutral" @click=${() => this.endEditing(item.id)}>${messages.text('cancel')}</u-button>
        <u-button size="sm" color="danger" @click=${() => {
          const at = this.items.indexOf(item);
          this.endEditing((this.items[at + 1] ?? this.items[at - 1])?.id);
          this.fire<ConversationEventDetail>('conversation-remove', { detail: { id: item.id } });
        }}>${messages.text('delete')}</u-button>
      </div></div>`;
  }

  private renderReload(ask: () => void) {
    return html`<u-button size="sm" appearance="outlined" @click=${ask}>
      <u-icon slot="prefix" lib="internal-chat" name="refresh"></u-icon>${messages.text('readAgain')}</u-button>`;
  }

  private leaveOnEscape(e: KeyboardEvent, id: string): void {
    if (e.key !== 'Escape' || isImeComposing(e)) return;
    // 이 Escape 는 여기서 끝난다 — 목록을 덮개로 띄운 셸까지 닫지 않는다.
    e.preventDefault();
    e.stopPropagation();
    this.endEditing(id);
  }

  /** 묻던 줄을 닫고 `id` 의 줄에 초점을 둔다. */
  private endEditing(id: string | undefined): void {
    this.editing = undefined;
    void this.updateComplete.then(() => {
      const row = id && [...this.renderRoot.querySelectorAll<HTMLElement>('button.item')].find((b) => b.dataset.id === id);
      (row || this.list)?.focus();
    });
  }

  private async focusField(): Promise<void> {
    const field = this.field as (HTMLElement & { updateComplete?: Promise<unknown> }) | null | undefined;
    await field?.updateComplete;
    // 메뉴가 닫히며 초점을 자기 단추로 돌려준 뒤에.
    await new Promise((r) => requestAnimationFrame(r));
    field?.focus();
  }

  private handleSearch = (e: Event): void => {
    const next = (e.target as UInput).value ?? '';
    if (next === this.search) return;
    this.search = next;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.fire<ConversationSearchEventDetail>('conversation-search', { detail: { search: this.search.trim() } });
    }, SEARCH_AFTER);
  };

  private reach = (): void => {
    const box = this.list;
    if (!box || !this.more || this.loadingMore || this.refused === 'more' || this.asked === this.items.length) return;
    // 가려져 있으면(높이 0) 끝이 아니다.
    if (!box.clientHeight || box.scrollHeight - box.clientHeight - box.scrollTop > NEAR_END) return;
    this.asked = this.items.length;
    this.fire('conversation-more');
  };
}

const REFUSED = { more: 'listMoreFailed', rename: 'renameFailed', remove: 'removeFailed' } as const satisfies Record<string, ChatMessageKey>;

type Day = 'dayToday' | 'dayYesterday' | 'dayWeek' | 'dayMonth' | 'dayOlder';

/** 오늘에서 며칠 앞인가 — 시각이 아니라 달력의 날로. */
function daysAgo(when: Date, now: Date): number {
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((day(now) - day(when)) / 86_400_000);
}

function dayOf(updatedAt: string | undefined, now: Date): Day | undefined {
  const when = new Date(updatedAt ?? NaN);
  if (Number.isNaN(when.getTime())) return undefined;
  const ago = daysAgo(when, now);
  return ago <= 0 ? 'dayToday' : ago === 1 ? 'dayYesterday' : ago <= 7 ? 'dayWeek' : ago <= 30 ? 'dayMonth' : 'dayOlder';
}

/** 받은 차례를 지키며 이어진 같은 날을 묶는다. 차례가 어긋난 것은 이미 있는 묶음으로 간다. */
function groupByDay(items: readonly ConversationSummary[], now: Date): { day?: Day; items: ConversationSummary[] }[] {
  const groups = new Map<Day | undefined, ConversationSummary[]>();
  for (const item of items) {
    const day = dayOf(item.updatedAt, now);
    const group = groups.get(day);
    if (group) group.push(item);
    else groups.set(day, [item]);
  }
  return [...groups].map(([day, grouped]) => ({ day, items: grouped }));
}

/** 오늘은 시각, 그 앞은 날짜, 해가 다르면 해까지. */
function whenOf(updatedAt: string, now: Date): string {
  const when = new Date(updatedAt);
  if (Number.isNaN(when.getTime())) return '';
  if (daysAgo(when, now) <= 0) return formatDate(when, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  return formatDate(when, { month: 'numeric', day: 'numeric', ...(when.getFullYear() !== now.getFullYear() && { year: 'numeric' }) });
}

declare global {
  interface HTMLElementTagNameMap {
    'u-conversation-list': UConversationList;
  }
}
