import { describe, expect, it } from 'vitest';
import { readServerEvents } from '../src/utilities/serverEvents.js';

const bytes = (text: string) => new TextEncoder().encode(text);
const respond = (...chunks: Uint8Array[]) => new Response(new ReadableStream({ start(c) { chunks.forEach((x) => c.enqueue(x)); c.close(); } }));
const read = async (response: Response) => { const out = []; for await (const e of readServerEvents(response)) out.push(e); return out; };

describe('readServerEvents', () => {
  it('reads events, skipping keep-alive lines', async () => {
    expect(await read(respond(bytes(':\n\nevent: stage\ndata: {"a":1}\n\ndata: x\ndata: y\n\n'))))
      .toEqual([{ event: 'stage', data: '{"a":1}' }, { event: 'message', data: 'x\ny' }]);
  });

  it('reads the same events however the bytes were cut, letters and line ends included', async () => {
    const all = bytes('event: delta\r\ndata: 매출\r\n\r\nevent: answer\r\ndata: 끝\r\n\r\n');
    for (let at = 1; at < all.length; at++) {
      expect(await read(respond(all.slice(0, at), all.slice(at))), `cut at ${at}`).toEqual([{ event: 'delta', data: '매출' }, { event: 'answer', data: '끝' }]);
    }
  });

  it('drops an event that was cut before its blank line', async () => {
    expect(await read(respond(bytes('data: a\n\nevent: answer\ndata: {"half":')))).toEqual([{ event: 'message', data: 'a' }]);
  });
});
