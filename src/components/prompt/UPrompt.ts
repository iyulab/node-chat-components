import { html, nothing } from "lit";
import type { PropertyValues } from "lit";
import { customElement, property, query } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";

import "@iyulab/components/icon";
import "@iyulab/components/button";
import "@iyulab/components/popover";
import { Locale } from "@iyulab/components/utilities/locale";
import { RemoveEvent } from "@iyulab/components/events";
import { UElement } from "@iyulab/components/base";
import "../blocks/UFileBlock.js";
// 부수효과 import — 이 모듈이 그리는 `<u-text-block>` 을 등록한다(타입만 가져오면 빌드가 import 를 지워 등록되지 않는다).
import "../blocks/UTextBlock.js";
import type { UTextBlock } from "../blocks/UTextBlock.js";
import type { FileBlockItem } from "../../types/BlockItem.js";
import type { PromptPick, PromptPicker, PromptPickItem } from "../../types/PromptPicker.js";
import { StopEventDetail } from "../../events/StopEvent.js";
import { SendEventDetail } from "../../events/SendEvent.js";
import "../../utilities/icons.js";
import { messages } from "../../utilities/messages.js";
import { moveWithEdit, opensWord, readPicks, readQuery } from "../../utilities/promptPicks.js";
import type { PromptQuery } from "../../utilities/promptPicks.js";
import { styles } from "./UPrompt.styles.js";
import { isImeComposing } from '@iyulab/components/utilities/keyboard';
import { delegate } from '@iyulab/components/utilities/listen-in-shadow';

/**
 * 채팅 입력 컴포넌트입니다.
 * 텍스트 입력 영역과 우측에 액션 버튼을 배치할 수 있는 슬롯을 제공합니다.
 *
 * `pickers` 를 주면 글을 쓰다가 `@` · `/` 같은 글자로 목록을 열어 고를 수 있고, 고른 것이 `send` 에 함께 실립니다.
 *
 * @csspart base - 입력 상자(테두리 · 여백 · 면)
 * @csspart files - 첨부 파일 미리보기 자리
 * @csspart input - 글을 쓰는 칸(`u-text-block`)
 * @csspart control - 아래쪽 동작 줄
 * @csspart send-btn - 보내기 · 멈추기 단추
 * @csspart picker - 고르는 목록이 뜨는 상자
 * @csspart picker-option - 목록의 한 줄
 * @cssprop --prompt-picker-max-height - 목록의 최대 높이 (기본값: `min(296px, 46vh)`)
 */
@customElement("u-prompt")
export class UPrompt extends UElement {
  static styles = [ super.styles, styles ];

  /** 로딩 상태 여부 */
  @property({ type: Boolean, reflect: true }) loading: boolean = false;
  /** 보내기를 막는다 — 올리는 중인 파일이 있을 때처럼. 글은 그대로 쓸 수 있고, `loading` 중의 멈추기는 막지 않는다. */
  @property({ type: Boolean, attribute: 'send-disabled' }) sendDisabled: boolean = false;
  /** 최소 행 수 */
  @property({ type: Number }) minRows: number = 1;
  /** 최대 행 수 */
  @property({ type: Number }) maxRows: number = 10;
  /** 입력 필드의 플레이스홀더 텍스트 */
  @property({ type: String }) placeholder?: string;
  /** 입력 필드의 값 */
  @property({ type: String }) value?: string;
  /** 입력 첨부 파일 목록 */
  @property({ type: Array }) files?: FileBlockItem[];
  /**
   * 입력창의 접근성 이름 — 호스트의 `aria-label` 이 안쪽 입력으로 간다(입력은 두 겹 섀도 안이라
   * 바깥의 이름이 닿지 않는다). 없으면 로케일의 «메시지 입력»(`promptInput`).
   */
  @property({ attribute: 'aria-label' }) private inputLabel?: string;

  /** 글을 쓰다가 여는 목록들 — 여는 글자마다 하나. */
  @property({ attribute: false }) pickers?: PromptPicker[];

  @query('u-text-block') private blockEl?: UTextBlock;
  @query('.options') private optionsEl?: HTMLElement;

  /** 목록에서 고른 것 — 손으로 친 이름은 여기 두지 않고 글에서 그때그때 읽는다. */
  private chosen: PromptPick[] = [];
  /** `chosen` 의 자리가 맞는 글. `value` 가 이것과 다르면 밖에서 바꾼 것이다. */
  private readText = '';
  /** 커서 자리 — 초점이 없거나 구간을 골라 둔 동안은 없다. */
  private caret?: number;
  private composing = false;
  /** Escape 로 닫은 자리 — 그 여는 글자가 있는 동안 다시 열지 않는다. */
  private closedAt: { start: number; end: number }[] = [];
  private openQuery?: PromptQuery;
  /** 마지막으로 연 목록 — 닫히며 흐려지는 동안에도 그 내용이 보인다. */
  private shownQuery?: PromptQuery;
  private activeIndex = 0;

