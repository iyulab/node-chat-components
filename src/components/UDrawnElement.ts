import { html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { state } from 'lit/decorators.js';

import { UElement } from '@iyulab/components/base';
import '@iyulab/components/skeleton';
import './blocks/UCodeBlock.js';
import { messages } from '../utilities/messages.js';
import type { LazyModule } from '../utilities/LazyModule.js';
import { onSchemeChange } from '../utilities/colorScheme.js';
import { engineBlockStyles } from './engineBlock.styles.js';
import { styles } from './UDrawnElement.styles.js';

/** 그림 엔진이 돌려준 SVG 를 보이는 블록의 바탕 — 기다리는 모양 · 옆으로 미는 자리 · 못 그렸을 때의 원문. */
export abstract class UDrawnElement extends UElement {
  static styles = [super.styles, engineBlockStyles, styles];

  @state() private overflowing = false;
  /** 엔진을 불러오지 못했다 — 기다리는 모양을 거두고 원문을 보인다. */
  @state() private unavailable = false;

  private stopWatching?: () => void;
  private readonly redraw = () => this.requestUpdate();
  private readonly sizes = new ResizeObserver(() => { this.measure(); this.resized(); });

  connectedCallback(): void {
    super.connectedCallback();
    this.stopWatching = onSchemeChange(() => this.requestUpdate());
    this.sizes.observe(this);
    if (this.hasUpdated) this.requestUpdate(); // 떨어져 있는 동안 밝기가 바뀌었을 수 있다
  }

  disconnectedCallback(): void {
    this.stopWatching?.();
    this.sizes.disconnect();
    super.disconnectedCallback();
  }

  protected updated(changed: PropertyValues): void {
    super.updated(changed);
    this.measure();
  }

  /** 폭이 바뀌었다 — 폭에 맞춰 다시 그리는 엔진이 쓴다. */
  protected resized(): void {}

  /** 불러온 엔진 · 불러오는 중이면 `'waiting'` · 불러오지 못했으면 `undefined`. */
  protected useEngine<T>(engine: LazyModule<T>): T | 'waiting' | undefined {
    const loaded = engine.use(this.redraw);
    if (loaded !== undefined) return loaded;
    if (this.unavailable) return undefined;
    void engine.load().then((value) => { if (value === undefined) this.unavailable = true; });
    return 'waiting';
  }

  protected renderWaiting(): TemplateResult {
    return html`<div class="base" aria-busy="true"><u-skeleton effect="shimmer" width="100%" height="8em"></u-skeleton></div>`;
  }

  /** @param width 그림의 제 폭(px) — 이보다 커지지 않는다. */
  protected renderDrawing(svg: SVGSVGElement, width: number): TemplateResult {
    svg.style.setProperty('--drawing-width', `${width}px`);
    return html`<div class="base">
      <div class="viewport" part="viewport" tabindex=${this.overflowing ? '0' : nothing}
        role=${this.overflowing ? 'group' : nothing}
        aria-label=${this.overflowing ? messages.text('diagram') : nothing}>${svg}</div>
    </div>`;
  }

  protected renderSource(lang: string, source: string): TemplateResult {
    return html`<div class="base">
      <p class="refused">${messages.text('blockNotDrawn')}</p>
      <u-code-block lang=${lang} .value=${source}></u-code-block>
    </div>`;
  }

  /** 옆으로 밀 것이 있을 때만 키보드로 닿는 자리가 된다. */
  private measure(): void {
    const viewport = this.renderRoot.querySelector('.viewport');
    this.overflowing = !!viewport && viewport.scrollWidth > viewport.clientWidth + 1;
  }
}
