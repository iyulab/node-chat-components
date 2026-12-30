# u-ask-block

```ts
import '@iyulab/chat-components/dist/components/blocks/UAskBlock.js';
```

**Tag:** `u-ask-block`

Asks a person: whether a tool may run (an approval) or which way to go (a question). Both have the same shape, and only your
app knows what a choice means. [`u-thread`](./thread.md) draws an `ask` part with it; it can also be used alone.

```ts
block.ask = {
  type: 'ask', id: 'mail-1', prompt: 'Send the mail?', state: 'open',
  detail: { to: 'the stock team', attach: 'stock.xlsx' },
  choices: [{ key: 'once', label: 'Allow once' }, { key: 'no', label: 'Refuse', tone: 'danger' }],
};
block.addEventListener('answer', async ({ detail: { keys, text } }) => {
  block.ask = { ...block.ask, state: 'sending', answer: { keys, text } };
  await send(keys, text);
  block.ask = { ...block.ask, state: 'answered' };   // once your server has accepted it
});
```

- **It never answers by itself.** No choice is recommended, no time runs out, and it does not take the focus when it appears.
- **An empty `keys` is not a permission.** With `freeText`, a person can send only words. Allow something only when its own
  key is there.
- `detail` is shown whole, as text. Characters that are invisible or turn the reading direction are written out
  (`[U+202E]`), so what is allowed is what is read.
- One choice answers at once. `multiple` and `freeText` have a send button; Enter does not send.
- Assistive technology hears the question once and the acceptance once.

## Properties

| Property | Type | Default | Reflect | Description |
|----------|------|---------|---------|-------------|
| `ask` | `AskPart` | `undefined` | — | The question, below |

### AskPart

| Field | Description |
|-------|-------------|
| `id`, `prompt` | Which question, and its words |
| `description` | One line on what a yes opens, read together with the question |
| `detail` | What the answer is about: the command, the mail |
| `choices` | `{ key, label, tone?: 'danger', instant?: boolean }[]`. With `multiple`, an `instant` one is a button that answers alone — «Skip», which is not the same as an empty answer |
| `multiple` | Several can be chosen |
| `freeText` | Words can be sent, alone or with a choice |
| `state` | `open`; `sending` (chosen, not accepted yet); `answered`; `closed` (ended without an answer) |
| `answer` | `{ keys, text? }` — shown while `sending` and `answered` |
| `note` | A line to add after it is settled |
| `error` | Why the answer could not be sent. Shown while `open` |

## Methods

| Method | Description |
|--------|-------------|
| `focusChoice(key)` | Puts the focus on a choice. The element never does so itself; an app that starts a dangerous question at «Refuse» calls it |

## Events

| Event | Detail | Description |
|-------|--------|-------------|
| `answer` | `{ askId: string, keys: string[], text?: string }` | Chosen or written. The element does not change `ask` itself |

## CSS Parts

| Part | Description |
|------|-------------|
| `base` | The box |
| `prompt` | The question |
| `description` | What a yes opens |
| `detail` | What the answer is about |
| `choices` | The choices |

## CSS Custom Properties

| Name | Description |
|------|-------------|
| `--ask-block-max-height` | Height at which `detail` scrolls (default `240px`) |
