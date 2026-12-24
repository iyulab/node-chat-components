import { html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';

import { UElement } from '@iyulab/components/base';
import { Locale } from '@iyulab/components/utilities/locale';
import '@iyulab/components/skeleton';
import '../components/blocks/UCodeBlock.js';
import { messages } from '../utilities/messages.js';
import { registerFenceBlock } from '../utilities/ElementRegistry.js';
import { onSchemeChange, schemeOf } from '../utilities/colorScheme.js';
import { readWidgetSpec, type ReadWidget } from '../utilities/widgetSpec.js';
import { engineBlockStyles } from '../components/engineBlock.styles.js';
import { styles } from './UWidgetBlock.styles.js';
import schema from './UWidgetBlock.schema.js';

// 이 모듈을 import 하면 `u-widget` 펜스가 위젯이 된다. 모델에게 알리는 글은 `@iyulab/chat-components/blocks/widget` 이 싣는다.
registerFenceBlock(schema);

/** 이미 불러온 조각은 브라우저가 다시 주므로 여기서 따로 붙잡지 않는다. */
async function loadEngine(widgets: ReadonlySet<string>) {
  const [core] = await Promise.all([
    import('@iyulab/u-widgets'),
    import('@iyulab/u-widgets/locales/ko'),
    [...widgets].some((name) => name.startsWith('chart.')) ? import('@iyulab/u-widgets/charts') : undefined,
    widgets.has('math') ? import('@iyulab/u-widgets/math') : undefined,
  ]);
  return core;
}

/**
 * 선언 하나로 그린 차트 · 지표 · 상태입니다(`u-widget` 펜스). 엔진 `@iyulab/u-widgets` 와 차트 라이브러리는 그것이 필요한
 * 위젯이 처음 나올 때 불러옵니다.
 *
 * 선언은 모델이 쓴 것이라 «자료를 보이는 위젯» 만 그립니다 — 단추 · 양식 · 매체 위젯은 받지 않고, 차트 라이브러리로 그대로
 * 넘어가는 옵션은 뗍니다. 받지 않은 선언은 이유를 콘솔에 적고 원문을 코드로 보여 줍니다.
 */
@customElement('u-widget-block')
export class UWidgetBlock extends UElement {
  static styles = [super.styles, engineBlockStyles, ...styles];

  /** u-widgets 선언입니다. */
  @property({ attribute: false }) spec?: object;

  @state() private ready?: ReadWidget['spec'];
  @state() private refused = false;

  private stopWatching?: () => void;

  connectedCallback(): void {
    super.connectedCallback();
    this.stopWatching = onSchemeChange(() => this.requestUpdate());
    if (this.hasUpdated) this.requestUpdate(); // 떨어져 있는 동안 밝기가 바뀌었을 수 있다
  }

  disconnectedCallback(): void {
    this.stopWatching?.();
    super.disconnectedCallback();
  }

  protected willUpdate(changed: Map<PropertyKey, unknown>): void {
    super.willUpdate(changed);
    if (changed.has('spec')) void this.prepare(this.spec);
  }

  render() {
    if (this.spec === undefined) return nothing;
    if (this.refused) {
      return html`<div class="base">
        <p class="refused">${messages.text('blockNotDrawn')}</p>
        <u-code-block lang="json" .value=${JSON.stringify(this.spec, null, 2)}></u-code-block>
      </div>`;
    }
    if (!this.ready) {
      return html`<div class="base" aria-busy="true"><u-skeleton effect="shimmer" width="100%" height="8em" shape="rounded"></u-skeleton></div>`;
    }
    return html`<div class="base"><u-widget .spec=${this.ready} theme=${schemeOf(this)} locale=${Locale.get()}></u-widget></div>`;
  }

  private async prepare(source: object | undefined): Promise<void> {
    this.ready = undefined;
    this.refused = false;
    if (source === undefined) return;

    const read = readWidgetSpec(source);
    if ('refused' in read) return this.refuse(read.refused);
    try {
      const { validate } = await loadEngine(read.widgets);
      if (this.spec !== source) return;
      const { valid, errors } = validate(read.spec);
      if (!valid) return this.refuse(errors.join(' · '));
      this.ready = read.spec;
    } catch (error) {
      if (this.spec === source) this.refuse(error);
    }
  }

  private refuse(reason: unknown): void {
    console.warn('[@iyulab/chat-components] u-widget-block: the widget was not drawn —', reason);
    this.refused = true;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'u-widget-block': UWidgetBlock;
  }
}
