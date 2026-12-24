# u-table-block

```ts
import '@iyulab/chat-components/dist/components/blocks/UTableBlock.js';
```

**Tag:** `u-table-block`

Renders tabular data with column sorting, search filtering, and CSV/XLS download. Automatically rendered inside `u-marked-block` for markdown tables.

Extends `UDataElement`, so data can also be injected via a `<script type="application/json">` slot.

```html
<!-- Direct data binding -->
<u-table-block
  .headers=${[
    { text: 'Name', align: 'left' },
    { text: 'Age', align: 'center' },
    { text: 'Score', align: 'right' }
  ]}
  .rows=${[
    [{ text: 'Alice', align: 'left' }, { text: '30', align: 'center' }, { text: '95', align: 'right' }],
    [{ text: 'Bob',   align: 'left' }, { text: '25', align: 'center' }, { text: '88', align: 'right' }]
  ]}
></u-table-block>

<!-- JSON slot injection -->
<u-table-block>
  <script type="application/json">
    {
      "headers": [{ "text": "Name", "align": "left" }],
      "rows": [[{ "text": "Alice", "align": "left" }]]
    }
  </script>
</u-table-block>
```

---

## Sizing

The table area caps at **480px** and scrolls inside that cap; below it the block is content-sized.
Measured at 600px wide: 40 rows give a 480px table area with ~1,000px to scroll, 2 rows give ~108px
and no scrollbar. That default keeps a long table from swallowing the conversation.

**A `max-height` (or `height`) on the host wins.** The table area shrinks to fit it and still
scrolls, so no rows become unreachable:

```css
u-table-block { max-height: 200px; }
```

The host can only shrink the table. To raise the cap or turn it off, set `--table-block-max-height` —
`none` inside a list that already scrolls, such as a chat transcript, so the table unfolds and only scrolls
sideways (a second vertical scroll inside a scrolling list takes the wheel and touch scroll from the page):

```css
.transcript u-table-block { --table-block-max-height: none; }
```

### Narrow and dense hosts

The block takes its type size from where it sits: text is sized in `em`, so a chat panel that sets
`font-size: 13px` on the surrounding `u-marked-block` (or any ancestor) gets a proportionally smaller table and
toolbar. In a 16px context the sizes are 14px (cells) and 12px (toolbar).

The two sizes are `--table-block-font-size` (cells, default `calc(14em / 16)`) and `--table-block-meta-font-size`
(the search box, row count and download buttons, default `calc(12em / 16)`). An `em` in the value resolves where it
is used, so a host with a minimum type size keeps the toolbar from going below it while the table still follows the
surrounding text. Set the properties on the block or any ancestor — they reach a table inside `u-marked-block` by
inheritance:

```css
.chat-panel { --table-block-meta-font-size: max(12px, 0.75em); }
```

For a floor across every block, not just the table, set the package's `--chat-min-font-size` instead — it also
bounds these two properties from below.

Columns take their content width and the table scrolls sideways when it is wider than the host, so a long column
off to the right does not squeeze into a narrow column and make every row several lines tall. A cell wraps only
past `--table-block-cell-max-width` (default `32em`); `none` keeps every cell on one line. On a wide host the table
still fills the width. The toolbar wraps: when the search, the row count and the download buttons do not fit on
one line, the download buttons move to a second line. The download buttons are secondary actions — outlined and neutral, no
fill — and as tall as the search box, so the toolbar reads as one line under the data.

```css
.chat-panel u-table-block { --table-block-cell-max-width: 24em; }
```

