# u-document-answer

```ts
import '@iyulab/chat-components/dist/components/answer/UDocumentAnswer.js';
```

**Tag:** `u-document-answer`

An answer found in documents. Each `[n]` of the text becomes a mark; pressing it goes to that passage in the list below.
Passages the text does not cite stay in the list, quieter. [`u-thread`](./thread.md) draws it for a `data` part whose
`kind` is `document-query`, together with the text before it.

```ts
answer.text = 'The limit is 120 a night [1].';
answer.data = {
  citations: [{ n: 1, title: 'Travel rules', heading: 'Article 7', content: 'Lodging is paid up to 120 a night.' }],
  cited: [1],
};
```

A number without a passage and a `[n]` in code stay as written. A long passage shows its beginning and a button for the rest.
For your own list, use [`citationsIn`](./marked-block.md#numbered-citations).

## Properties

| Property | Type | Default | Reflect | Description |
|----------|------|---------|---------|-------------|
| `text` | `string` | `''` | — | The text of the answer (markdown) with `[n]` |
| `data` | `DocumentAnswer` | `undefined` | — | `{ outcome?, citations?, cited? }`. `outcome: 'unverified'` shows the text as a warning. Without `cited`, the marks in the text count; with neither, all passages are shown alike and only their number is said |

A citation is `{ n, title, heading?, content, documentId? }`.

## CSS Parts

| Part | Description |
|------|-------------|
| `notice` | The line about a withheld text |
| `passages` | The list of passages |
