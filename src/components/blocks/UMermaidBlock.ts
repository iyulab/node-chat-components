import { nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';

import { UDrawnElement } from '../UDrawnElement.js';
import { LazyModule } from '../../utilities/LazyModule.js';
import { registerFenceBlock } from '../../utilities/ElementRegistry.js';
import { messages } from '../../utilities/messages.js';
import { schemeOf } from '../../utilities/colorScheme.js';
import { safeSvg } from '../../utilities/safeSvg.js';
import { styles } from './UMermaidBlock.styles.js';

// 마크다운이 흔히 쓰는 펜스라 따로 켜지 않아도 그린다. 앱이 같은 이름을 다시 등록하면 앱의 것이 이긴다.
registerFenceBlock({ lang: 'mermaid', tag: 'u-mermaid-block', property: 'value' });

/** 우리만의 인스턴스 — 페이지가 쓰는 mermaid 의 설정을 건드리지 않는다. 첫 도식이 나올 때 불러온다. */
const engine = new LazyModule('could not load mermaid — diagrams stay as their source', async () => {
  const mermaid = (await import('mermaid')).createMermaid();
  // 모델이 쓴 글이다 — 바깥 주소를 여는 링크도 그림도 받지 않는다. 글 안의 설정은 이것을 바꾸지 못한다.
  mermaid.initialize({ securityLevel: 'stricter' });
  return mermaid;
});

interface Drawing {
  svg: SVGSVGElement;
  width: number;
}

/**
 * `mermaid` 펜스의 도식입니다. `u-marked-block` 이 따로 켜지 않아도 그리고, 엔진은 처음 나올 때 불러옵니다.
 *
 * 색과 글꼴은 페이지의 디자인 토큰을 따르고, 좁은 자리에서는 가로로 놓인 흐름을 세로로 돌려 맞춥니다. 문법이 틀린 도식은
 * 어디가 틀렸는지 콘솔에 적고 원문을 코드로 보여 줍니다.
 */
@customElement('u-mermaid-block')
export class UMermaidBlock extends UDrawnElement {
  static styles = [...super.styles, styles];

  /** 도식의 원문(mermaid 문법)입니다. */
  @property({ type: String }) value?: string;

  @state() private drawing?: Drawing;
  @state() private refused = false;

  /** 지금 그린(그리는) 것의 열쇠 — 같은 것을 다시 그리지 않고, 늦게 온 옛 그림을 버린다. */
  private drawn = '';

  protected updated(changed: Map<PropertyKey, unknown>): void {
    super.updated(changed);
    void this.draw(changed.has('value'));
  }

  protected resized(): void {
    void this.draw(false);
  }

  render() {
    if (this.value === undefined) return nothing;
    if (this.refused) return this.renderSource('mermaid', this.value);
    return this.drawing ? this.renderDrawing(this.drawing.svg, this.drawing.width) : this.renderWaiting();
  }

  private async draw(changed: boolean): Promise<void> {
    const value = this.value;
    // 폭은 40px 단위로만 본다 — 창을 끄는 동안 프레임마다 다시 그리지 않는다.
    const room = Math.floor(this.clientWidth / 40) * 40;
    if (value === undefined || room === 0) return;
    const scheme = schemeOf(this);
    const fontFamily = getComputedStyle(this).fontFamily;
    const key = JSON.stringify([value, room, scheme, fontFamily]);
    if (key === this.drawn) return;
    this.drawn = key;
    if (changed) { this.drawing = undefined; this.refused = false; }

    const mermaid = await engine.load();
    if (this.drawn !== key) return;
    if (!mermaid) { this.refused = true; return; }
    try {
      const { svg: markup, width, diagramType } = await mermaid.render('drawing', value, {
        config: { theme: scheme === 'dark' ? 'dark' : 'default', fontFamily: shortened(fontFamily), ...sizesFor(room) },
        availableWidth: room,
      });
      if (this.drawn !== key) return;
      const svg = safeSvg(markup, { styles: true });
      if (!svg) throw new Error('the engine returned no drawing');
      svg.style.setProperty('--mermaid-fontFamily', fontFamily);
      if (diagramType.startsWith('pie')) svg.style.setProperty('--drawing-floor', '0.65'); // 글자가 커서 더 줄어도 읽힌다
      thinTicks(svg);
      if (!svg.hasAttribute('aria-labelledby')) svg.setAttribute('aria-label', nameOf(svg, diagramType));
      this.drawing = { svg, width };
      this.refused = false;
    } catch (error) {
      if (this.drawn !== key) return;
      console.warn('[@iyulab/chat-components] u-mermaid-block: the diagram was not drawn —', error instanceof Error ? error.message : error);
      this.refused = true;
    }
  }

  /** 도식의 이름은 우리 문장이다 — 언어가 바뀌면 다시 짓는다. */
  protected override localeChanged(): void {
    this.drawn = '';
    super.localeChanged();
  }
}

/** `availableWidth` 를 보지 않고 제 크기로 그리는 도식들 — 자리가 그보다 좁을 때만 자리에 맞춘다. */
function sizesFor(room: number): object {
  return {
    ...(room < 700 && { xyChart: { width: room, height: Math.round(Math.max(room * 0.7, 220)) } }),
    ...(room < 600 && { sankey: { width: room, height: Math.round(Math.max(room * 0.66, 220)) } }),
    ...(room < 500 && { quadrantChart: { chartWidth: room, chartHeight: room } }),
  };
}

/** 간트의 날짜 눈금은 칸이 좁아도 전부 적혀 서로 겹친다 — 읽히는 간격으로 솎는다(눈금선은 남는다). */
function thinTicks(svg: SVGSVGElement): void {
  let end = -Infinity;
  for (const label of svg.querySelectorAll('.grid .tick text')) {
    const middle = Number(label.getAttribute('x'));
    const half = ((label.textContent?.length ?? 0) * Number(label.getAttribute('font-size') ?? 10) * 0.6) / 2;
    if (middle - half < end + 6) label.remove();
    else end = middle + half;
  }
}

/** 엔진은 200자가 넘는 글꼴 목록을 통째로 버리고 제 글꼴로 잰다. 재는 데는 앞의 것들이면 된다 — 그리는 데는 전체를 쓴다. */
function shortened(families: string): string {
  const kept: string[] = [];
  let length = 0;
  for (const family of families.split(',')) {
    length += family.length + 1;
    if (length > 180) break;
    kept.push(family);
  }
  return kept.join(',');
}

/** 제목을 적지 않은 도식의 이름 — 안에 적힌 글자들. 그림은 낭독기에 한 장이라 이것이 없으면 아무 내용도 들리지 않는다. */
function nameOf(svg: SVGSVGElement, type: string): string {
  const words = [...svg.querySelectorAll('text')].map((text) => text.textContent?.trim()).filter(Boolean).join(', ');
  const shown = words.length > 300 ? `${words.slice(0, 300)}…` : words;
  return `${messages.text('diagram')} (${type}): ${shown}`;
}

declare global {
  interface HTMLElementTagNameMap {
    'u-mermaid-block': UMermaidBlock;
  }
}
