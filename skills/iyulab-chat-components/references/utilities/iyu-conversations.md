# iyuConversations

```ts
import { iyuConversations } from '@iyulab/chat-components/sources/iyu-conversations';
```

A `ConversationSource` for a server that maps `Iyu.AI.Conversations`. Give it to
[`ConversationController`](./conversation-controller.md); [`u-thread`](../components/thread.md) draws its answers from data
and from documents.

```ts
const chat = new ConversationController(iyuConversations(), (state) => {
  thread.turns = state.turns;
});
thread.rateable = chat.canRate;
```

| Option | Default | Description |
|--------|---------|-------------|
| `baseUrl` | `'/ai/conversations'` | The prefix the server maps |
| `fetch` | the browser's | `(url, init) => Promise<Response>`, to add headers or use your own client |

It lists, searches and deletes conversations, opens them, asks, joins a cut answer again, stops and rates. The server has no
renaming, so [`u-conversation`](../components/conversation.md) shows none. A request the server refuses (4xx) ends the turn as `failed`
with the server's `code` and words; a server that cannot be reached is a cut connection and is tried again. `open`, `stop`
and `rate` throw `ConversationRefusal` (`status`, `code`) for a refusal.
