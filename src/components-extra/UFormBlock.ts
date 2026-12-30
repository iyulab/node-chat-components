import { html, nothing } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';

import { UElement } from '@iyulab/components/base';
import { Locale } from '@iyulab/components/utilities/locale';
import '@iyulab/components/button';
import '@iyulab/components/skeleton';
import type { FormdownUI } from '@formdown/ui';
import '../components/blocks/UCodeBlock.js';
import { engineBlockStyles } from '../components/engineBlock.styles.js';
import type { ComposeEventDetail } from '../events/AnswerEvents.js';
import { registerFenceBlock } from '../utilities/ElementRegistry.js';
import { readForm, writeAnswers, writeForm, type ReadForm } from '../utilities/formFence.js';
import { messages } from '../utilities/messages.js';
import { styles } from './UFormBlock.styles.js';
import schema from './UFormBlock.schema.js';

// 이 모듈을 import 하면 `formdown` 펜스가 서식이 된다. 모델에게 알리는 글은 `@iyulab/chat-components/blocks/form` 이 싣는다.
registerFenceBlock(schema);

/** 이미 불러온 조각은 브라우저가 다시 주므로 여기서 따로 붙잡지 않는다. */
async function loadEngine() {
  const [core, ko, words] = await Promise.all([
    import('@formdown/core'), import('@formdown/core/messages/ko'), import('@formdown/core/words/ko'), import('@formdown/ui'),
  ]);
  return { core, ko: { messages: ko.messages, words: words.words } };
}
type Engine = Awaited<ReturnType<typeof loadEngine>>;

/**
 * 한꺼번에 여러 가지를 묻는 서식입니다(`formdown` 펜스). 엔진 `@formdown/ui` 는 처음 나올 때 불러옵니다.
 *
 * 적은 것은 `compose` 이벤트로 나갑니다 — 한 줄에 하나씩 «이름: 값» 인 글이고, 입력창에 넣을 것입니다. **이 요소는 아무것도
 * 보내지 않습니다**: 무엇이 나가는지 사람이 입력창에서 보고 보냅니다. `u-conversation` 은 스스로 그렇게 합니다.
 *
 * 서식은 모델이 쓴 것이라 글을 엔진에 그대로 넘기지 않습니다. 필드와 묶음만 읽어 새로 쓰고, 비밀번호 · 파일처럼 답 글이
 * 물어서는 안 되는 칸이 있으면 그리지 않고 원문을 보여 줍니다.
 *
 * @event {CustomEvent<ComposeEventDetail>} compose - 적은 것을 입력창에 넣으려 한다
 */
@customElement('u-form-block')
export class UFormBlock extends UElement {
  static styles = [super.styles, engineBlockStyles, styles];

  /** formdown 서식 글입니다. */
  @property({ attribute: false }) form?: string;

  @state() private ready?: { engine: Engine; read: ReadForm; content: string };
  @state() private refused = false;

  @query('formdown-ui') private ui?: FormdownUI;

  protected willUpdate(changed: Map<PropertyKey, unknown>): void {
    super.willUpdate(changed);
    if (changed.has('form')) void this.prepare(this.form);
  }

  render() {
    if (this.form === undefined) return nothing;
    if (this.refused) {
      return html`<div class="base">
        <p class="refused">${messages.text('blockNotDrawn')}</p>
        <u-code-block lang="formdown" .value=${this.form}></u-code-block>
      </div>`;
    }
    if (!this.ready) {
      return html`<div class="base" aria-busy="true"><u-skeleton effect="shimmer" width="100%" height="8em" shape="rounded"></u-skeleton></div>`;
    }
    const { engine, read, content } = this.ready;
    const [title, ...rest] = read.intro;
    const own = Locale.get().startsWith('ko') ? engine.ko : { messages: {}, words: {} };
    return html`<div class="form" role="group" aria-labelledby=${title ? 'title' : nothing}>
      ${title ? html`<p id="title" class="title" dir="auto">${title}</p>` : nothing}
      ${rest.map((line) => html`<p dir="auto">${line}</p>`)}
      <formdown-ui body-html="escape" .content=${content} .messages=${own.messages} .words=${own.words}></formdown-ui>
      <div class="end">
        <span id="hint" class="hint">${messages.text('formGoesToMessage')}</span>
        <u-button aria-describedby="hint" @click=${this.put}>${messages.text('putInMessage')}</u-button>
      </div>
    </div>`;
  }

  private put = (): void => {
    const { ui, ready } = this;
    if (!ui || !ready) return;
    const { isValid, errors } = ui.validate();
    if (!isValid) {
      ui.focusField(errors[0]?.field);
      return;
    }
    const states = ui.getConditionStates();
    const text = writeAnswers(ready.read, ui.getFormData(), (name) => states[name]?.visible === false, { yes: messages.text('yes'), no: messages.text('no') });
    if (text) this.fire<ComposeEventDetail>('compose', { detail: { text } });
    else ui.focusField();
  };

  private async prepare(source: string | undefined): Promise<void> {
    this.ready = undefined;
    this.refused = false;
    if (source === undefined) return;
    try {
      const engine = await loadEngine();
      if (this.form !== source) return;
      const read = readForm(new engine.core.FormdownParser().parseFormdown(source));
      if ('refused' in read) throw new Error(read.refused);
      this.ready = { engine, read, content: writeForm(read, engine.core.formatField) };
    } catch (error) {
      if (this.form !== source) return;
      console.warn('[@iyulab/chat-components] u-form-block: the form was not drawn —', error instanceof Error ? error.message : error);
      this.refused = true;
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'u-form-block': UFormBlock;
  }
}
