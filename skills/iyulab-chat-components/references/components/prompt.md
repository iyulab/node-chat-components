# u-prompt

```ts
import '@iyulab/chat-components/dist/components/prompt/UPrompt.js';
```

**Tag:** `u-prompt`

Chat input component. Combines a text input area, file attachment previews, and an integrated send/stop button.

```html
<!-- Basic usage -->
<u-prompt placeholder="Type a message..."></u-prompt>

<!-- Loading (streaming) state -->
<u-prompt loading></u-prompt>

<!-- Custom actions via slots (there is no built-in attach button) -->
<u-prompt>
  <button slot="left-actions" @click=${openFilePicker}>Attach</button>
</u-prompt>
```

```ts
const prompt = document.querySelector('u-prompt');

// Send event
prompt.addEventListener('send', () => {
  console.log('value:', prompt.value);
  console.log('files:', prompt.files);
});

// Stop event (fired when send button is clicked while loading=true)
prompt.addEventListener('stop', () => {
  console.log('stopped');
});

// Attaching files (no built-in picker — wire up your own <input type="file">)
prompt.files = [
  ...(prompt.files ?? []),
  { type: 'file' as const, name: 'photo.png', size: 12345, mimeType: 'image/png' }
];

// Programmatic submit
prompt.submit();
```

---

## Choosing people and commands while writing

Give one list per opening character. The element does not know what the items are; it reports the keys.

```ts
prompt.pickers = [
  { sign: '@', label: 'People', items: [
    { key: 'user:42', name: 'Mina', note: 'mina@example.com', kind: 'Person', aliases: ['mina42'] },
    { key: 'agent:7', name: 'Scribe', note: 'writes reports', kind: 'Agent', icon: 'robot' },
  ] },
  { sign: '/', label: 'Commands', at: 'start', items: [{ key: 'summary', name: 'summary', note: 'shorten this chat' }] },
];

prompt.addEventListener('send', (e) => {
  const { value, picks } = e.detail;
  // value: 'Ask @Scribe about it'   picks: [{ sign: '@', key: 'agent:7', name: 'Scribe', start: 4, end: 11 }]
});
```

- `at: 'word'` (default) opens at the start of a word — after a space, an opening bracket or a quote, not inside a mail
  address — and says so when nothing matches. `at: 'start'` opens at the very start of the text only, and text that matches
  no item is just text (`/etc/hosts`).
- Search covers `name`, `note` and `aliases`. With an IME the syllable still being composed already matches.
- Choosing puts `sign + name` in the text, without a space after it. `picks` lists what the text calls, in the order it
  stands; `value.slice(start, end)` is the place, sign included. Changing a letter of a chosen name takes it out.
- A name (or alias) typed by hand counts when exactly one item has it. When two share it, nobody is called until one is
  chosen. A name in Latin letters ends where the word ends (`@mina` is not in `@minato`); other letters may follow it
  directly, as Korean particles do.
- Escape closes the list at that place only. Setting `value` from outside forgets earlier choices.
- Item fields: `key`, `name`, `note?`, `kind?`, `aliases?`, and `image?` (URL) or `icon?`/`iconLib?` in front — without one,
  the first letter of the name. All items are drawn, so give a list of people, not a whole directory of thousands.

## Sizing

The prompt does not grow with its value. `minRows`/`maxRows` bound the inner `u-text-block`, and the
text scrolls **inside** that box — so the component stays short no matter how long the value is.
Measured at 600px wide with a 40-line value and `maxRows: 40`, the whole block is 72px tall.

⚠**Its behaviour under a host `max-height` is therefore untested.** A 200px or 120px constraint never
engages, because the natural height is already below both. That is not the same as "it behaves
correctly under a constraint" — it means the question has not been answered. Use `minRows`/`maxRows`
to size this component.

## Slots

| Name | Description |
|------|-------------|
| `header` | Area above the input |
| `left-actions` | Left side of the control bar (e.g. a custom attach button) |
| `right-actions` | Right side of the control bar |
| `footer` | Area below the input |

## Properties

| Property | Type | Default | Reflect | Description |
|----------|------|---------|---------|-------------|
| `loading` | `boolean` | `false` | ✓ | Loading state. Send button becomes a stop button |
| `value` | `string` | `undefined` | — | Text input value |
| `files` | `FileBlockItem[]` | `undefined` | — | Attached file list |
| `placeholder` | `string` | `undefined` | — | Input placeholder text |
| `aria-label` (attribute) | `string` | `undefined` | — | The input's accessible name — passed to the inner textarea, which sits inside two shadow roots. Without it the name is the locale's "Message" (`promptInput`) |
| `pickers` | `PromptPicker[]` | `undefined` | — | Lists that open while writing, one per opening character (see above) |
| `picks` | `PromptPick[]` | — | — | (read-only) What the text calls right now, in the order it stands |
| `sendDisabled` | `boolean` | `false` | — | Attribute `send-disabled`. Holds sending back (button, Enter, `submit()`) while writing goes on — e.g. while a file uploads. Stop still works while `loading` |
| `minRows` | `number` | `1` | — | Minimum textarea rows |
| `maxRows` | `number` | `10` | — | Maximum textarea rows (scrolls beyond) |

## Methods

| Method | Description |
|--------|-------------|
| `submit()` | Programmatically submit. Fires `stop` if loading, otherwise fires `send` (only when value or files present, and not while `sendDisabled`) |
| `focus()` | Move focus to the text. The prompt never takes focus by itself when it appears |
| `insert(text)` | Put text at the caret and focus it, as if typed — `insert('@')` from a button opens that list. A sign that opens at the start of a word gets a space in front when it lands right after one |

## Events

Both `send` and `stop` are dispatched with `bubbles: false, composed: false` — listen directly on the `u-prompt` element, they won't bubble past it.

| Event | Detail | Description |
|-------|--------|-------------|
| `send` | `SendEventDetail` (`{ value, files?, picks? }`) | Fired on Enter or send button click (only when there's a value or files) |
| `stop` | `StopEventDetail` (`{}`) | Fired on send button click, or by `submit()`, while loading. Enter does nothing then |
| `remove` | `RemoveEventDetail` | Fired when an attached file's remove button is clicked |

## CSS Parts

| Part | Description |
|------|-------------|
| `base` | The prompt box (border, padding, background) — style the box here, not on the host |
| `input` | Text input area (`u-text-block`) |
| `files` | File attachment preview area |
| `picker` | The box of the list that opens while writing |
| `picker-option` | One row of that list |
| `control` | Bottom control row (actions + send button) |
| `send-btn` | Send / stop button |

## CSS Custom Properties

| Property | Default | Description |
|----------|---------|-------------|
| `--prompt-picker-max-height` | `min(296px, 46vh)` | Height at which the list starts to scroll |
| `--text-block-mark-background` | a tint of `--u-primary-color` | Ground behind a chosen name |
