# u-marked-block

```ts
import '@iyulab/chat-components/dist/components/blocks/UMarkedBlock.js';
```

**Tag:** `u-marked-block`

Renders markdown text to HTML. Supports KaTeX math equations (KaTeX loads with the first formula; until then its source is shown), code syntax highlighting (opt-in — see [Languages and loading](./code-block.md#languages-and-loading)), inline citation tag injection, and special handling for `block-json` code fences (the [extra system](../extra-system.md)). Applying an 80ms debounce makes it suitable for LLM streaming.

**Special code fence:**
- `` ```block-json `` → automatically rendered via [`u-element-block`](./element-block.md)
- `` ```mermaid `` → drawn as a diagram by [`u-mermaid-block`](./mermaid-block.md)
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

## Numbered citations

`citationsIn` turns the `[n]` of a text into `refs`. Numbers without a source, links and code stay as written.

```ts
import { citationsIn } from '@iyulab/chat-components';

const { value, refs } = citationsIn('The limit is 120 [1].', (n) => sources[n - 1]);
block.value = value;
block.refs = refs;
block.addEventListener('reference-select', (e) => showSource(refs[e.detail.index]));   // sources without a url
```

## Properties

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `value` | `string` | `undefined` | Markdown text to render |
| `refs` | `ReferenceCitation[]` | `undefined` | Citation list. `u-ref-tag` elements are automatically inserted at `startIndex`/`endIndex` positions |
| `highlights` | `string[]` | `undefined` | Words to mark in the rendered text. See [Highlights](#highlights) |
| `tableToolbarMinRows` | `number` | `0` | Rows a table in the text needs before its toolbar (search, row count, downloads) stands. Attribute `table-toolbar-min-rows`; `Infinity` turns the toolbar off. Passed to [`u-table-block`](./table-block.md) as `toolbarMinRows` |

## Highlights

Marks words the app vouches for — for example the numbers of an answer that are really in the query result, so a
reader can tell them from ones the model made up.

```html
<u-marked-block
  .value=${"Sales were **1,350,000** won, up 12%."}
  .highlights=${['1350000']}
></u-marked-block>
```

| Rule | Example |
|------|---------|
| A number matches by value — thousands separators, trailing decimal zeros and a leading `+` do not matter; the minus sign does | `1350000` marks `1,350,000`; `5` does not mark `-5` |
| A word with a digit must stand alone, not as a part of a longer code, date, decimal or range | `7` does not mark `E2P-7JSI0O0`; `12` does not mark `2026-12-17` or `12kg` |
| Other words match as written (case-sensitive) and whole | `Seoul` does not mark `Seoulite` |
| Korean, Chinese and Japanese text right after or before a word does not block it | `1350000` marks `1,350,000원은` |

Text split by bold or a link is read as one. Code, math, citation tags and links whose text is their address are left
out. Table cells are marked too. Set the colours with `--chat-highlight-background` and `--chat-highlight-color`.

The marks are painted with the CSS Custom Highlight API: the text and its copy are unchanged, a browser without the API
shows plain text, and a screen reader does not announce them — say in the text itself anything a reader must not miss.

## Events

| Event | Detail | Description |
|-------|--------|--------------|
| `link-activate` | `LinkActivateEventDetail` | A person activated a link the block rendered (click, middle click, Enter). Cancelable — `preventDefault()` also cancels the navigation. See [Links](../security.md#links) |
| `headings-change` | — | The headings of the text changed. Does not bubble. See [Headings](#headings) |

## Headings

`headings` is the headings on screen, in order: `{ level, text, element }`. Read it again on `headings-change`, and scroll to one with
`element.scrollIntoView()`.

```ts
text.addEventListener('headings-change', () => { contents = text.headings.filter((h) => h.level <= 3); });
```

## CSS Custom Properties

Vendored from GitHub's markdown theme — light values shown, dark auto-applies via
`light-dark()`.

| Property | Description |
|----------|-------------|
| `--chat-highlight-background` / `--chat-highlight-color` | Background and text colour of `highlights` (default: a light primary tint, text colour unchanged). Also read by `u-table-block` |
| `--marked-block-h1-font-size` … `--marked-block-h6-font-size` | Heading sizes (defaults `2em`, `1.5em`, `1.25em`, `1em`, `.875em`, `.85em` of the text around them) |
| `--marked-block-heading-border` | The line under `h1` and `h2` (default `1px solid` in `--borderColor-muted`); `none` removes it |
| `--fgColor-default` / `--fgColor-muted` / `--fgColor-accent` | Body text / secondary text / link color |
| `--bgColor-default` / `--bgColor-muted` / `--bgColor-neutral-muted` / `--bgColor-attention-muted` | Body / code+table-stripe / hr+badge / warning-callout background |
| `--borderColor-default` / `--borderColor-muted` / `--borderColor-neutral-muted` | Table and blockquote border weights |
| `--focus-outlineColor` | Link focus outline |
| `--fontStack-monospace` | Inline code and code-fence font stack |
| `--base-size-4` / `-8` / `-16` / `-24` / `-40` | Spacing scale used throughout (margins, padding, gaps) |
| `--base-text-weight-normal` / `-medium` / `-semibold` | Font-weight scale (body / table header / heading) |

In a narrow place — a side panel, a result cell — bring the headings down so they do not outgrow the panel's own title.
Set the properties on the block or any ancestor:

```css
.side-panel {
  --marked-block-h1-font-size: 1.2em;
  --marked-block-h2-font-size: 1.1em;
  --marked-block-h3-font-size: 1em;
  --marked-block-heading-border: none;
}
```

## CSS Parts

| Part | Description |
|------|-------------|
| `image-blocked` | Alt text shown in place of an image the image origin policy blocked (see Images) |

## Links inside the text

`[see below](#what-we-did)` goes to the heading of that name — lower case, spaces as `-`, a second one of the same name `-1` — or to
an `id` or `<a name>` a block drew. It works on a page with a `<base>`, and in table cells. `link-activate` comes first; prevent it to
take the link yourself.

## Links that lead nowhere

A relative address (`guide.md`) in text that came from another document resolves against your page and leads
to a screen that is not there. `setLinkResolver()` decides once for the whole page, table cells included: return the
address to use, or `null` to draw the link as plain text. See [../security.md](../security.md#links).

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
