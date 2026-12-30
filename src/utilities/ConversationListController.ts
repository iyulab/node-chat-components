import type { ConversationListState, ConversationSource, ConversationSummary } from '../types/Conversation.js';

/**
 * 대화의 목록을 읽고, 찾고, 이름을 바꾸고, 지웁니다. 화면을 모릅니다 — 바뀔 때마다 `onChange` 를 부르고, 그릴 것은 `state` 에
 * 있습니다. 원천에 `list` 가 없으면 만들지 않습니다.
 *
 * 이름 바꾸기와 지우기는 화면에 곧바로 보이고, 원천이 받지 않으면 되돌리고 `state.refused` 로 알립니다.
 *
 * @example
 * const list = new ConversationListController(source, (state) => { el.items = state.items; });
 * void list.load();
 */
export class ConversationListController {
  private current: ConversationListState = { items: [], status: 'loading', search: '', more: false, loadingMore: false };
  private cursor?: string;
  private reading?: AbortController;
  /** 지우는 중이거나 지운 것 — 그 사이 읽은 쪽에 들어 있어도 되살아나지 않게. */
  private readonly removed = new Set<string>();

  constructor(private readonly source: ConversationSource, private readonly onChange: (state: ConversationListState) => void = () => {}) {}

  get state(): ConversationListState {
    return this.current;
  }

  /** 이름을 바꿀 수 있는가 */
  get canRename(): boolean {
    return !!this.source.rename;
  }

  /** 지울 수 있는가 */
  get canRemove(): boolean {
    return !!this.source.remove;
  }

  /** 처음부터 읽습니다. `search` 를 주면 그 글로 찾습니다. */
  async load(search = this.current.search): Promise<void> {
    this.update({ items: [], status: 'loading', search, more: false, loadingMore: false, refused: undefined });
    await this.read(0, (items) => items, (error) => ({ status: 'failed', error }));
  }

  /** 첫 쪽을 조용히 다시 읽어 앞에 맞춥니다 — 새 대화의 제목처럼 서버가 정한 것을 받을 때. 읽지 못하면 그대로 둡니다. */
  async refresh(): Promise<void> {
    if (this.current.status !== 'ready' || this.reading) return;
    const { cursor, current: { more } } = this;
    await this.read(0, (items) => {
      const held = this.current.items;
      // 맨 앞의 모르는 것은 방금 물은 것이다 — 서버의 목록에 아직 없어도 앞에 남는다.
      const known = held.findIndex((i) => items.some((n) => n.id === i.id));
      const fresh = held.slice(0, Math.max(known, 0));
      return [...fresh, ...items, ...without(held.slice(fresh.length), items)];
    }, () => ({}));
    // 이어 읽을 자리는 그대로다 — 첫 쪽 뒤의 것은 이미 가졌다.
    this.cursor = cursor;
    if (this.current.more !== more) this.update({ more });
  }

  /** 다음 쪽을 읽습니다. */
  async more(): Promise<void> {
    if (!this.current.more || this.reading) return;
    this.update({ loadingMore: true, refused: undefined });
    await this.read(this.current.items.length, (items) => [...this.current.items, ...without(items, this.current.items)],
      () => ({ loadingMore: false, refused: 'more' }));
  }

  /** 방금 물은 대화를 맨 앞에 둡니다. 없던 것이면 더합니다 — 찾는 중에는 더하지 않습니다. */
  touch(item: ConversationSummary): void {
    const { items, search } = this.current;
    const known = items.find((i) => i.id === item.id);
    if (!known && search) return;
    this.update({ items: [known ? { ...item, title: known.title } : item, ...items.filter((i) => i !== known)] });
  }

  /** 이름을 바꿉니다. */
  async rename(id: string, title: string): Promise<boolean> {
    const before = this.current.items.find((i) => i.id === id);
    const next = title.trim();
    if (!before || !this.source.rename || !next || next === before.title) return false;
    const set = (value: string) => this.current.items.map((i) => (i.id === id ? { ...i, title: value } : i));
    this.update({ items: set(next), refused: undefined });
    try {
      await this.source.rename(id, next);
      return true;
    } catch {
      this.update({ items: set(before.title), refused: 'rename' });
      return false;
    }
  }

  /** 지웁니다. */
  async remove(id: string): Promise<boolean> {
    const at = this.current.items.findIndex((i) => i.id === id);
    if (at < 0 || !this.source.remove) return false;
    const item = this.current.items[at];
    this.removed.add(id);
    this.update({ items: this.current.items.toSpliced(at, 1), refused: undefined });
    try {
      await this.source.remove(id);
      return true;
    } catch {
      this.removed.delete(id);
      if (!this.current.items.some((i) => i.id === id)) {
        this.update({ items: this.current.items.toSpliced(Math.min(at, this.current.items.length), 0, item) });
      }
      this.update({ refused: 'remove' });
      return false;
    }
  }

  /** 읽던 것을 놓습니다 — 화면이 사라질 때 부릅니다. */
  dispose(): void {
    this.reading?.abort();
    this.reading = undefined;
  }

  private async read(
    loaded: number, merge: (items: ConversationSummary[]) => readonly ConversationSummary[],
    failed: (error: unknown) => Partial<ConversationListState>,
  ): Promise<void> {
    this.dispose();
    const reading = (this.reading = new AbortController());
    try {
      const page = await this.source.list!({
        search: this.current.search || undefined, cursor: loaded ? this.cursor : undefined, loaded,
      }, reading.signal);
      if (reading.signal.aborted) return;
      this.reading = undefined;
      this.cursor = page.cursor;
      this.update({
        items: merge(page.items.filter((i) => !this.removed.has(i.id))),
        status: 'ready', error: undefined, more: page.cursor !== undefined, loadingMore: false,
      });
    } catch (error) {
      if (reading.signal.aborted) return;
      this.reading = undefined;
      this.update(failed(error));
    }
  }

  private update(change: Partial<ConversationListState>): void {
    this.current = { ...this.current, ...change };
    this.onChange(this.current);
  }
}

/** `items` 에서 `taken` 에 있는 것을 뺀 것. */
function without(items: readonly ConversationSummary[], taken: readonly ConversationSummary[]): ConversationSummary[] {
  const ids = new Set(taken.map((i) => i.id));
  return items.filter((i) => !ids.has(i.id));
}
