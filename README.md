# @iyulab/chat-components

Web component library for building LLM chat interfaces — works in any framework or vanilla HTML.

[![npm](https://img.shields.io/npm/v/@iyulab/chat-components)](https://www.npmjs.com/package/@iyulab/chat-components)
[![license](https://img.shields.io/npm/l/@iyulab/chat-components)](./LICENSE)

---

## Installation

```bash
npm install @iyulab/chat-components
```

---

## Quick Start

```ts
import '@iyulab/components/styles/tokens.css';   // colours, borders and type — or `Theme.init()`, see below
import '@iyulab/chat-components';
```

One of the two is needed: without the token sheet, borders and backgrounds are missing and the text of an answer has another
font than the rest. `Theme.init()` from `@iyulab/components/utilities/theme` puts the sheet in at run time and follows light and
dark.

```html
<u-message>
  <u-marked-block value="# Hello&#10;&#10;This is **markdown**."></u-marked-block>
</u-message>

<u-prompt placeholder="Type a message..."></u-prompt>
```

```ts
const prompt = document.querySelector('u-prompt');

prompt.addEventListener('send', () => {
  console.log('value:', prompt.value);
  console.log('files:', prompt.files);
});
```

> For a complete setup guide, see **[docs/getting-started.md](./docs/getting-started.md)**.

---

## Skills Usage

Skills for LLM coding agents (Claude Code, GitHub Copilot, Cursor, etc.).

```bash
# Install from GitHub
npx skills add iyulab/node-chat-components

# Reference locally after package install
npx skills add ./node_modules/@iyulab/chat-components
```

---

## Components

### Message & Input

| Tag | Description |
|-----|-------------|
| `u-conversation` | A whole conversation screen: list, thread and input over one source |
| `u-conversation-list` | Earlier conversations by day — find, rename, delete, older ones |
| `u-thread` | Questions and answers in order. Follows a growing answer, stages, stop, ask again, empty/opening/failed states |
| `u-message` | Chat message wrapper. Slot-based block layout, loading animation, bubble/default styles |
| `u-prompt` | Chat input. Auto-resize textarea, file attachment preview, integrated send/stop button, `@`/`/` lists that open while writing |

### Answers with evidence

| Tag | Description |
|-----|-------------|
| `u-data-answer` | An answer from data: text with its values marked, the table, the period, totals, what to ask next |
| `u-document-answer` | An answer from documents: `[n]` in the text leads to the passage |
| `u-answer-rating` | Good or bad, and why |

### Content Blocks

| Tag | Description |
|-----|-------------|
| `u-marked-block` | Markdown renderer — KaTeX, code highlighting, citation injection, block-json handling |
| `u-code-block` | Syntax-highlighted code block (Highlight.js) with language label and copy button |
| `u-text-block` | Plain text display or editable textarea |
| `u-file-block` | File card — type-based preview (image/video) or icon, click-to-open overlay, download, remove |
| `u-tool-group` | The tool calls and thoughts between two texts as one line; failures stay visible |
| `u-tool-block` | One tool call — state, time, input and output |
| `u-reasoning-block` | A model's reasoning, collapsed to one line |
| `u-ask-block` | Asks a person: an approval or a question; never answers by itself |
| `u-ref-block` | Reference source group — collapse/expand, card grid |
| `u-table-block` | Table — column sort, search, CSV/XLS download |

### Action Buttons

| Tag | Description |
|-----|-------------|
| `u-copy-button` | Copies text to clipboard; icon confirms copy |

---

## Extras System

Chart/images/map/video are optional and not part of the core import — bring them in via `@iyulab/chat-components/extra`:

```ts
import '@iyulab/chat-components/extra';
import { prompt as extraInstructions } from '@iyulab/chat-components/extra';

const systemPrompt = `You are a helpful assistant.\n\n${extraInstructions}`;

// block-json blocks inside markdown are rendered automatically
markedBlock.value = llmResponse;
```

A `mermaid` fence is drawn as a diagram with nothing to turn on.

Other diagrams (`declart` fence), charts (`u-widget`), engineering figures (`u-scene`) and forms (`formdown`) are drawn by engines your app
installs, one entry each:

```ts
import '@iyulab/chat-components/blocks/diagram'; // npm install @iyulab/declart-web
import '@iyulab/chat-components/blocks/widget';  // npm install @iyulab/u-widgets echarts
import '@iyulab/chat-components/blocks/scene';   // npm install @iyulab/u-scene
import '@iyulab/chat-components/blocks/form';    // npm install @formdown/core @formdown/ui
```

> - Extras system details: **[docs/extras-system.md](./docs/extras-system.md)**

---

## Events

| Event | Source | Detail | Description |
|-------|--------|--------|-------------|
| `send` | `u-prompt` | — | Send button clicked or Enter pressed |
| `stop` | `u-prompt` | — | Stop button clicked while loading |
| `compose` | `u-thread`, `u-data-answer`, `u-form-block` | — | Text to put into the input |
| `rate` | `u-thread`, `u-answer-rating` | — | An answer was rated |
| `answer` | `u-thread`, `u-ask-block` | — | A question to the person was answered |
| `conversation-change` | `u-conversation` | — | Another conversation is open |
| `reference-select` | `u-ref-tag` | — | A citation without an address was pressed |
| `remove` | `u-file-block` | — | Remove button clicked |

---

## Type size

Message text, the prompt input and code take their font from the type tokens — `--u-font-base`, `--u-font-mono`,
`--u-text-body-size` and `--u-text-body-leading` (without a token sheet they fall back to the sheet's own values, 14px and line height 1.6). A theme that
sets them reaches the chat as it reaches the rest of the app; to size one chat panel differently, set the token on it:

```css
.chat-panel { --u-text-body-size: 15px; }
```

Everything inside a block is sized in `em` from that text, so it scales with it. Secondary text — table toolbars, code-block headers, file metadata, citation badges,
captions — is smaller than the surrounding text. A host with a minimum type size sets one property and no block
text goes below it:

```css
.chat-panel { --chat-min-font-size: 12px; }
```

It is unset by default (no floor). It applies to text, not to icon sizes, and reaches blocks inside `u-marked-block`
by inheritance. `u-table-block` also exposes its two sizes — see its reference.

---

## Accessibility

The baseline is **WCAG 2.2**. The table lists what this package **measures in tests** — it is not a
conformance claim for the success criteria it does not list.

| Success criterion | Guarantee | Measured by |
|---|---|---|
| SC 2.5.8 Target Size (Minimum) | Every pointer target inside the registered blocks (`.` and `./extra` entries) is at least 24×24 CSS px or meets the spacing exception (24px between centers), and is actually hit at that position | `tests/browser/target-size.browser.test.ts` (real Chromium) |
| SC 2.1.1 Keyboard (pointer-cursor check) | Nothing a block renders shows a pointer cursor without being an interactive element — table sort headers, image thumbnails and previewable file cards are buttons | `tests/browser/target-size.browser.test.ts` · `tests/browser/table-block-sort-keyboard.browser.test.ts` |
| SC 3.2.5 Change on Request (new tabs) | Links that open a new tab — `u-ref-tag`, `u-ref-card`, the `u-map-block` caption — end their accessible name with a localized "(opens in a new tab)" | `tests/browser/new-tab-link-name.browser.test.ts` |

`u-ref-tag` uses the SC's **inline exception** — it is a citation badge set inside a sentence, where
growing it to 24px would push the line height. It is still measured and reported.

Color contrast comes from the `@iyulab/components` tokens this package renders with — see that
package's Accessibility section.

For **KWCAG 2.2** (the Korean web accessibility standard), the `@iyulab/components` README has a table of all 33 check items — which are guaranteed by a test across the sibling packages, which are shared with the app, and which do not apply: [KWCAG 2.2 대응표](https://github.com/iyulab/node-components#kwcag-22-대응표).

## Documentation

| File | Description |
|------|-------------|
| [docs/getting-started.md](./docs/getting-started.md) | Installation, basic chat UI, streaming, history rendering |
| [docs/architecture.md](./docs/architecture.md) | Package structure, class hierarchy, rendering pipeline |
| [docs/block-system.md](./docs/block-system.md) | Block components and `BlockItem` types in depth |
| [docs/extras-system.md](./docs/extras-system.md) | Extras system setup and custom extras |
| [docs/events.md](./docs/events.md) | Full event reference |
| [docs/security.md](./docs/security.md) | What each input is trusted to contain, requests the components make, and your application's part |

---

## License

MIT © iyulab
