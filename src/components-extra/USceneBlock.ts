import { nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';

import { UDrawnElement } from '../components/UDrawnElement.js';
import { LazyModule } from '../utilities/LazyModule.js';
import { messages } from '../utilities/messages.js';
import { registerFenceBlock } from '../utilities/ElementRegistry.js';
import { safeSvg } from '../utilities/safeSvg.js';
import { buildScene, readScene } from '../utilities/sceneSpec.js';
import { styles } from './USceneBlock.styles.js';
import schema from './USceneBlock.schema.js';

// 이 모듈을 import 하면 `u-scene` 펜스가 그림이 된다. 모델에게 알리는 글은 `@iyulab/chat-components/blocks/scene` 이 싣는다.
registerFenceBlock(schema);

/** 그림 엔진 — 첫 장면이 나올 때 불러온다. */
const engine = new LazyModule('could not load @iyulab/u-scene — engineering scenes stay as their source', async () => {
  const [core, engineering] = await Promise.all([import('@iyulab/u-scene'), import('@iyulab/u-scene/engineering')]);
  return { core, engineering };
});

/**
 * 치수가 있는 그림입니다(`u-scene` 펜스) — 각도 · 단면 · 적재 · 곡선. 엔진 `@iyulab/u-scene` 은 처음 나올 때 불러옵니다.
 *
 * 선언은 프리셋 이름(`preset`)과 그 모델입니다. 엔진은 아무것도 계산하지 않고 받은 값과 글자를 그대로 그립니다. 그릴 수 없는
 * 모델은 이유를 콘솔에 적고 원문을 코드로 보여 줍니다. 색은 페이지의 디자인 토큰을 따릅니다.
 */
@customElement('u-scene-block')
export class USceneBlock extends UDrawnElement {
  static styles = [super.styles, styles];

  /** 장면 선언입니다 — `{ preset, …모델 }`. */
  @property({ attribute: false }) scene?: object;

  private drawn?: { scene: object; svg: SVGSVGElement | null };

  render() {
    const { scene } = this;
    if (scene === undefined) return nothing;
    const loaded = this.useEngine(engine);
    if (loaded === 'waiting') return this.renderWaiting();
    if (loaded && this.drawn?.scene !== scene) this.drawn = { scene, svg: draw(loaded, scene) };
    const svg = loaded && this.drawn?.svg;
    if (!svg) return this.renderSource('json', JSON.stringify(scene, null, 2));
    if (!svg.querySelector('title')) svg.setAttribute('aria-label', messages.text('diagram'));
    return this.renderDrawing(svg, Math.round(svg.viewBox.baseVal.width * SCALE));
  }
}

/** 엔진의 글자는 그림 단위로 11 이다 — 본문 옆에서 읽히는 크기로. */
const SCALE = 1.25;

type Engine = NonNullable<ReturnType<typeof engine.use>>;

function draw({ core, engineering }: Engine, source: object): SVGSVGElement | null {
  try {
    const read = readScene(source);
    if ('refused' in read) throw new Error(read.refused);
    const scene = buildScene(engineering, read.preset, read.model);
    if (!scene) throw new Error('there is nothing to draw, or too much to tell apart');
    return safeSvg(core.renderToSvgString(scene));
  } catch (error) {
    console.warn('[@iyulab/chat-components] u-scene-block: the scene was not drawn —', error instanceof Error ? error.message : error);
    return null;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'u-scene-block': USceneBlock;
  }
}
