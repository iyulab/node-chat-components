import type { AskRequest, ConversationSource, ConversationState } from '../types/Conversation.js';
import type { AskAnswer, AskPart, Turn, TurnEvent, TurnRating } from '../types/Turn.js';
import { applyTurnEvent, settleTurn } from './turnEvents.js';

/** 끊긴 답에 다시 잇기까지 기다리는 시간(ms) — 이만큼 해 보고 «끊김» 으로 둔다. 새 사건이 오면 처음부터 다시 센다. */
const RESUME_DELAYS = [500, 2_000, 5_000];
/** `source.stop` 뒤에 마지막 사건을 기다리는 시간(ms). */
const STOP_WAIT = 5_000;

/**
 * 대화 하나를 열고, 묻고, 답을 쌓습니다. 화면을 모릅니다 — 바뀔 때마다 `onChange` 를 부르고, 그릴 것은 `state` 에 있습니다.
 *
 * 한 번에 한 질문만 답합니다. 다른 대화를 열면 받던 흐름을 놓습니다(서버의 답은 멈추지 않습니다). 끊긴 답은 `source.resume`
 * 이 있으면 다시 잇고, 없거나 되풀이해 실패하면 `interrupted` 로 둡니다.
 *
 * @example
 * const chat = new ConversationController(source, () => { thread.turns = chat.state.turns; });
 * prompt.addEventListener('send', (e) => chat.ask(e.detail.value));
 */
export class ConversationController {
  private current: ConversationState = blank();
  /** 받고 있는 흐름 — 놓을 때 끊는다. */
  private running?: { turnId: string; aborter: AbortController; done: Promise<void> };
  private opening?: AbortController;
  /** 마지막으로 보낸 평가 */
  private rating: Promise<unknown> = Promise.resolve();
  /** 보내는 중인 턴에서 원천이 마지막으로 받은 평가 — 받지 않으면 여기로 되돌린다 */
  private readonly accepted = new Map<string, { rating?: TurnRating; sending: number }>();

  constructor(private readonly source: ConversationSource, private readonly onChange: (state: ConversationState) => void = () => {}) {}

  get state(): ConversationState {
    return this.current;
  }

  /** 새 대화를 시작합니다. 원천은 첫 질문이 갈 때까지 부르지 않습니다. */
  create(): void {
    this.release();
    this.update(blank());
  }

  /** 대화를 엽니다. 열지 못하면 `status` 가 `failed` 입니다. */
  async open(id: string): Promise<void> {
    this.release();
    const opening = (this.opening = new AbortController());
    this.update({ id, turns: [], status: 'opening', answering: false });
    try {
      const { title, turns } = await this.source.open(id, opening.signal);
      if (opening.signal.aborted) return;
      this.opening = undefined;
      const stored = turns.at(-1);
      const last = stored && settleTurn(stored);
      const resume = last?.state === 'running' && this.source.resume;
      this.update({
        id, title, status: 'ready', answering: false,
        // 답하는 중으로 저장된 턴에 이을 길이 없으면 끝나지 않는 «답하는 중» 으로 두지 않는다.
        turns: turns.map((t) => (t === stored && resume ? last : settleTurn(t.state === 'running' ? { ...t, state: 'interrupted' } : t))),
      });
      if (last && resume) void this.follow(last.id, (signal) => this.source.resume!(id, last, signal));
    } catch (error) {
      if (opening.signal.aborted) return;
      this.opening = undefined;
      this.update({ id, turns: [], status: 'failed', error, answering: false });
    }
  }

  /** 묻습니다. 답하는 중이거나 대화가 열리지 않았으면 묻지 않고 `false` 를 돌려줍니다. */
  ask(question: string, extra: Pick<AskRequest, 'files' | 'picks'> = {}): boolean {
    if (this.running || this.current.status !== 'ready') return false;
    const turn: Turn = {
      id: newId(), question, ...extra, askedAt: new Date().toISOString(), state: 'running', stages: [], parts: [],
    };
    const request: AskRequest = { conversationId: this.current.id, turnId: turn.id, question, ...extra };
    this.update({ ...this.current, turns: [...this.current.turns, turn] });
    void this.follow(turn.id, (signal) => this.source.ask(request, signal));
    return true;
  }

