# u-tool-block

```ts
import '@iyulab/chat-components/dist/components/blocks/UToolBlock.js';
```

**Tag:** `u-tool-block`

One tool call as one line. Press it to see the input and the output; the reason of a failure is shown without pressing.
After 10 seconds a running call shows how long it has run, after 60 that it is still working.

Input and output are drawn as text only — a tool's output is untrusted. JSON is laid out, unless that would change a value
(a number too long to hold, `1.50`). The first 4,000 characters are shown, the rest on request.

```html
<u-tool-block label="Search the records" state="done" .input=${{ query: 'vibration' }} .output=${hits}></u-tool-block>
<u-tool-block label="Ask for the price" state="failed" error="The price server did not answer"></u-tool-block>
```

Several calls in a row belong in [`u-tool-group`](./tool-group.md).

---

## Properties

| Property | Type | Default | Reflect | Description |
|----------|------|---------|---------|-------------|
| `name` | `string` | `''` | — | Name of the tool: the key of `registerToolBlock`, and the text when there is no `label` |
| `label` | `string` | `undefined` | — | One line for a person |
| `state` | `'running' \| 'done' \| 'failed' \| 'denied' \| 'stopped'` | `'running'` | ✓ | `denied`: not allowed. `stopped`: the answer ended first |
| `input` | `unknown` | `undefined` | — | What the tool was given |
| `output` | `unknown` | `undefined` | — | What it returned |
| `error` | `string` | `undefined` | — | Why it failed |
| `startedAt` | `number` | `undefined` | — | Start, epoch ms (`started-at`). Without it a running call counts from when it was first drawn |
| `endedAt` | `number` | `undefined` | — | End, epoch ms (`ended-at`). With `startedAt`, the time it took is shown |
| `open` | `boolean` | `false` | ✓ | Whether input and output are shown |

## Drawing a tool's output yourself

```ts
import { registerToolBlock } from '@iyulab/chat-components';

registerToolBlock({ name: 'search_records', tag: 'x-record-hits' });
```

The element takes the output's place and receives `{ name, label, input, output }` in one property — `call`, or the one
named by `property`. It must be a defined custom element; otherwise the output is drawn as text. Do not insert the output
as markup.

## CSS Parts

| Part | Description |
|------|-------------|
| `header` | The line |
| `label` | Its text |
| `error` | Why it failed |
| `body` | The opened area |

## CSS Custom Properties

| Name | Description |
|------|-------------|
| `--tool-block-max-height` | Height of one input or output box before it scrolls (default `240px`) |
