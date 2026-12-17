import { html } from "lit";
import { customElement, property } from "lit/decorators.js";
import { unsafeHTML } from "lit/directives/unsafe-html.js";

import "@iyulab/components/icon";
import "@iyulab/components/spinner";
import "@iyulab/components/copy-button";
import { UElement } from "@iyulab/components/base";
import "../../utilities/icons.js";
import { codeHighlighter } from "../../utilities/codeHighlighter.js";
import { styles } from "./UCodeBlock.styles.js";

/** 강조할 것이 없는 언어 — 이것만 나오는 앱은 강조기를 불러오지 않는다. */
const PLAIN_LANGUAGES = new Set(['plaintext', 'text', 'txt']);

/**
 * 코드 블록을 렌더링하는 컴포넌트입니다.
 * 언어와 코드를 받아 syntax highlighting을 적용합니다. 강조기는 색을 입힐 코드가 처음 나올 때 불러오며, 그때까지는 색 없는
 * 같은 글자를 보입니다(글자와 줄은 같아서 자리가 움직이지 않습니다).
 */
@customElement("u-code-block")
export class UCodeBlock extends UElement {
  static styles = [ super.styles, styles ];

  /** 코드 블록의 헤더를 숨길지 여부를 지정합니다. */
  @property({ type: Boolean, reflect: true }) headless: boolean = false;
  /** 코드 언어를 지정합니다. */
  @property({ type: String, reflect: true }) lang: string = 'plaintext';
  /** 표시할 코드 내용입니다. */
  @property({ type: String }) value?: string;

  render() {
    const lang = this.lang || 'plaintext';
    const value = this.value || '';

    return html`<div class="base" part="base">
      <div class="header" ?hidden=${this.headless}>
        <span class="status">
          <u-icon lib="internal-chat" name="code"></u-icon>
        </span>
        <span class="lang">
          ${lang}
        </span>
        <div class="spacer"></div>
        <u-copy-button
          .value=${value}
        ></u-copy-button>
      </div>
      <pre class="hljs">${this.renderCode(lang, value)}</pre>

      <div hidden aria-hidden="true">
        <slot @slotchange=${this.handleSlotChange}></slot>
      </div>
    </div>`;
  }

  private readonly redraw = () => this.requestUpdate();

  /** 색 입힌 코드 — 강조할 언어가 아니거나 강조기가 아직 없으면 글자 그대로. */
  private renderCode(lang: string, value: string) {
    if (!value || PLAIN_LANGUAGES.has(lang)) return value;
    const hljs = codeHighlighter.use(this.redraw);
    if (!hljs?.getLanguage(lang)) return value;
    // html-sink: highlight.js output — it escapes the source text and adds only its own span markup
    return unsafeHTML(hljs.highlight(value, { language: lang }).value);
  }

  /**
   * slot에 할당된 코드를 value로 설정합니다.
   * 이 기능을 통해 HTML 내에 직접 코드를 작성할 수 있습니다.
   */
  private handleSlotChange = (e: Event) => {
    const slot = e.target as HTMLSlotElement;
    const nodes = slot.assignedNodes({ flatten: true });
    this.value = nodes.map(node => node.textContent).join('\n\n');
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "u-code-block": UCodeBlock;
  }
}