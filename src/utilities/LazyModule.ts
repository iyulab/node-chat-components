/**
 * 처음 쓸 때 불러오는 무거운 라이브러리 하나.
 *
 * 렌더는 동기이므로 `use()` 는 «지금 있으면 그것, 없으면 `undefined`» 를 돌려주고, 없을 때는 불러오기를 시작한 뒤 도착하면
 * `redraw` 를 한 번 부른다. 부르는 쪽은 그동안 라이브러리 없이 그릴 수 있는 것(글자 그대로)을 그린다. 불러오지 못하면 그
 * 모양이 끝까지 남는다 — 그릴 때마다 다시 시도하면 스트림 중의 갱신마다 요청이 나간다.
 *
 * 불러오는 함수를 나중에 `provide()` 로 받을 수도 있다(앱이 켤 때만 싣는 라이브러리). 받기 전에는 `use()` 가 늘 `undefined`
 * 이고 아무도 기다리게 두지 않는다 — 켜지 않는 앱에서 요소마다 다시 그리기 함수를 붙잡아 두지 않으려는 것이다. 그래서
 * 켜는 진입점은 첫 그림보다 먼저 import 돼야 한다(모듈 평가는 Lit 의 첫 갱신보다 앞선다).
 */
export class LazyModule<T> {
  private value?: T;
  private loading?: Promise<T | undefined>;
  private readonly waiting = new Set<() => void>();

  constructor(
    /** 불러오지 못했을 때의 경고에 쓰는 말 — 무엇이 어떻게 보이는가. */
    private readonly fallback: string,
    private importer?: () => Promise<T>,
  ) {}

  /** 불러오는 함수를 준다. 이미 있으면 그대로 둔다(진입점을 두 번 import 해도 한 번만 불러온다). */
  provide(importer: () => Promise<T>): void {
    this.importer ??= importer;
  }

  /** @param redraw 같은 함수는 한 번만 기다린다 — 요소마다 고정된 함수를 넘긴다. */
  use(redraw: () => void): T | undefined {
    if (this.value === undefined && this.importer) {
      this.waiting.add(redraw);
      void this.load();
    }
    return this.value;
  }

  /** 미리 불러온다. 불러오는 함수가 없거나 실패하면 `undefined`(실패는 경고한다). */
  load(): Promise<T | undefined> {
    const importer = this.importer;
    if (!importer) return Promise.resolve(undefined);
    return this.loading ??= importer().then(
      (value) => (this.value = value),
      (error: unknown) => {
        console.warn(`[@iyulab/chat-components] ${this.fallback}`, error);
        return undefined;
      },
    ).finally(() => {
      const waiting = this.value === undefined ? [] : [...this.waiting];
      this.waiting.clear();
      waiting.forEach((redraw) => redraw());
    });
  }
}