  /** 지금 글에서 부른 것, 글에 선 차례로. 자리는 `value` 안의 자리다. */
  get picks(): PromptPick[] {
    const text = this.value ?? '';
    return readPicks(text, this.pickers ?? [], text === this.readText ? this.chosen : []);
  }

  protected willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    const text = this.value ?? '';
    if (text !== this.readText) {
      this.readText = text;
      this.chosen = [];
      this.closedAt = [];
      this.caret = undefined;
    }
    this.openQuery = this.findQuery(text);
    if (this.openQuery) this.shownQuery = this.openQuery;
    this.activeIndex = Math.min(this.activeIndex, Math.max(0, (this.openQuery?.items.length ?? 0) - 1));
  }

  private findQuery(text: string): PromptQuery | undefined {
    if (!this.pickers?.length || this.caret === undefined) return undefined;
    const found = readQuery(text, this.caret, this.pickers, (word, query) =>
      Locale.matchesSearch(word, query, { composing: this.composing }));
    if (!found || this.closedAt.some(({ start }) => start === found.start)) return undefined;
    return this.picks.some((pick) => pick.start === found.start && this.chosen.includes(pick)) ? undefined : found;
  }

  protected updated(changed: PropertyValues): void {
    super.updated(changed);
    if (this.pickers || changed.has('pickers')) void this.describeInput();
  }

  /**
   * 안쪽 입력에 목록을 잇는다. 입력은 섀도가 한 겹 더 깊어 IDREF 가 닿지 않지만, 요소 반영은 바깥 트리의 요소를 가리킬 수 있다.
   * 역할은 textbox 그대로다 — 여러 줄 입력에 combobox 를 얹지 않는다.
   */
  private async describeInput() {
    await this.blockEl?.updateComplete;
    const input = this.blockEl?.textareaEl as (HTMLTextAreaElement & {
      ariaActiveDescendantElement?: Element | null;
      ariaControlsElements?: Element[] | null;
    }) | undefined;
    if (!input) return;
    const list = this.pickers?.length ? this.optionsEl : undefined;
    input.ariaAutoComplete = list ? 'list' : null;
    input.ariaHasPopup = list ? 'listbox' : null;
    const active = this.openQuery ? this.optionsEl?.children[this.activeIndex] : undefined;
    if ('ariaControlsElements' in input) input.ariaControlsElements = this.openQuery && list ? [list] : null;
    if ('ariaActiveDescendantElement' in input) input.ariaActiveDescendantElement = active ?? null;
    active?.scrollIntoView({ block: 'nearest' });
  }

  private renderPicker() {
    const shown = this.shownQuery;
    const status = !this.openQuery ? ''
      : this.openQuery.items.length ? messages.text('pickerCount', { count: this.openQuery.items.length })
      : messages.text('pickerNoMatch', { query: this.openQuery.query });
    return html`
      <u-popover class="picker" part="picker"
        trigger="manual"
        placement="top-start"
        .offset=${8}
        .dismiss=${[]}
        .open=${!!this.openQuery}
        ${delegate('mousedown', this.keepFocus)}
      >
        <div class="options" role="listbox" aria-label=${shown?.picker.label ?? messages.text('pickerLabel')}>
          ${shown?.items.map((item, index) => this.renderOption(item, index, shown.query))}
        </div>
        ${shown && !shown.items.length ? html`
          <div class="no-match" aria-hidden="true">${messages.text('pickerNoMatch', { query: shown.query })}</div>` : nothing}
      </u-popover>
      <span class="picker-status" role="status">${status}</span>
    `;
  }

  private renderOption(item: PromptPickItem, index: number, query: string) {
    return html`
      <div class="option" part="picker-option" role="option"
        aria-selected=${index === this.activeIndex}
        aria-label=${[item.name, item.kind, item.note].filter(Boolean).join(', ')}
        @click=${() => this.choose(item)}
        @pointermove=${() => this.setActive(index)}
      >
        <span class="option-image">${item.image ? html`<img src=${item.image} alt="">`
          : item.icon ? html`<u-icon .lib=${item.iconLib} name=${item.icon}></u-icon>`
          : [...item.name][0]}</span>
        <span class="option-name">${this.renderMatched(item.name, query)}</span>
        ${item.note ? html`<span class="option-note">${this.renderMatched(item.note, query)}</span>` : nothing}
        ${item.kind ? html`<span class="option-kind">${item.kind}</span>` : nothing}
      </div>`;
  }

  /** 찾는 글자와 맞은 구간에 색을 준다. */
  private renderMatched(text: string, query: string) {
    let from = 0;
    const parts: unknown[] = [];
    for (const { start, end } of Locale.searchRanges(text, query)) {
      parts.push(text.slice(from, start), html`<b>${text.slice(start, end)}</b>`);
      from = end;
    }
    return [...parts, text.slice(from)];
  }

  render() {
    const picks = this.picks;
    return html`<div class="base" part="base">
      <slot name="header"></slot>

      <div class="files" part="files"
        ?hidden=${!this.files || this.files.length === 0}>
        ${repeat(this.files || [], (_, i) => i, (file, index) => html`
          <u-file-block
            data-index=${index}
            .removable=${true}
            .name=${file.name}
            .type=${file.mimeType}
            .size=${file.size}
            @remove=${this.handleRemoveFile}
          ></u-file-block>
        `)}
      </div>

      <u-text-block class="input" part="input"
        aria-label=${this.inputLabel ?? messages.text('promptInput')}
        .editable=${true}
        .minRows=${this.minRows}
        .maxRows=${this.maxRows}
        .value=${this.value}
        .placeholder=${this.placeholder}
        .marks=${picks}
        @input=${this.handleTextBlockInput}
        @keydown=${this.handleTextBlockKeydown}
        @keyup=${this.readCaret}
        @compositionstart=${this.handleComposition}
        @compositionend=${this.handleComposition}
        @focusout=${this.handleTextBlockBlur}
        ${delegate('click', this.readCaret)}
      ></u-text-block>
      ${this.pickers?.length ? this.renderPicker() : nothing}
      
      <div class="control" part="control">
        <slot name="left-actions"></slot>
        <div class="spacer"></div>
        <slot name="right-actions"></slot>
        
        <u-button class="send-btn" part="send-btn"
          appearance="solid"
          ?disabled=${!this.loading && (this.sendDisabled || !this.hasContent)}
          aria-label=${this.loading ? messages.text('stopGenerating') : messages.text('sendMessage')}
          ${delegate('click', this.handleSendButtonClick)}>
          <u-icon
            lib="internal-chat"
            name=${this.loading ? 'player-stop-fill' : 'send'}
          ></u-icon>
        </u-button>
      </div>
      
      <slot name="footer"></slot>
    </div>`;
  }

  /** 보낼 것이 있는가 — 빈칸뿐인 글은 아니고, 파일만 있어도 된다. */
  private get hasContent(): boolean {
    return !!this.value?.trim() || !!this.files?.length;
  }

  /** 글을 쓰는 칸에 초점을 준다. 화면에 섰다고 스스로 초점을 가져가지는 않는다. */
  public override focus(options?: FocusOptions): void {
    super.focus(options); // 대기 중인 렌더(방금 붙었으면 첫 렌더)를 끝낸다 — 초점 받을 것이 그때 생긴다.
    if (this.blockEl) this.blockEl.focus(options);
    else void this.updateComplete.then(() => this.blockEl?.focus(options));
  }

  /**
   * 커서 자리에 글을 넣고 초점을 준다 — 손으로 친 것과 같아서, 여는 글자를 넣으면 그 목록이 열린다(`insert('@')`).
   * 낱말의 처음에서만 여는 글자를 낱말 바로 뒤에 넣을 때는 앞에 빈칸을 둔다. 골라 둔 구간이 있으면 그것을 바꾼다.
   */
  public async insert(text: string): Promise<void> {
    if (this.isUpdatePending) await this.updateComplete;
    if (this.blockEl?.isUpdatePending) await this.blockEl.updateComplete;
    const input = this.blockEl?.textareaEl;
    if (!input) return;
    const { selectionStart: start, selectionEnd: end, value } = input;
    const opens = this.pickers?.find(({ sign }) => sign && text.startsWith(sign));
    this.typeText(opens && opens.at !== 'start' && !opensWord(value.slice(0, start)) ? ` ${text}` : text, start, end);
    await this.updateComplete;
  }

  /**
   * 입력된 텍스트와 첨부 파일을 제출하거나, 로딩 중인 경우 취소 이벤트를 발생시킵니다.
   * 텍스트도 첨부 파일도 없거나 `sendDisabled` 면 아무런 동작도 하지 않습니다.
   */
  public submit() {
    if (this.loading) {
      this.fire<StopEventDetail>('stop', {
        bubbles: false,
        composed: false, 
        detail: {} 
      });
      return;
    }

    if (this.hasContent && !this.sendDisabled) {
      this.fire<SendEventDetail>('send', { 
        bubbles: false,
        composed: false,
        detail: {
          value: this.value?.trim() ?? '',
          files: this.files ? [...this.files] : undefined,
          ...(this.pickers ? { picks: this.trimmedPicks() } : {}),
        }
      });
    }
  }

  private handleRemoveFile(e: RemoveEvent) {
    e.stopPropagation();
    const index = (e.target as HTMLElement).dataset.index;
    
    if (index !== undefined && this.files) {
      this.files = this.files.filter((_, i) => i !== Number(index));
      this.relay(e);
    }
  }

  private handleTextBlockInput(e: InputEvent) {
    e.preventDefault();
    const target = e.target as UTextBlock;
    const text = target.value ?? '';
    const caret = target.textareaEl.selectionEnd;
    this.chosen = moveWithEdit(this.picks.filter((pick) => this.chosen.includes(pick)), this.readText, text, caret);
    this.closedAt = moveWithEdit(this.closedAt, this.readText, text, caret);
    this.readText = text;
    this.activeIndex = 0;
    this.composing = e.isComposing;
    this.value = target.value;
    this.readCaret();
  }

  /** 앞뒤 빈칸을 걷은 글 안의 자리로 옮긴 고른 것. */
  private trimmedPicks(): PromptPick[] {
    const value = this.value ?? '';
    const lead = value.length - value.trimStart().length;
    return this.picks.map((pick) => ({ ...pick, start: pick.start - lead, end: pick.end - lead }));
  }

  private readCaret = () => {
    if (!this.pickers?.length) return;
    const input = this.blockEl?.textareaEl;
    this.caret = input && input.selectionStart === input.selectionEnd ? input.selectionEnd : undefined;
    this.requestUpdate();
  }

  private handleComposition = (e: CompositionEvent) => {
    this.composing = e.type === 'compositionstart';
    if (!this.composing) this.readCaret();
  }

  private handleTextBlockBlur = () => {
    this.caret = undefined;
    this.requestUpdate();
  }

  /** 목록을 눌러도 초점은 글에 남는다. */
  private keepFocus = (e: Event) => e.preventDefault();

  private setActive(index: number) {
    if (this.activeIndex === index) return;
    this.activeIndex = index;
    this.requestUpdate();
  }

  /** 고른 이름을 글에 넣는다. 빈칸은 넣지 않는다 — 조사가 바로 붙는다(`@가온에게`). */
  private choose(item: PromptPickItem) {
    if (!this.openQuery) return;
    const { picker: { sign }, start, caret } = this.openQuery;
    const word = sign + item.name;
    this.typeText(word, start, caret);
    this.chosen = [...this.chosen.filter((pick) => pick.start !== start), { sign, key: item.key, name: item.name, start, end: start + word.length }];
    this.requestUpdate();
  }

  /** `start`~`end` 를 `text` 로 바꾼다 — 손으로 친 것처럼 `input` 이 난다. */
  private typeText(text: string, start: number, end: number) {
    const input = this.blockEl?.textareaEl;
    if (!input) return;
    input.focus();
    input.setSelectionRange(start, end);
    // `insertText` 는 되돌리기(Ctrl+Z)에 남는다. 할 수 없는 곳에서는 값을 바꾸고 입력을 알린다.
    if (!document.execCommand('insertText', false, text)) {
      input.setRangeText(text, start, end, 'end');
      input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertText', data: text }));
    }
  }

  /** 목록이 열린 동안의 키. 목록이 쓴 키면 참. */
  private handlePickerKeydown(e: KeyboardEvent): boolean {
    const open = this.openQuery;
    if (!open || isImeComposing(e) || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return false;
    if (e.key === 'Escape') {
      this.closedAt = [...this.closedAt, { start: open.start, end: open.start + open.picker.sign.length }];
      this.requestUpdate();
      return true;
    }
    const count = open.items.length;
    if (!count) return false;
    if (e.key === 'ArrowDown') this.setActive((this.activeIndex + 1) % count);
    else if (e.key === 'ArrowUp') this.setActive((this.activeIndex + count - 1) % count);
    else if (e.key === 'Enter' || e.key === 'Tab') this.choose(open.items[this.activeIndex]);
    else return false;
    return true;
  }

  private handleTextBlockKeydown(e: KeyboardEvent) {
    if (this.handlePickerKeydown(e)) {
      e.preventDefault();
      return;
    }
    // IME 조합을 확정하는 Enter 는 전송이 아니다 — 마지막 음절이 한 번 더 전송된다.
    if (e.key === 'Enter' && !e.shiftKey && !isImeComposing(e)) {
      e.preventDefault();
      // 답을 기다리며 다음 글을 쓰는 사람의 Enter 는 «멈춰» 가 아니다 — 멈추기는 단추로만.
      if (!this.loading) this.submit();
    }
  }

  private handleSendButtonClick = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    this.submit();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "u-prompt": UPrompt;
  }
}