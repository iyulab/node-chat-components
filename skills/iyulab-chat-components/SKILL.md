---
name: iyulab-chat-components
description: LLM chat UI component library. Covers all u-* custom elements for building chat interfaces — message rendering, chat input, markdown/code/table/file blocks, reference citations, and the block-json Extra system (chart/images/map/video). Use when working with @iyulab/chat-components package.
license: MIT
metadata:
  author: iyulab
---

# @iyulab/chat-components

Web component library for building LLM chat interfaces, built on [Lit](https://lit.dev/). All components are custom elements (`u-*` tags) that work in any framework or vanilla HTML.

## Quick Start

```bash
npm install @iyulab/chat-components
```

Import all components at once:

```ts
import '@iyulab/components/styles/tokens.css';   // colours, borders and type — or `Theme.init()`, see below
import '@iyulab/chat-components';
```

One of the two is needed: without the token sheet, borders and backgrounds are missing and the text of an answer has another
font than the rest. `Theme.init()` from `@iyulab/components/utilities/theme` puts the sheet in at run time and follows light and
dark.

Import individual components (tree-shakable):

```ts
import '@iyulab/chat-components/dist/components/message/UMessage.js';
import '@iyulab/chat-components/dist/components/prompt/UPrompt.js';
import '@iyulab/chat-components/code-highlighting';   // code colours — the package root brings this itself
```

> For detailed setup and usage patterns, see [./references/usage.md](./references/usage.md).
> Model output is untrusted — see [./references/security.md](./references/security.md) for what each input may contain.

---

## Components

### Message & Input

- [`u-conversation`](./references/components/conversation.md) — A whole screen: list, thread and input over one source
- [`u-conversation-list`](./references/components/conversation-list.md) — Earlier conversations by day: find, rename, delete, older ones
- [`u-thread`](./references/components/thread.md) — Questions and answers in order: follows a growing answer, stages, stop, ask again, empty/opening/failed states
- [`u-message`](./references/components/message.md) — Chat message wrapper. Slot-based block layout, loading animation, bubble/default style variants
- [`u-prompt`](./references/components/prompt.md) — Chat input component. File attachment preview, auto-resize textarea, integrated send/stop button, `@`/`/` lists that open while writing

### Answers with evidence

- [`u-data-answer`](./references/components/data-answer.md) — An answer from data: text, its table, the period, totals, what to ask next
- [`u-document-answer`](./references/components/document-answer.md) — An answer from documents: `[n]` leads to the passage
- [`u-answer-rating`](./references/components/answer-rating.md) — Good or bad, and why

### Content Blocks

- [`u-marked-block`](./references/components/marked-block.md) — Renders markdown to HTML. KaTeX math, code highlighting, citation insertion, `block-json` extra handling
- [`u-code-block`](./references/components/code-block.md) — Highlight.js code block with language label and clipboard copy
- [`u-mermaid-block`](./references/components/mermaid-block.md) — Diagrams from a `mermaid` fence, nothing to turn on
- [`u-text-block`](./references/components/text-block.md) — Plain text display or editable textarea
- [`u-file-block`](./references/components/file-block.md) — File attachment card. Type icon or image/video thumbnail, click-to-preview, remove
- [`u-tool-group`](./references/components/tool-group.md) — Tool calls and reasoning between two texts as one line. Failures stay visible
- [`u-tool-block`](./references/components/tool-block.md) — One tool call: state, elapsed time, input and output. `registerToolBlock` draws a tool's output with your element
- [`u-reasoning-block`](./references/components/reasoning-block.md) — A model's reasoning, collapsed to one line
- [`u-ask-block`](./references/components/ask-block.md) — Asks a person: an approval or a question. Never answers by itself
- [`u-ref-block`](./references/components/ref-block.md) — Reference source group block. Collapse/expand, grid of ref cards
- [`u-table-block`](./references/components/table-block.md) — Markdown table renderer. Column sort, search filter, CSV/XLS download
- [`u-element-block`](./references/components/element-block.md) — Generic dynamic custom-element renderer, used internally to render `block-json` extras

### Reference Components

- [`u-ref-tag`](./references/components/ref-tag.md) — Inline citation tag. Tooltip and external-link icon
- [`u-ref-card`](./references/components/ref-card.md) — Reference source card. web/document type, favicon, tags
- [`u-ref-card-group`](./references/components/ref-card-group.md) — Paginated group of reference cards

### Extra Components (optional, `@iyulab/chat-components/extra`)

Not part of the core entrypoint — see [./references/extra-system.md](./references/extra-system.md) for setup.

- [`u-images-block`](./references/components/images-block.md) — Image gallery (carousel + lightbox)
- [`u-video-block`](./references/components/video-block.md) — YouTube / Vimeo / direct video file player
- [`u-chart-block`](./references/components/chart-block.md) — Chart.js charts (bar, line, pie, etc.)
- [`u-map-block`](./references/components/map-block.md) — OpenStreetMap embed

### Blocks drawn by an engine (optional, one entry each)

- [`u-diagram-block`](./references/components/diagram-block.md) — Diagrams from a `declart` fence (`@iyulab/chat-components/blocks/diagram`)
- [`u-widget-block`](./references/components/widget-block.md) — Charts, figures and states from a `u-widget` fence (`@iyulab/chat-components/blocks/widget`)
- [`u-scene-block`](./references/components/scene-block.md) — Engineering figures to scale from a `u-scene` fence (`@iyulab/chat-components/blocks/scene`)
- [`u-form-block`](./references/components/form-block.md) — A form from a `formdown` fence; the answers go into the input (`@iyulab/chat-components/blocks/form`)

---

## Utilities

- [`ElementPromptBuilder`](./references/utilities/prompt-builder.md) — Build LLM system prompt instructions for `block-json` extras/elements
- [`HtmlBuilder`](./references/utilities/html-builder.md) — Build custom-element HTML strings (used internally by `u-marked-block`)
- [`applyTurnEvent`](./references/utilities/turn-events.md) — Build an answer from a stream of events: text, reasoning, tool calls, questions, data
- [`ConversationController`](./references/utilities/conversation-controller.md) — Open a conversation, ask, resume a cut answer, stop. You supply the source
- [`ConversationListController`](./references/utilities/conversation-list-controller.md) — Read, search, rename and delete conversations
- [`iyuConversations`](./references/utilities/iyu-conversations.md) — A ready source for an `Iyu.AI.Conversations` server
- [`citationsIn`](./references/components/marked-block.md#numbered-citations) — `[n]` in a text to citations
- [`registerCodeLanguage`](./references/components/code-block.md#languages-and-loading) — Add a language to the code blocks

---

## Types

- [`BlockItem`](./references/types.md) — Union type for message content blocks (text, markdown, file, reference)
- [`Turn` / `TurnPart` / `TurnEvent`](./references/utilities/turn-events.md) — One question and its answer as ordered parts, and what a stream adds to it
- [`ConversationSource` / `ConversationState`](./references/utilities/conversation-controller.md) — What a server is connected through, and what there is to draw
- `ReferenceSource` / `ReferenceCitation` — Citation source and inline citation position types
- `ElementSchema` / `JsonSchema` — Schema types for registering `block-json` extras/elements with `ElementPromptBuilder`

---

## Events

| Event | Source | Detail Type | Description |
|-------|--------|-------------|--------------|
| `send` | `u-prompt` | `SendEventDetail` (`{ value, files?, picks? }`) | Send button clicked or Enter pressed. Non-bubbling |
| `stop` | `u-prompt` | `StopEventDetail` (`{}`) | Stop button clicked while loading. Non-bubbling |
| `compose` | `u-thread`, `u-data-answer`, `u-form-block` | `ComposeEventDetail` (`{ text }`) | Text to put into the input, not sent |
| `rate` | `u-thread`, `u-answer-rating` | `RateEventDetail` (`{ rating, turnId? }`) | An answer was rated, or the rating taken back |
| `answer` | `u-thread`, `u-ask-block` | `AnswerEventDetail` (`{ askId, turnId?, keys, text? }`) | A question to the person was answered |
| `conversation-change` | `u-conversation` | `ConversationChangeEventDetail` (`{ id? }`) | Another conversation is open |
| `reference-select` | `u-ref-tag` | `ReferenceSelectEventDetail` (`{ index }`) | A citation without an address was pressed |
| `remove` | `u-file-block` | `RemoveEventDetail` | Remove button clicked |

## Type size

Block text is sized in `em` and follows the surrounding text; secondary text (toolbars, headers, file metadata,
citation badges, captions) is a smaller ratio of it. `--chat-min-font-size` (unset by default) is a floor for every
block's text — set it on the host or any ancestor, it reaches blocks inside `u-marked-block` by inheritance. Icon
sizes are not floored.

```css
.chat-panel { --chat-min-font-size: 12px; }
```

## Machine-readable reference

The element surface is also published as a Custom Elements Manifest: the file named by the `customElements` field of this package's `package.json` (`dist/custom-elements.json`). It lists every element's attributes, properties, events (with the type of their `detail`), slots, CSS parts and CSS custom properties, generated from the source at build time. Read it instead of parsing the source when you need the exact surface of an element.