  /** 그 턴의 질문을 다시 묻습니다. 앞의 답은 남고 새 턴이 이어집니다. */
  retry(turnId: string): boolean {
    const turn = this.current.turns.find((t) => t.id === turnId);
    return !!turn && this.ask(turn.question, { files: turn.files, picks: turn.picks });
  }

  /** 답하기를 멈춥니다. `source.stop` 이 있으면 그것을 부르고 마지막 사건을 잠시 기다립니다. */
  async stop(): Promise<void> {
    const running = this.running;
    if (!running) return;
    if (this.source.stop) {
      const confirmed = this.source.stop(this.current.id, running.turnId).then(() => running.done).catch(() => {});
      await Promise.race([confirmed, running.done, wait(STOP_WAIT)]);
    }
    if (this.running !== running) return;
    this.apply(running.turnId, { type: 'end', state: 'stopped' });
    this.release();
    this.update({ ...this.current, answering: false });
  }

  /** 매길 수 있는가 — 원천에 `rate` 가 있는가. `u-thread` 의 `rateable` 에 넣습니다. */
  get canRate(): boolean {
    return !!this.source.rate;
  }

  /** 답을 매기거나 지웁니다(`null`). 화면은 곧바로 바뀌고, 원천이 받지 않으면 되돌리고 `false` 를 돌려줍니다. */
  async rate(turnId: string, rating: TurnRating | null): Promise<boolean> {
    const before = this.turn(turnId);
    if (!this.source.rate || !before || before.state === 'running') return false;
    const next = rating ?? undefined;
    this.replace(turnId, { ...before, rating: next });
    const id = this.current.id;
    const kept = this.accepted.get(turnId) ?? { rating: before.rating, sending: 0 };
    kept.sending++;
    this.accepted.set(turnId, kept);
    // 앞의 것이 끝난 뒤에 보낸다 — 매기고 곧 까닭을 더하면 둘이 뒤바뀌어 닿을 수 있다.
    const sent = this.rating.then(() => this.source.rate!(id, turnId, rating)).then(() => true, () => false);
    this.rating = sent;
    const accepted = await sent;
    if (accepted) kept.rating = next;
    if (--kept.sending === 0) this.accepted.delete(turnId);
    const now = this.turn(turnId);
    if (!accepted && now && now.rating === next) this.replace(turnId, { ...now, rating: kept.rating });
    return accepted;
  }

  /**
   * 물음에 답합니다. 보내는 동안 물음은 `sending` 이고, 원천이 `ask` 사건으로 알려야 `answered` 가 됩니다. 받지 않으면 다시
   * `open` 으로 돌아가고 `false` 를 돌려줍니다.
   */
  async answer(turnId: string, askId: string, answer: AskAnswer): Promise<boolean> {
    const state = () => this.turn(turnId)?.parts.find((p) => p.type === 'ask' && p.id === askId) as AskPart | undefined;
    if (state()?.state !== 'open') return false;
    const { id } = this.current;
    this.apply(turnId, { type: 'ask', id: askId, state: 'sending', answer });
    try {
      if (!this.source.answer) throw new Error('This source has no `answer`.');
      await this.source.answer(id, turnId, askId, answer);
      return true;
    } catch (error) {
      if (this.current.id === id && state()?.state === 'sending') {
        this.apply(turnId, { type: 'ask', id: askId, state: 'open', error: messageOf(error) });
      }
      return false;
    }
  }

  /** 받던 것을 모두 놓습니다 — 화면이 사라질 때 부릅니다. */
  dispose(): void {
    this.release();
  }

  private release(): void {
    this.opening?.abort();
    this.opening = undefined;
    this.running?.aborter.abort();
    this.running = undefined;
  }

