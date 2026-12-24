import type { ReactiveController, ReactiveControllerHost } from 'lit';
import { messages } from './messages.js';

/** 이만큼 지나야 흐른 시간을 보인다(초). 짧은 일에 숫자를 붙이지 않는다. */
const SHOWN_AFTER = 10;
/** 이만큼 지나면 «아직 하는 중» 이라고 말한다(초). */
const STILL_AFTER = 60;

/** `45초` · `2분 05초`. */
export function duration(seconds: number): string {
  const s = Math.floor(seconds);
  if (s < 60) return messages.text('durationSeconds', { s });
  return messages.text('durationMinutes', { m: Math.floor(s / 60), s: String(s % 60).padStart(2, '0') });
}

/** 걸린 시간 — 두 때를 다 알고 1초가 넘을 때만 글이 있다. */
export function took(startedAt?: number, endedAt?: number): string {
  if (startedAt === undefined || endedAt === undefined || endedAt - startedAt < 1000) return '';
  return duration((endedAt - startedAt) / 1000);
}

/** 하는 중인 일의 흐른 시간. 하는 중일 때만 1초마다 호스트를 다시 그린다. */
export class Elapsed implements ReactiveController {
  private key?: string;
  private since = 0;
  private timer?: ReturnType<typeof setInterval>;

  constructor(private readonly host: ReactiveControllerHost) {
    host.addController(this);
  }

  /** 하는 중인 일(`key`)을 알린다 — 없으면 멈춘다. 시작한 때를 모르면 처음 본 때부터 센다. */
  watch(key: string | undefined, startedAt?: number): void {
    if (key !== this.key) this.since = Date.now();
    this.key = key;
    if (startedAt !== undefined) this.since = startedAt;
    if (key === undefined) this.stop();
    else this.start();
  }

  get text(): string {
    if (this.key === undefined) return '';
    const seconds = Math.floor((Date.now() - this.since) / 1000);
    if (seconds < SHOWN_AFTER) return '';
    return seconds < STILL_AFTER ? duration(seconds) : messages.text('stillWorking', { time: duration(seconds) });
  }

  hostConnected(): void {
    if (this.key !== undefined) this.start();
  }

  hostDisconnected(): void {
    this.stop();
  }

  private start(): void {
    this.timer ??= setInterval(() => this.host.requestUpdate(), 1000);
  }

  private stop(): void {
    clearInterval(this.timer);
    this.timer = undefined;
  }
}
