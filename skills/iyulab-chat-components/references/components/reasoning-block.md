# u-reasoning-block

```ts
import '@iyulab/chat-components/dist/components/blocks/UReasoningBlock.js';
```

**Tag:** `u-reasoning-block`

A model's reasoning as one line. Press it to read the text; while it is being written the view follows the end, until the
reader scrolls up. The text is drawn as it came, without markdown. Without text it is drawn only while running.

```html
<u-reasoning-block .value=${text} state="running"></u-reasoning-block>
```

---

## Properties

| Property | Type | Default | Reflect | Description |
|----------|------|---------|---------|-------------|
| `value` | `string` | `''` | — | The text |
| `state` | `'running' \| 'done' \| 'stopped'` | `'running'` | ✓ | — |
| `startedAt` | `number` | `undefined` | — | Start, epoch ms (`started-at`) |
| `endedAt` | `number` | `undefined` | — | End, epoch ms (`ended-at`). With `startedAt`, the time it took is shown |
| `open` | `boolean` | `false` | ✓ | Whether the text is shown |

## CSS Parts

| Part | Description |
|------|-------------|
| `header` | The line |
| `label` | Its text |
| `body` | The opened text |

## CSS Custom Properties

| Name | Description |
|------|-------------|
| `--reasoning-block-max-height` | Height of the text before it scrolls (default `240px`) |
