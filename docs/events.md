# Events

All custom events bubble and are composed (cross shadow DOM boundary) unless noted otherwise.

---

## Component Events

### `u-prompt`

| Event | Type | Detail | Description |
|-------|------|--------|-------------|
| `send` | `CustomEvent` | `SendEventDetail` | Fired when the user presses Enter (without Shift) or clicks the send button. Only fires if `value` or `files` is non-empty |
| `stop` | `CustomEvent` | `StopEventDetail` | Fired when the send button is clicked while `loading` is `true`. `u-thread` fires it too, from the stop button of a running answer |
| `retry` | `CustomEvent` | `RetryEventDetail` | `u-thread`: ask the question of `turnId` again |
| `reopen` | `CustomEvent` | — | `u-thread`: open the conversation again after it could not be opened |
| `remove` | `RemoveEvent` | `RemoveEventDetail` | Fired when an attached file's remove button is clicked inside the prompt |

### Answers

| Event | Type | Detail | Description |
|-------|------|--------|-------------|
| `compose` | `ComposeEvent` | `ComposeEventDetail` | `u-thread`, `u-data-answer`, `u-form-block`: text to put into the input. Not sent, so it can be corrected first |
| `rate` | `RateEvent` | `RateEventDetail` | `u-thread` (with `turnId`), `u-answer-rating`: rated, or taken back (`rating: null`) |
| `answer` | `AnswerEvent` | `AnswerEventDetail` | `u-thread` (with `turnId`), `u-ask-block`: chosen or written. Empty `keys` is words only, never a permission |
| `reference-select` | `ReferenceSelectEvent` | `ReferenceSelectEventDetail` | `u-ref-tag` without `href`: pressed. `index` is the place in `refs` |

### Conversations

| Event | Type | Detail | Description |
|-------|------|--------|-------------|
| `conversation-change` | `CustomEvent` | `ConversationChangeEventDetail` | `u-conversation`: another conversation is open. No `id` for a new one |
| `conversation-select`, `conversation-remove` | `CustomEvent` | `ConversationEventDetail` | `u-conversation-list`: chosen, or its deletion confirmed |
| `conversation-rename` | `CustomEvent` | `ConversationRenameEventDetail` | `u-conversation-list`: a new name |
| `conversation-search` | `CustomEvent` | `ConversationSearchEventDetail` | `u-conversation-list`: the words to find, once typing rests |
| `conversation-create`, `conversation-more`, `conversation-reload` | `CustomEvent` | — | `u-conversation-list`: new, older ones, read again |

### `u-file-block`

| Event | Type | Detail | Description |
|-------|------|--------|-------------|
| `remove` | `RemoveEvent` | `RemoveEventDetail` | Fired when the remove button is clicked. If the event is not `preventDefault()`ed, the element removes itself from the DOM |

---

## Event Type Declarations

All events are declared in `src/events/` and augment `HTMLElementEventMap` for TypeScript support.

### `SendEvent`

```ts
// src/events/SendEvent.ts
export interface SendEventDetail {
  value: string;
  files?: FileBlockItem[];
  /** What the text calls, when the prompt has `pickers`. */
  picks?: PromptPick[];
}
export type SendEvent = CustomEvent<SendEventDetail>;

declare global {
  interface HTMLElementEventMap { 'send': SendEvent; }
}
```

### `StopEvent`

```ts
// src/events/StopEvent.ts
export interface StopEventDetail {}
export type StopEvent = CustomEvent<StopEventDetail>;

declare global {
  interface HTMLElementEventMap { 'stop': StopEvent; }
}
```

---

## Listening in TypeScript

Because the events are declared in `HTMLElementEventMap`, TypeScript infers the correct `detail` type:

```ts
import '@iyulab/chat-components'; // registers event map declarations

const prompt = document.querySelector('u-prompt')!;

// Fully typed
prompt.addEventListener('send', (e) => { console.log(e.detail.value); });
prompt.addEventListener('stop', () => { /* stop generating */ });
```

---

## Firing Events (Component Authors)

Components use the `fire()` helper from `UElement`:

```ts
// Fires a composed, bubbling CustomEvent
this.fire<SendEventDetail>('send', { detail: { value } });
```
