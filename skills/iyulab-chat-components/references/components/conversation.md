# u-conversation

```ts
import '@iyulab/chat-components/dist/components/conversation/UConversation.js';
```

**Tag:** `u-conversation`

A whole conversation screen: the list, the thread and the input, connected. Give it a
[`ConversationSource`](../utilities/conversation-controller.md#conversationsource) and a height.

```html
<u-conversation style="height: 100%"></u-conversation>
```

```ts
import { iyuConversations } from '@iyulab/chat-components/sources/iyu-conversations';

const chat = document.querySelector('u-conversation')!;
chat.source = iyuConversations();
chat.examples = [{ question: 'Sales by customer last month', note: 'Sales' }];
chat.conversationId = idFromTheAddress();
chat.addEventListener('conversation-change', (e) => putInTheAddress(e.detail.id));
```

- **What the source cannot do is not on the screen.** Without `list` there is no list, without `rate` no rating, without
  `rename` or `remove` no such menu item.
- **Load the token sheet** (`@iyulab/components/styles/tokens.css`) or call `Theme.init()` once in the app.
- It fits the place it is put in, not the window. Under 760px the list becomes a cover opened from the header.
- What was being written stays with its conversation until the element is gone.
- To put the parts together yourself, use [`u-thread`](./thread.md), [`u-conversation-list`](./conversation-list.md),
  [`u-prompt`](./prompt.md) and the two controllers.

## Properties

| Property | Type | Default | Reflect | Description |
|----------|------|---------|---------|-------------|
| `source` | `ConversationSource` | `undefined` | — | Where conversations come from. Keep the same object between renders; a new one starts over |
| `conversationId` | `string` | `undefined` | — | The open conversation. Without it, a new one |
| `placeholder` | `string` | `undefined` | — | Of the input |
| `greeting` | `string` | `undefined` | — | Heading of an empty conversation |
| `greetingNote` | `string` | `undefined` | — | The line under it |
| `examples` | `readonly ConversationExample[]` | `[]` | — | `{ question, note? }`. Pressing one fills the input and does not send |
| `stageLabels` | `Readonly<Record<string, StageLabel>>` | `{}` | — | As in `u-thread` |
| `rateReasons` | `readonly string[]` | `[]` | — | As in `u-thread` |
| `renderPart` | `(part: DataPart \| AskPart, turn: Turn) => unknown` | `undefined` | — | As in `u-thread` |
| `renderAfter` | `(turn: Turn) => unknown` | `undefined` | — | As in `u-thread` |
| `renderRunning` | `(turn: Turn) => unknown` | `undefined` | — | As in `u-thread` |
| `renderQuestion` | `(turn: Turn) => unknown` | `undefined` | — | As in `u-thread` |
| `retryable` | `boolean \| ((turn: Turn) => boolean)` | `true` | — | As in `u-thread` |
| `pickers` | `PromptPicker[]` | `undefined` | — | As in `u-prompt` |

## Methods

| Method | Description |
|--------|-------------|
| `create()` | Starts a new conversation |
| `compose(text)` | Puts text into the input, after what is being written there, with the focus. Text put there before and not changed since is replaced. Does not send |

## Events

| Event | Detail | Description |
|-------|--------|-------------|
| `conversation-change` | `{ id?: string }` | Another conversation is open. A new one has no `id` until its first question. Not fired when you set `conversationId` |

The events of the parts inside (`rate`, `answer`, `conversation-select` …) also pass through; they are already handled.

## Slots

| Slot | Description |
|------|-------------|
| `empty` | Instead of the greeting and the examples |
| `actions` | End of the header |
| `list-top` | Under the heading of the list |
| `prompt-actions` | Start of the row under the text of the input |
| `footnote` | A line under the input |

## CSS Parts

| Part | Description |
|------|-------------|
| `header` | The title row |
| `list` | `u-conversation-list` |
| `thread` | `u-thread` |
| `prompt` | `u-prompt` |

## CSS Custom Properties

| Name | Description |
|------|-------------|
| `--conversation-list-width` | Width of the list (default `300px`) |
