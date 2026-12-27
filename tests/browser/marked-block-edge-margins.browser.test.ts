import { describe, it, expect, beforeEach } from 'vitest';
import '../../src/components/blocks/UMarkedBlock.js';
import type { UMarkedBlock } from '../../src/components/blocks/UMarkedBlock.js';

/**
 * 글의 첫 블록 위와 마지막 블록 아래에 여백이 남지 않는다 — 간격은 요소를 놓는 쪽이 정한다.
 *
 * 여백은 호스트 상자를 뚫고 바깥으로 겹쳐 나갈 수 있어 호스트 높이만 재면 보이지 않는다. 겹침을 가두는 상자
 * (`flow-root`)에 넣고 그 상자의 위아래와 실제 블록의 위아래를 잰다.
 */
describe('u-marked-block — 첫 · 끝 블록의 바깥 여백', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  async function render(value: string) {
    const box = document.createElement('div');
    box.style.cssText = 'display: flow-root; width: 400px';
    const el = document.createElement('u-marked-block') as UMarkedBlock;
    el.value = value;
    box.append(el);
    document.body.append(box);
    await el.updateComplete;
    await new Promise((r) => setTimeout(r, 120));
    await el.updateComplete;
    const blocks = Array.from(el.shadowRoot!.children).filter((c) => c.getClientRects().length > 0);
    return { box: box.getBoundingClientRect(), blocks };
  }

  it('그리지 못해 원문으로 보인 블록도 뒤의 글과 떨어진다', async () => {
    const { blocks } = await render('```block-json\n{"tag":"u-none","properties":{}}\n```\n\n뒤의 글');
    const root = document.querySelector('u-marked-block')!.shadowRoot!;
    const source = () => root.querySelector('u-element-block')?.shadowRoot?.querySelector('u-code-block');
    await expect.poll(source, { timeout: 4000 }).toBeTruthy();
    expect(Math.round(blocks.at(-1)!.getBoundingClientRect().top - source()!.getBoundingClientRect().bottom)).toBe(16);
  });

  const FORMS: [name: string, value: string][] = [
    ['문단 하나', '한 줄짜리 글'],
    ['제목으로 시작', '## 제목\n\n본문'],
    ['제목으로 끝', '본문\n\n## 제목'],
    ['목록으로 끝', '본문\n\n- 하나\n- 둘'],
    ['항목 사이가 벌어진 목록으로 끝', '본문\n\n- 하나\n\n- 둘'],
    ['벌어진 목록 안의 벌어진 목록으로 끝', '- 하나\n\n- 둘\n\n  - 안 하나\n\n  - 안 둘'],
    ['인용으로 시작하고 끝', '> 인용\n\n가운데\n\n> 인용'],
    ['코드로 끝', '본문\n\n```js\nlet a = 1;\n```'],
    ['표로 끝', '본문\n\n| 가 | 나 |\n|---|---|\n| 1 | 2 |'],
    ['보이지 않는 링크 정의로 끝', '본문 [링크][a]\n\n[a]: https://example.com'],
    ['글자로 보이는 HTML 로 끝', '본문\n\n<div>글</div>'],
  ];

  it.each(FORMS)('%s — 위아래에 남는 여백이 없다', async (_name, value) => {
    const { box, blocks } = await render(value);
    const first = blocks[0].getBoundingClientRect();
    // 끝 블록 안쪽 끝 문단의 여백도 겹쳐 나간다(벌어진 목록) — 가장 안쪽의 마지막 요소까지 내려가 잰다.
    let last: Element = blocks.at(-1)!;
    while (['UL', 'OL', 'LI'].includes(last.tagName) && last.lastElementChild) last = last.lastElementChild;
    expect({ above: Math.round(first.top - box.top), below: Math.round(box.bottom - last.getBoundingClientRect().bottom) })
      .toEqual({ above: 0, below: 0 });
  });

  it('블록 사이의 간격은 그대로다 — 글자로 보이는 HTML 앞뒤도', async () => {
    const { blocks } = await render('앞 문단\n\n<div>글</div>\n\n뒤 문단');
    expect(blocks.map((b) => b.textContent)).toEqual(['앞 문단', '<div>글</div>', '뒤 문단']);
    const rects = blocks.map((b) => b.getBoundingClientRect());
    expect(rects[1].top - rects[0].bottom).toBeGreaterThan(0);
    expect(rects[2].top - rects[1].bottom).toBeGreaterThan(0);
  });
});