  private update(state: ConversationState): void {
    this.current = state;
    this.onChange(state);
  }

  /** 흐름 하나를 끝까지 받는다. 놓인 뒤에는 아무것도 바꾸지 않는다. */
  private follow(turnId: string, start: (signal: AbortSignal) => AsyncIterable<TurnEvent>): Promise<void> {
    const aborter = new AbortController();
    const { signal } = aborter;
    const conversationId = this.current.id;
    const receive = async (): Promise<void> => {
      let failure: unknown;
      let attempt = 0;
      let next = start;
      while (true) {
        try {
          failure = undefined;
          for await (const event of until(next(signal), signal)) {
            attempt = 0;
            this.apply(turnId, event);
            if (this.turn(turnId)?.state !== 'running') break;
          }
        } catch (error) {
          failure = error;
        }
        if (signal.aborted) return;
        const turn = this.turn(turnId);
        if (turn?.state !== 'running') break;
        if (!this.source.resume || attempt >= RESUME_DELAYS.length) {
          this.apply(turnId, { type: 'end', state: 'interrupted', error: failure === undefined ? undefined : { message: messageOf(failure) } });
          break;
        }
        await wait(RESUME_DELAYS[attempt++], signal);
        if (signal.aborted) return;
        next = (s) => this.source.resume!(conversationId, this.turn(turnId)!, s);
      }
      this.running = undefined;
      this.update({ ...this.current, answering: false });
    };
    // 흐름은 다음 차례에 시작한다 — 그 전에 `running` 이 서 있어야 한다.
    const done = Promise.resolve().then(receive);
    this.running = { turnId, aborter, done };
    this.update({ ...this.current, answering: true });
    return done;
  }

  private turn(id: string): Turn | undefined {
    return this.current.turns.find((t) => t.id === id);
  }

  private apply(turnId: string, event: TurnEvent): void {
    const before = this.turn(turnId);
    // 마지막 턴이 다른 id 로 와도 자리를 잃지 않게 우리 id 를 지킨다.
    if (before) this.replace(turnId, { ...applyTurnEvent(before, event), id: turnId });
  }

  private replace(turnId: string, turn: Turn): void {
    this.update({ ...this.current, turns: this.current.turns.map((t) => (t.id === turnId ? turn : t)) });
  }
}

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

const blank = (): ConversationState => ({ id: newId(), turns: [], status: 'ready', answering: false });

/** `crypto.randomUUID` 는 https 와 localhost 에만 있다 — 사내 http 주소에서도 id 는 만들어져야 한다. */
function newId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = [...b].map((n) => n.toString(16).padStart(2, '0')).join('');
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-');
}

/** `ms` 만큼, 또는 놓일 때까지 기다린다. */
function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal?.aborted) return resolve();
    const timer = setTimeout(finish, ms);
    signal?.addEventListener('abort', finish, { once: true });
    function finish() {
      clearTimeout(timer);
      signal?.removeEventListener('abort', finish);
      resolve();
    }
  });
}

/** 놓이면 곧바로 끝나는 흐름 — 원천이 `signal` 을 보지 않아도 매달리지 않는다. */
async function* until<T>(stream: AsyncIterable<T>, signal: AbortSignal): AsyncGenerator<T> {
  const iterator = stream[Symbol.asyncIterator]();
  let onAbort!: () => void;
  const aborted = new Promise<{ done: true; value: undefined }>((resolve) => {
    onAbort = () => resolve({ done: true, value: undefined });
    signal.addEventListener('abort', onAbort, { once: true });
  });
  try {
    while (!signal.aborted) {
      const result = await Promise.race([iterator.next(), aborted]);
      if (signal.aborted || result.done) return;
      yield result.value;
    }
  } finally {
    signal.removeEventListener('abort', onAbort);
    // 멈춘 원천은 답하지 않을 수 있다 — 기다리지 않고, 끊긴 뒤의 오류는 볼 사람이 없다.
    void Promise.resolve(iterator.return?.()).catch(() => {});
  }
}
