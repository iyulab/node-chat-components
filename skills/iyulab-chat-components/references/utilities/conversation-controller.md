# ConversationController

```ts
import { ConversationController } from '@iyulab/chat-components';
import type { ConversationSource, ConversationState, AskRequest } from '@iyulab/chat-components';
```

Opens a conversation, asks, and builds the answers from a stream. It draws nothing and assumes no wire format: you give it
a source, it gives you a state. [`u-conversation`](../components/conversation.md) is this wiring done, with a list and an
input.

```ts
const source: ConversationSource = {
  open: (id, signal) => fetch(`/api/chats/${id}`, { signal }).then((r) => r.json()),
  async *ask({ conversationId, turnId, question }, signal) {
    const response = await fetch(`/api/chats/${conversationId}/turns/${turnId}`, { method: 'PUT', body: question, signal });
    for await (const message of readStream(response)) yield toTurnEvent(message);   // yours
  },
};

const chat = new ConversationController(source, (state) => {
  thread.turns = state.turns;
  thread.loading = state.status === 'opening';
  thread.error = state.status === 'failed' ? 'Check the connection.' : undefined;
  prompt.loading = state.answering;
});

prompt.addEventListener('send', (e) => chat.ask(e.detail.value, { picks: e.detail.picks }));
prompt.addEventListener('stop', () => chat.stop());
thread.addEventListener('stop', () => chat.stop());
thread.addEventListener('retry', (e) => chat.retry(e.detail.turnId));
thread.addEventListener('compose', (e) => { prompt.value = e.detail.text; prompt.focus(); });
thread.rateable = chat.canRate;
thread.addEventListener('rate', (e) => chat.rate(e.detail.turnId, e.detail.rating));
thread.addEventListener('answer', ({ detail: { turnId, askId, keys, text } }) => chat.answer(turnId, askId, { keys, text }));
thread.addEventListener('reopen', () => chat.open(chat.state.id));
```

---

## ConversationSource

| Method | Description |
|--------|-------------|
| `open(id, signal)` | Returns `{ title?, turns }` |
| `ask(request, signal)` | Returns an `AsyncIterable<TurnEvent>`. The last event is `turn` or `end`; a stream that ends without one was cut off |
| `resume?(conversationId, turn, signal)` | Joins an answer again. Yield `restart` first to send it from the beginning |
| `stop?(conversationId, turnId)` | Tells the server to stop. Without it, stopping aborts the `signal` of `ask` |
| `rate?(conversationId, turnId, rating)` | Keeps a rating, or clears it (`null`) |
| `answer?(conversationId, turnId, askId, { keys, text? })` | Takes the answer to an `ask`. Say that it was accepted with an `ask` event (`state: 'answered'`) |
| `list?({ search?, cursor?, loaded }, signal)` | Returns `{ items, cursor? }`, the last asked first. A `cursor` means there are more. `loaded` is how many are held, for a server that pages by position |
| `rename?(id, title)`, `remove?(id)` | Renames and deletes a conversation |

For an `Iyu.AI.Conversations` server there is a ready source: [`iyuConversations`](./iyu-conversations.md).

The screen makes `turnId`, so a server can answer a question that arrives twice only once.

## Methods

| Method | Description |
|--------|-------------|
| `create()` | A new, empty conversation. The source is not called until the first question |
| `open(id)` | Opens one. What was being received is let go; the server's answer is not stopped |
| `ask(question, { files?, picks? })` | Returns `false` while an answer is running or no conversation is open |
| `retry(turnId)` | Asks that question again as a new turn; the earlier answer stays |
| `stop()` | Stops the answer. With `source.stop`, waits up to 5 seconds for the last event |
| `rate(turnId, rating)` | Shows the rating at once and sends it. Puts it back and resolves to `false` when the source does not take it |
| `answer(turnId, askId, { keys, text? })` | Answers a question. It is `sending` until the source says `answered`, and `open` again with an `error` when the source refuses |
| `canRate` | Whether the source has `rate` |
| `dispose()` | Lets everything go. Call it when the view is removed |

## State

`state` (also given to the callback) is a new object after every change.

| Field | Type | Description |
|-------|------|-------------|
| `id` | `string` | Of the conversation |
| `title` | `string \| undefined` | From `open` |
| `turns` | `readonly Turn[]` | Oldest first |
| `status` | `'ready' \| 'opening' \| 'failed'` | — |
| `error` | `unknown` | What `open` threw |
| `answering` | `boolean` | Whether an answer is running |

## When the connection is cut

With `resume`, the answer is joined again after 0.5, 2 and 5 seconds; an event that arrives starts the count over. After
that, or without `resume`, the turn becomes `interrupted` with what had arrived. A refusal is not a cut connection: yield
`{ type: 'end', state: 'failed', error: { message } }` for it.
