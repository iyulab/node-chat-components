# u-marked-block

```ts
import '@iyulab/chat-components/dist/components/blocks/UMarkedBlock.js';
```

**Tag:** `u-marked-block`

Renders markdown text to HTML. Supports KaTeX math equations, code syntax highlighting, inline citation tag injection, and special handling for `block-json` code fences (the [extra system](../extra-system.md)). Applying an 80ms debounce makes it suitable for LLM streaming.

**Special code fence:**
- `` ```block-json `` → automatically rendered via [`u-element-block`](./element-block.md)
- All other HTML inside markdown is escaped to prevent XSS
- Strikethrough takes two tildes (`~~text~~`). A single tilde stays text, so ranges such as `10~20` or `~5 min` read as written — GFM's single-tilde strikethrough (`~text~`) is not recognised
- Bold and italic work next to Korean, Japanese and Chinese text: `**`a.txt`**입니다`, `**「重要」**です` and `请看**（注意）**。` are emphasis. CommonMark leaves them literal (a closing `**` after punctuation may not be followed by a letter); the CJK-friendly amendment treats a CJK character there as punctuation. Latin text keeps CommonMark behaviour

Tracks a `streaming` state internally (resets a 1500ms idle timer on every `value` update). A `block-json` extra's `loading` stays `true` until both its own fence is closed and the message has been idle for 1500ms.

```html
<!-- Basic markdown -->
<u-marked-block value="# Hello\n\nThis is **bold** and `code`."></u-marked-block>

<!-- Math equations -->
<u-marked-block value="Euler's identity: $e^{i\pi} + 1 = 0$"></u-marked-block>

<!-- With citation references -->
<u-marked-block
  .value=${"The Earth orbits the Sun."}
  .refs=${[{
    startIndex: 4,
    endIndex: 9,
    label: '[1]',
    sources: [{ type: 'web', url: 'https://...', title: 'Source' }]
  }]}
></u-marked-block>
```

---

## Sizing

The block grows with its content — there is no cap, and the conversation around it does the
scrolling.

**Fenced code becomes a nested [`u-code-block`](code-block.md)**, not a plain `<pre>`, so fenced
code follows that component's contract (no vertical cap; long lines scroll horizontally).

## Properties

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `value` | `string` | `undefined` | Markdown text to render |
| `refs` | `ReferenceCitation[]` | `undefined` | Citation list. `u-ref-tag` elements are automatically inserted at `startIndex`/`endIndex` positions |

## Events

| Event | Detail | Description |
|-------|--------|--------------|
| `link-activate` | `LinkActivateEventDetail` | A person activated a link the block rendered (click, middle click, Enter). Cancelable — `preventDefault()` also cancels the navigation. See [Links](../security.md#links) |

## CSS Custom Properties

Vendored from GitHub's markdown theme — light values shown, dark auto-applies via
`light-dark()`.

| Property | Description |
|----------|-------------|
| `--fgColor-default` / `--fgColor-muted` / `--fgColor-accent` | Body text / secondary text / link color |
| `--bgColor-default` / `--bgColor-muted` / `--bgColor-neutral-muted` / `--bgColor-attention-muted` | Body / code+table-stripe / hr+badge / warning-callout background |
| `--borderColor-default` / `--borderColor-muted` / `--borderColor-neutral-muted` | Table and blockquote border weights |
| `--focus-outlineColor` | Link focus outline |
| `--fontStack-monospace` | Inline code and code-fence font stack |
| `--base-size-4` / `-8` / `-16` / `-24` / `-40` | Spacing scale used throughout (margins, padding, gaps) |
| `--base-text-weight-normal` / `-medium` / `-semibold` | Font-weight scale (body / table header / heading) |

## CSS Parts

| Part | Description |
|------|-------------|
| `image-blocked` | Alt text shown in place of an image the image origin policy blocked (see Images) |

## Images

Markdown images (table cells included) follow the page-wide image origin policy set with
`setAllowedImagePrefixes()`. A blocked image is not requested; its alt text is shown in a
`part="image-blocked"` span (`Image blocked: …`, localized). See [../security.md](../security.md).

## ReferenceCitation Type

A citation is drawn at `endIndex` in the markdown source. While a response streams, a citation whose
`endIndex` is past the text received so far is held until that text arrives; a negative or non-integer
index is ignored. If `endIndex` falls inside a link URL, an image, or inline code, the citation is drawn
right after that element; inside a fenced code block it is dropped.

```ts
interface ReferenceCitation {
  startIndex: number;    // Start character index in the markdown text
  endIndex: number;      // End character index
  label?: string;        // Display label, e.g. "[1]" or "(Smith, 2023)"
  sources: ReferenceSource[];
}
```