## Properties

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `headers` | `TableCell[]` | `[]` | Header cells, each with `text`, optional `html` and `align` |
| `rows` | `TableCell[][]` | `[]` | Row data; each row is an array of `TableCell` |
| `footer` | `TableFooter` | — | A row under the table, such as totals: cells, or a function from the rows on screen to cells. See [Footer](#footer) |
| `footerInDownload` | `boolean` | `false` | Also writes the footer as the last line of the CSV/XLS file (attribute `footer-in-download`) |
| `highlights` | `string[]` | — | Words to mark in the cells. Same matching as [`u-marked-block`](./marked-block.md#highlights), which passes its own to the tables it renders |
| `toolbarMinRows` | `number` | `0` | Rows the table needs before the toolbar (search, row count, downloads) stands; `Infinity` turns it off (attribute `toolbar-min-rows`). A search in progress keeps it. Inside markdown set `tableToolbarMinRows` on [`u-marked-block`](./marked-block.md) |
| `rowNames` | `boolean` | `false` | The first column names the row: it stays in view while the table is moved sideways and is read as a row header (attribute `row-names`) |
| `totalRows` | `number` | — | How many rows there are when only some were given; the row count says so (attribute `total-rows`) |
| `caption` | `string` | — | A few words next to the row count, such as the period |
| `note` | `string` | — | A line under the table: what is missing, what the totals cover |

## Footer

The app decides what the row says — the table does not add numbers up by itself, because a sum of ratios or unit
prices means nothing. Leave such a cell's `text` empty.

```ts
const sum = (rows: TableCell[][], i: number) => rows.reduce((n, row) => n + Number(row[i].text), 0);

table.footer = (rows) => [
  { text: 'Total', align: null },
  { text: String(sum(rows, 1)), align: 'right' },
  { text: '', align: null },            // progress rate — not added up
];
```

A function receives the rows on screen (filtered by the search, in the sorted order) and runs on every render, so the
total follows the search. An array is shown as given and stays the same while the reader searches. The footer does not
take part in search, sort or the row count, and stays visible at the bottom while the rows scroll.

Downloads leave the footer out; with `footerInDownload` it is the last line. A download always holds every row, so a
function is called with all of them there.

## Events

| Event | Detail | Description |
|-------|--------|--------------|
| `link-activate` | `LinkActivateEventDetail` | A person activated a link the block rendered (click, middle click, Enter). Cancelable — `preventDefault()` also cancels the navigation. See [Links](../security.md#links) |

## CSS Custom Properties

| Property | Default | Description |
|----------|---------|-------------|
| `--table-block-max-height` | `480px` | The table area's height cap; `none` turns it off. A host `max-height` still wins when smaller |
| `--table-block-cell-max-width` | `32em` | The widest a body cell grows before its text wraps; `none` keeps cells on one line |
| `--table-block-font-size` | `calc(14em / 16)` | The table's type size (header and body cells) |
| `--fgColor-accent` | `light-dark(#0969da, #4493f8)` | Link colour in cells; inside `u-marked-block` it is the same as the text's |
| `--table-block-meta-font-size` | `calc(12em / 16)` | The toolbar's type size — search box, row count and download buttons |

## CSS Parts

| Part | Description |
|------|-------------|
| `base` | The block box (border, radius, spacing) — style the box here, not on the host |
| `note` | The line under the table |
| `sort-button` | A column header's sort toggle |

## TableCell Type

```ts
interface TableCell {
  text: string;
  html?: string;
  value?: string | number;
  detail?: string;
  align: 'left' | 'center' | 'right' | null;
}

type TableFooter = TableCell[] | ((rows: TableCell[][]) => TableCell[]);
```

`text` is plain text: it is shown as written (markup in it appears as characters), and search, sort and the
CSV/XLS downloads use it. For a formatted cell, also give `html` — trusted markup that only the screen uses; search,
sort and downloads still read `text`. `u-marked-block` fills both from its markdown renderer. Never put an untrusted
string in `html`.

`value` is what the text stands for, when they differ: with `{ text: '1,284', value: 1284 }` sort and downloads use 1284.
`detail` is a second, smaller line, such as the code under a name; search finds it. In a header cell `detail` names that
line, and downloads then give it a column of its own.

## Features

| Feature | Description |
|---------|-------------|
| Column sort | Click a header to sort asc/desc |
| Search filter | Search bar filters rows by `text` (debounced) and highlights the matches without changing the cell markup (CSS Custom Highlight API; no highlight where the browser lacks it) |
| CSV download | Downloads every row in its original order — the search and the sort do not change the file |
| XLS download | The same rows as an Excel file |
