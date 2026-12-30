# u-ref-tag

```ts
import '@iyulab/chat-components/dist/components/references/URefTag.js';
```

**Tag:** `u-ref-tag`

Inline citation tag inserted within markdown body text. Opens an external link on click and shows source details in a tooltip.

Typically inserted automatically by `u-marked-block` when `refs` data is provided.

```html
<!-- Inline citation -->
<u-ref-tag href="https://example.com">
  [1]
  <div slot="tooltip">Example Domain — source description...</div>
</u-ref-tag>

<!-- No href (local document) -->
<u-ref-tag>
  [2]
  <div slot="tooltip">Internal document title</div>
</u-ref-tag>
```

---

## Slots

| Name | Description |
|------|-------------|
| *(default)* | Citation label text (e.g. `[1]`, `(Smith, 2023)`) |
| `tooltip` | Tooltip content (source details) |

## Properties

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `index` | `number` | `undefined` | Which of the citations in the text this is, from 0. `u-marked-block` sets it |
| `href` | `string` | `undefined` | External link URL. Click is suppressed if not set |

## Events

| Event | Detail | Description |
|-------|--------|--------------|
| `reference-select` | `{ index: number }` | A tag without `href` was pressed (click, Enter, Space): show that source. `index` is the place in `refs` of `u-marked-block`, -1 without one |
| `link-activate` | `LinkActivateEventDetail` | A person activated a link the block rendered (click, middle click, Enter). Cancelable — `preventDefault()` also cancels the navigation. See [Links](../security.md#links) |

## CSS Parts

| Part | Description |
|------|-------------|
| `base` | The tag box (border, padding, background) — drawn here rather than on the host, so a document-wide reset cannot strip it; style the box here |
