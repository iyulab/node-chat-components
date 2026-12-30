import { html, PropertyValues } from "lit";
import { customElement, property, query } from "lit/decorators.js";

import { UElement } from "@iyulab/components/base";
import { styles } from "./UTextBlock.styles.js";
import { messages } from "../../utilities/messages.js";

/** `u-text-block` 의 글에서 바탕을 깔 구간 하나. */
export interface TextMark {
  start: number;
  end: number;
}

/**
 * 텍스트를 표시하거나 편집할 수 있는 블록 컴포넌트입니다.
 * 
 * @cssprop --text-block-mark-background - `marks` 구간의 바탕색
 *
 * @event input - 텍스트가 변경될 때 발생하는 이벤트입니다. 이벤트의 `data` 속성에 변경된 텍스트가 포함됩니다.
 */
@customElement("u-text-block")
export class UTextBlock extends UElement {
  static styles = [ super.styles, styles ];

  /** 편집 가능 여부 */
  @property({ type: Boolean, reflect: true }) editable: boolean = false;
  /** 스펠체크 여부 */
  @property({ type: Boolean }) spellcheck: boolean = false;
  /** 플레이스홀더 텍스트 */
  @property({ type: String }) placeholder?: string;
  /** 최소 행 수, 기본값은 1 */
  @property({ type: Number }) minRows: number = 1;
  /** 최대 행 수 */
  @property({ type: Number }) maxRows?: number;
  /** 텍스트 블록의 내용 */
  @property({ type: String }) value?: string;
  /** 옅은 바탕을 깔 구간 — `value` 안의 자리(UTF-16). 겹치지 않게 앞에서부터 준다. */
  @property({ attribute: false }) marks?: readonly TextMark[];
  /** 호스트의 `aria-label` — 안쪽 입력의 접근성 이름. 바뀌면 다시 그린다. */
  @property({ attribute: "aria-label" }) private inputLabel?: string;

  @query('textarea') textareaEl!: HTMLTextAreaElement;
  @query('pre') preEl!: HTMLPreElement;

  protected updated(changedProperties: PropertyValues) {
    super.updated(changedProperties);
    if (changedProperties.has('minRows') && this.minRows > 0) {
      const lineHeight = parseFloat(getComputedStyle(this.preEl).lineHeight);
      this.preEl.style.minHeight = `${this.minRows * lineHeight}px`;
    }
    if (changedProperties.has('maxRows') && this.maxRows && this.maxRows > 0 && this.maxRows > this.minRows) {
      const lineHeight = parseFloat(getComputedStyle(this.preEl).lineHeight);
      this.preEl.style.maxHeight = `${this.maxRows * lineHeight}px`;
    }
    if (changedProperties.has('value')) this.showCaret();
    if (this.marks?.length) this.syncScroll();
    // 이미 보이던 글을 고치기 시작할 때만 초점을 옮긴다 — 처음부터 편집 칸인 것은 화면에 선다고 초점을 가져가지 않는다.
    if (changedProperties.get('editable') === false && this.editable) {
      requestAnimationFrame(() => {
        this.textareaEl.focus();
        this.textareaEl.setSelectionRange(this.value?.length || 0, this.value?.length || 0);
      });
    }
  }

  render() {
    return html`
      <div class="container">
        <textarea
          name="message"
          aria-label=${this.inputLabel ?? messages.text('textBlock')}
          placeholder=${this.placeholder || ''}
          spellcheck=${this.spellcheck}
          .readOnly=${!this.editable}
          .value=${this.value || ''}
          @input=${this.updateValueFrom}
          @scroll=${this.syncScroll}
        ></textarea>
        <pre aria-hidden="true">${this.renderMirror()}</pre>
      </div>
    `;
  }

  /**
   * textarea에 포커스를 줍니다.
   */
  public override focus(options?: FocusOptions): void {
    super.focus(options); // 대기 중인 렌더(방금 붙었으면 첫 렌더)를 끝낸다 — 초점 받을 것이 그때 생긴다.
    if (this.textareaEl) this.textareaEl.focus(options);
    else void this.updateComplete.then(() => this.textareaEl?.focus(options));
  }

  /** 높이를 재는 `pre` 의 글 — `marks` 의 자리만 상자로 감싼다. 글자는 textarea 가 그리고 여기서는 바탕만 보인다. */
  private renderMirror() {
    const text = this.normalizeValue(this.value || this.placeholder);
    if (!this.value || !this.marks?.length) return text;
    const parts: unknown[] = [];
    let from = 0;
    for (const { start, end } of this.marks) {
      if (start < from || end <= start || end > this.value.length) continue;
      parts.push(text.slice(from, start), html`<mark>${text.slice(start, end)}</mark>`);
      from = end;
    }
    return [...parts, text.slice(from)];
  }

  /** 브라우저는 칸의 높이가 정해지기 전에 커서를 보이게 한다 — 여러 줄이 한 번에 들어오면 그 끝이 가려지므로 여기서 다시 맞춘다. */
  private showCaret(): void {
    const area = this.textareaEl;
    if (this.shadowRoot!.activeElement === area && area.selectionEnd === area.value.length) area.scrollTop = area.scrollHeight;
  }

  /** 글이 `maxRows` 를 넘어 스크롤되면 바탕도 함께 간다. */
  private syncScroll = () => {
    this.preEl.scrollTop = this.textareaEl.scrollTop;
  }

  /**
   * 텍스트 입력시 value를 업데이트하고 이벤트를 재전파합니다.
   */
  private updateValueFrom = (event: InputEvent) => {
    // event.preventDefault();
    event.stopPropagation();
    this.value = this.textareaEl.value;

    // 값 변경 이벤트 재전파
    this.dispatchEvent(new InputEvent("input", {
      bubbles: true,
      composed: true,
      cancelable: true,
      data: this.value,
      inputType: event.inputType,
      isComposing: event.isComposing,
      dataTransfer: event.dataTransfer,
      detail: event.detail,
      targetRanges: event.getTargetRanges(),
      view: event.view
    }));
  }

  /**
   * pre 엘리먼트에 주입될 값을 정규화합니다.
   */
  private normalizeValue(value?: string) {
    if (!value) return '\u200B'; // 빈 값일 경우 zero-width space 삽입

    // 마지막 문자가 줄바꿈이면 zero-width space 추가
    if (value.endsWith('\n')) {
      return value + '\u200B';
    }
    
    return value;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "u-text-block": UTextBlock;
  }
}