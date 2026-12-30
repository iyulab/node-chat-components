# u-conversation-list

```ts
import '@iyulab/chat-components/dist/components/conversation/UConversationList.js';
```

**Tag:** `u-conversation-list`

Earlier conversations, grouped by day. It calls no server: it takes `items` and reports what was pressed. Use it with
[`ConversationListController`](../utilities/conversation-list-controller.md), or let [`u-conversation`](./conversation.md)
do both. It scrolls itself, so **give it a height**.

## Properties

| Property | Type | Default | Reflect | Description |
|----------|------|---------|---------|-------------|
| `items` | `readonly ConversationSummary[]` | `[]` | — | `{ id, title, updatedAt?, note?, running? }`, the last asked first |
| `current` | `string` | `undefined` | — | `id` of the open one |
| `loading` | `boolean` | `false` | ✓ | The first page is being read: a skeleton is shown |
| `failed` | `boolean` | `false` | ✓ | The list could not be read |
| `more` | `boolean` | `false` | — | There are older ones |
| `loadingMore` | `boolean` | `false` | — | The next page is being read |
| `searchable` | `boolean` | `false` | — | Shows the field to find by title |
| `renamable` | `boolean` | `false` | — | Shows Rename in the menu. Turn it on when you handle `conversation-rename` |
| `removable` | `boolean` | `false` | — | Shows Delete in the menu. Turn it on when you handle `conversation-remove` |
| `refused` | `'more' \| 'rename' \| 'remove'` | `undefined` | — | What was not accepted, said in one line |

## Methods

| Method | Description |
|--------|-------------|
| `focus()` | Puts the focus on the open conversation, or on the list |

## Events

| Event | Detail | Description |
|-------|--------|-------------|
| `conversation-select` | `{ id }` | One was chosen |
| `conversation-create` | — | New conversation was pressed |
| `conversation-search` | `{ search }` | The words to find, once typing rests. Empty for all |
| `conversation-rename` | `{ id, title }` | A new name |
| `conversation-remove` | `{ id }` | Delete was confirmed |
| `conversation-more` | — | The end is near and `more` is set |
| `conversation-reload` | — | Read again was pressed |

## Slots

| Slot | Description |
|------|-------------|
| `top` | Between the heading and the search field |

## CSS Parts

| Part | Description |
|------|-------------|
| `header` | The heading and the new conversation button |
| `item` | One conversation |
| `day` | The name of a day group |
| `notice` | The line about what was not accepted |
