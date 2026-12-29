# u-thread

```ts
import '@iyulab/chat-components/dist/components/thread/UThread.js';
```

**Tag:** `u-thread`

Questions and answers, one after another. It calls no server: it takes `turns` and reports what was pressed. With a server
behind it, use it together with [`ConversationController`](../utilities/conversation-controller.md); an app that runs its
own loop can use it alone.

```html
<u-thread style="height: 100%"></u-thread>
```

```ts
thread.turns = turns;                       // Turn[] — oldest first
thread.stageLabels = { search: 'Searching the records', write: 'Writing the answer', run: (n) => (n ? `${n} rows` : 'Running') };
```

- It scrolls itself, so **give it a height**.
- It follows a growing answer while the reader is at the end. A reader who scrolled up is left alone and gets a button back
  to the end. A new question is always shown.
- Only a turn that changed is drawn again. Replace a turn with a new object instead of changing it — `applyTurnEvent` does.
- An answer is drawn in the order it came: text (`u-marked-block`), tools and reasoning (`u-tool-group`), structured
  answers, questions to the person ([`u-ask-block`](./ask-block.md)), and whatever `renderPart` returns. The question is drawn as text.
- A `data` part of kind `data-query` is drawn by [`u-data-answer`](./data-answer.md) and `document-query` by
  [`u-document-answer`](./document-answer.md), each together with the text right before it.
- A stopped answer, a cut connection and a failure look different. The last two offer to ask again.
- Assistive technology hears each stage and the end of an answer, not the growing text.

---

## Properties

| Property | Type | Default | Reflect | Description |
|----------|------|---------|---------|-------------|
| `turns` | `readonly Turn[]` | `[]` | — | Questions and answers, oldest first — see [turn-events](../utilities/turn-events.md) |
| `loading` | `boolean` | `false` | ✓ | The conversation is being opened: a skeleton is shown |
| `error` | `string` | `undefined` | — | Why it could not be opened. Shown instead of the turns, also when empty |
| `stageLabels` | `Readonly<Record<string, StageLabel>>` | `{}` | — | Stage name → words for a person: a string, with the stage's `detail` shown after it, or `(detail?: string) => string`, which writes all of the words. A name not in it is shown as it is |
| `renderPart` | `(part: DataPart \| AskPart, turn: Turn) => unknown` | `undefined` | — | Draws structured parts and questions (a Lit template or a node). For a part for which it returns nothing, the thread draws the kinds it knows and leaves out the rest |
| `renderAfter` | `(turn: Turn) => unknown` | `undefined` | — | Draws more under a finished answer, such as the statement that ran, for an operator |
| `renderRunning` | `(turn: Turn) => unknown` | `undefined` | — | Draws at the foot of a turn that is being answered: how long it has been quiet, and why. Gone when the turn ends |
| `renderQuestion` | `(turn: Turn) => unknown` | `undefined` | — | Draws what stands in the question's bubble, such as «Summary · report.pdf» for a task from a menu. Returns nothing: the words of the question |
| `retryable` | `boolean \| ((turn: Turn) => boolean)` | `true` | — | Which turns offer to ask again. Where asking again does the work again, pick them: `(t) => t.state === 'failed'`; for a conversation that is only read, `false` |
| `rateable` | `boolean` | `false` | — | Shows [`u-answer-rating`](./answer-rating.md) under each answer. Turn it on when you handle `rate` |
| `rateReasons` | `readonly string[]` | `[]` | — | Reasons to choose from after a bad rating |

Keep the same functions between renders; a new one draws every turn again.

```ts
thread.renderPart = (part) =>
  part.type === 'data' && part.kind === 'table' ? html`<x-result-table .data=${part.data}></x-result-table>` : undefined;
```

## Methods

| Method | Description |
|--------|-------------|
| `focus()` | Puts the focus on the scrolling part, to read with the arrow keys |
| `scrollToLatest()` | Goes to the end and follows the answer again |

## Events

| Event | Detail | Description |
|-------|--------|-------------|
| `retry` | `{ turnId: string }` | Ask again was pressed |
| `stop` | `{}` | Stop was pressed while answering |
| `compose` | `{ text: string }` | Text to put into the input: something to ask next, a question to add a period to, or the question as it was read, to correct |
| `rate` | `{ turnId: string, rating: TurnRating \| null }` | An answer was rated, or the rating taken back |
| `answer` | `{ turnId: string, askId: string, keys: string[], text?: string }` | A question of the answer was answered — see [`u-ask-block`](./ask-block.md) |
| `reopen` | — | Open again was pressed on a conversation that could not be opened |

## Slots

| Slot | Description |
|------|-------------|
| `empty` | Shown when there is no turn: a greeting, example questions |

## CSS Parts

| Part | Description |
|------|-------------|
| `turn` | One question and its answer |
| `question` | The question |
| `answer` | The answer |
| `notice` | The line about a stopped, cut or failed answer, or a conversation that did not open |
| `latest` | The button back to the end |

## CSS Custom Properties

| Name | Description |
|------|-------------|
| `--thread-max-width` | Width of the column (default `920px`) |
| `--thread-end-space` | Room under the last answer (default `40px`, `24px` in a narrow place). Widen it when something floats over the end |
