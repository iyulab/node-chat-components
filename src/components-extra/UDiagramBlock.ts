import { html, nothing, type PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';

import { UElement } from '@iyulab/components/base';
import '@iyulab/components/skeleton';
import '../components/blocks/UCodeBlock.js';
import { messages } from '../utilities/messages.js';
import { LazyModule } from '../utilities/LazyModule.js';
import { registerFenceBlock } from '../utilities/ElementRegistry.js';
import { onSchemeChange, schemeOf } from '../utilities/colorScheme.js';
import { safeSvg } from '../utilities/safeSvg.js';
import { engineBlockStyles } from './engineBlock.styles.js';
import { styles } from './UDiagramBlock.styles.js';
import schema from './UDiagramBlock.schema.js';

// 이 모듈을 import 하면 `declart` 펜스가 도식이 된다. 모델에게 알리는 글은 `@iyulab/chat-components/blocks/diagram` 이 싣는다.
registerFenceBlock(schema);

/** 그림 엔진(WebAssembly) — 첫 도식이 나올 때 불러온다. */
const engine = new LazyModule('could not load @iyulab/declart-web — diagrams stay as their source', () => import('@iyulab/declart-web'));

/**
 * 선언 하나로 그린 도식입니다(`declart` 펜스). 엔진 `@iyulab/declart-web` 은 처음 나올 때 불러옵니다.
 *
 * 엔진이 받지 않는 선언은 무엇이 틀렸는지 콘솔에 적고 원문을 코드로 보여 줍니다. 그림은 놓인 자리의 밝기를 따르고,
 * 좁은 자리에서는 글자를 읽을 수 있는 크기까지만 줄어든 뒤 옆으로 밀립니다.
 */
@customElement('u-diagram-block')
export class UDiagramBlock extends UElement {
  static styles = [super.styles, engineBlockStyles, styles];

  /** declart 선언입니다 — 객체, 또는 그 JSON 글자. */
  @property({ attribute: false }) declaration?: object | string;

  /** 엔진을 불러오지 못했다 — 기다리는 모양을 거두고 원문을 보인다. */
  @state() private unavailable = false;
  @state() private overflowing = false;

  private stopWatching?: () => void;
  private drawn?: { source: string; scheme: string; svg: SVGSVGElement | null };
  private readonly redraw = () => this.requestUpdate();
  private readonly sizes = new ResizeObserver(() => this.measure());

  connectedCallback(): void {
    super.connectedCallback();
    this.stopWatching = onSchemeChange(this.redraw);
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

  render() {
    if (this.declaration === undefined) return nothing;
    const source = typeof this.declaration === 'string' ? this.declaration : JSON.stringify(this.declaration, null, 2);

    const loaded = engine.use(this.redraw);
    if (!loaded) {
      if (!this.unavailable) {
        void engine.load().then((value) => { if (!value) this.unavailable = true; });
        return html`<div class="base" aria-busy="true"><u-skeleton effect="shimmer" width="100%" height="8em" shape="rounded"></u-skeleton></div>`;
      }
      return this.renderSource(source);
    }

    const scheme = schemeOf(this);
    if (this.drawn?.source !== source || this.drawn.scheme !== scheme) {
      this.drawn = { source, scheme, svg: draw(loaded, source, scheme) };
    }
    if (!this.drawn.svg) return this.renderSource(source);
    return html`<div class="base">
      <div class="viewport" part="viewport" tabindex=${this.overflowing ? '0' : nothing}
        role=${this.overflowing ? 'group' : nothing}
        aria-label=${this.overflowing ? messages.text('diagram') : nothing}>${this.drawn.svg}</div>
    </div>`;
  }

  private renderSource(source: string) {
    return html`<div class="base">
      <p class="refused">${messages.text('blockNotDrawn')}</p>
      <u-code-block lang="json" .value=${source}></u-code-block>
    </div>`;
  }

  /** 옆으로 밀 것이 있을 때만 키보드로 닿는 자리가 된다. */
  private measure(): void {
    const viewport = this.renderRoot.querySelector('.viewport');
    this.overflowing = !!viewport && viewport.scrollWidth > viewport.clientWidth + 1;
  }
}

type Engine = typeof import('@iyulab/declart-web');

function draw({ renderJson }: Engine, source: string, scheme: 'light' | 'dark'): SVGSVGElement | null {
  const theme = scheme === 'dark' ? 'dark' : 'default';
  const render = (json: string) => renderJson(json, theme, undefined, { transparent: true });
  let markup: string;
  try {
    markup = render(source);
  } catch (error) {
    // `view` 는 같은 자료를 어떻게 그릴지일 뿐이다 — 그것만 틀렸으면 기본 모양으로 그린다.
    const plain = withoutView(source);
    try {
      if (plain === undefined) throw error;
      markup = render(plain);
    } catch {
      console.warn('[@iyulab/chat-components] u-diagram-block: the declaration was refused —', error instanceof Error ? error.message : error);
      return null;
    }
  }
  const svg = safeSvg(markup);
  if (!svg) return null;
  svg.style.setProperty('--diagram-width', `${Number(svg.getAttribute('width')) || 600}px`);
  return svg;
}

function withoutView(source: string): string | undefined {
  try {
    const { view, ...rest } = JSON.parse(source) as Record<string, unknown>;
    return view === undefined ? undefined : JSON.stringify(rest);
  } catch {
    return undefined;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'u-diagram-block': UDiagramBlock;
  }
}
