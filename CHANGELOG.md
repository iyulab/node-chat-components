# Changelog

## [Unreleased]

### Added

- **`@iyulab/chat-components/fences`** — what the drawing fences take, for a server that writes or checks answers: the words for the
  model (`diagramFence`, `sceneFence`, `widgetFence`) and the rules the blocks keep (`readWidgetSpec`, `readScene`, `buildScene`).
  Registers no element and loads no engine.
- **`u-conversation`** — a whole conversation screen over one `ConversationSource`: list, thread and input. What the source cannot
  do is not shown. Fits the place it is in; in a narrow one the list becomes a cover.
- **`u-conversation-list`** and **`ConversationListController`** — earlier conversations by day, with search, renaming, deletion and
  older pages. `iyuConversations()` lists and deletes too.
- **`u-ask-block`** — asks a person for an approval or an answer. It recommends nothing, never answers by itself, and is answered
  only when the source says so. `u-thread` draws `ask` parts with it, and `ConversationController.answer()` sends the answer.
- **`u-thread`**: `renderAfter` draws more under a finished answer, `renderRunning` at the foot of one that is being made, `renderQuestion`
  inside the question's bubble; `retryable` says which turns offer to ask again. A `stageLabels` entry can be a function that
  writes the words of a stage from its `detail`.
- **`u-data-answer`** — an answer made by querying data: the text, with the values that are really in the data marked, and its
  table. Names stand over their codes, totals appear only for columns that may be added up and never from a table with rows
  missing, and a period that was ignored or a text that was withheld is said first. Several questions get one answer each.
- **`u-document-answer`** — an answer from documents: `[n]` in the text leads to the passage, by keyboard too.
- **`u-answer-rating`** — good or bad, and why. `u-thread` shows it with `rateable`, and `ConversationController.rate()` sends it.
- **`u-thread`** draws `data-query` and `document-query` parts itself; `renderPart` still comes first. `compose` hands over text
  for the input: something to ask next, or the question as it was read, to correct.
- **`iyuConversations()`** (`@iyulab/chat-components/sources/iyu-conversations`) — a ready source for an `Iyu.AI.Conversations`
  server.
- **`citationsIn()`** and **`reference-select`** — turn the `[n]` of a text into citations, and hear which one was pressed when
  it has no address.
- **`u-table-block`** — `row-names` keeps the first column in view, `caption` and `note` say what the table covers, `total-rows`
  counts rows that were not given; a cell can carry a `value` for sort and downloads and a second line (`detail`).
- **`u-thread`** — questions and answers in order. Follows a growing answer until the reader scrolls up, draws again only the
  turn that changed, shows the stages of a running answer and folds them afterwards, tells a stopped answer from a cut
  connection and a failure, and has empty, opening and failed states. Structured parts are drawn by the app (`renderPart`).
- **`ConversationController`** — opens a conversation, asks, joins a cut answer again, stops. The app supplies a
  `ConversationSource`; two methods, `open` and `ask`, are enough.
- **`u-tool-group`, `u-tool-block`, `u-reasoning-block`** — the tool calls and thoughts between two pieces of text, as one
  quiet line. While running it names what is being done now; afterwards it says how many tools were used and how long it
  took. A failed call and its reason stay on screen while the group is closed. Input and output are drawn as text, the
  first 4,000 characters first. Assistive technology hears the start once and the end once, not every call.
- **`mermaid` fences are diagrams** — `u-marked-block` draws them with nothing to turn on (`u-mermaid-block`). Colours and type
  follow the page, sideways flows stand up in narrow places, links and pictures inside a diagram are left out, and a diagram
  with a mistake stays on screen as code. `mermaid` is a new dependency, loaded when the first diagram appears.
- **`u-diagram-block`** (`@iyulab/chat-components/blocks/diagram`) — a `declart` fence in an answer becomes a diagram: steps,
  trees, timelines, states, systems, comparisons. Needs `@iyulab/declart-web`, loaded when the first diagram appears.
- **`u-widget-block`** (`@iyulab/chat-components/blocks/widget`) — a `u-widget` fence becomes a chart, a figure or a state, in
  the colours of the page. Only widgets that show data are drawn; buttons, forms, media and raw chart options are not. Needs
  `@iyulab/u-widgets` and `echarts`, loaded when they are first needed.
- **`u-scene-block`** (`@iyulab/chat-components/blocks/scene`) — a `u-scene` fence becomes an engineering figure to scale: angles,
  sections, loads, curves. Needs `@iyulab/u-scene`, loaded when the first figure appears.
- **`u-form-block`** (`@iyulab/chat-components/blocks/form`) — a `formdown` fence becomes a form that asks for several things at
  once. It sends nothing: the answers come out of `compose` as text, and `u-conversation` puts them into the input. Passwords,
  files and hidden fields are not asked for, and nothing written on a field reaches the page unread. Needs `@formdown/core` and
  `@formdown/ui`, loaded when the first form appears.
- These entries add how to write their fence to `ElementPromptBuilder`, and a declaration that cannot be drawn stays on
  screen as code.
- **`registerToolBlock()`** — draw the output of one tool with your own element.
- **`Turn` and `applyTurnEvent()`** — an answer as ordered parts (text, reasoning, tool, question, data) and a pure function
  that adds one event of a stream to it, with `settleTurn()` for stored turns and `groupTurnParts()` for drawing. No wire
  format is assumed; an app maps its own stream to `TurnEvent`.

### Changed

- **Breaking: `@iyulab/chat-components/dist/…` paths are gone; every element and utility has a name.** File names are no longer
  part of the contract. The package root, `/extra`, `/blocks/…`, `/code-highlighting` and `/react/…` stay as they are. To move:

  | Before | Now |
  |---|---|
  | `dist/components/<folder>/UMarkedBlock.js` | `marked-block` — the class name without `U`, in kebab case |
  | `dist/components-extra/UImagesBlock.js` | `images-block` |
  | `dist/components-extra/UWidgetBlock.js` (diagram, form, scene) | `blocks/widget` |
  | `dist/utilities/imageSources.js` | `utilities/image-sources` — the file name in kebab case |
  | `dist/events/…` (types) | `events`, or the package root |
  | `dist/types/…` (types) | the package root |

- **Runtime dependency ranges follow the current releases** (`marked` `^18.4.5`, `highlight.js` `^11.13.0`, `katex` `^0.19.5`). No behaviour change.

### Fixed

- **`focus()` works on an element that was just added**, as it does on a native one (`u-thread`, `u-conversation-list`; `u-prompt` and `u-text-block` take it at once instead of a moment later). It waited for nothing and did nothing,
  without an error, until the first render had made the control inside. Needs `@iyulab/components` of the same release.
- `u-prompt` had no border and no background on a page without the token sheet, so the input could not be seen. The quick start now
  says to load the sheet or call `Theme.init()`.
- `u-table-block`: empty cells sorted as zero, in the middle of the numbers. They now come last in both directions.
- `u-marked-block`: when an answer paused and went on, charts and other blocks above the growing end went back to their
  placeholder and were built again. A block with something after it is now drawn once and stays.
- `u-marked-block`: bold or italic text that ends in punctuation right before a citation (`**6.3 (%)**` with a ref after it) kept its
  asterisks on the page.
- `u-images-block`, right to left: an arrow of the lightbox no longer turns to point the other way while the pointer is on it.

## [0.33.0] - 2026-12-30

### Added

- **`u-marked-block` — `headings` and `headings-change`**: the headings on screen in order (`level`, `text`, `element`), to build
  a table of contents next to the text.
- **`u-prompt` — `pickers`**: lists that open while writing, such as `@` for people and `/` for commands. The text keeps the
  plain name, a chosen name gets a ground behind its letters, and `send` carries `picks` — the key and place of each one,
  so two people with the same name stay apart. A name typed by hand counts when only one item has it. Arrows, Enter, Tab
  and Escape work the list; the Enter that ends an IME composition neither chooses nor sends. `picks` is also a property.
- **`u-text-block` — `marks`**: ranges of the text to put a ground behind (`--text-block-mark-background`).
- **`u-prompt` — `insert(text)`**: puts text at the caret as if typed, so a button can open a list with `insert('@')`.
- **`u-prompt` — `sendDisabled`** (`send-disabled`): holds sending back while a file uploads, for the button, Enter and `submit()`.
- **`setLinkResolver()`** — one place that decides where markdown links lead, table cells included. Return another address
  (to resolve relative ones against their own site) or `null` to draw the link as plain text.
- **`u-table-block` — `toolbarMinRows`** (`toolbar-min-rows`): how many rows a table needs before its toolbar stands;
  `Infinity` turns the toolbar off. `u-marked-block` passes its `tableToolbarMinRows` to the tables in the text.
- **`u-marked-block` — heading sizes and rule as CSS properties**: `--marked-block-h1-font-size` … `-h6-font-size` and
  `--marked-block-heading-border`, for text shown in a narrow panel.

### Fixed

- `u-prompt`: Enter pressed while `loading` — writing the next question as the answer comes — fired `stop` and cut the answer off. It does
  nothing now; the stop button, and `submit()`, still stop.
- `u-table-block`: in a column wider than the longest line of a cell (32em), a centred or right-aligned value stood away from its heading;
  it now stands where the column is aligned.
- `u-marked-block`: a link to a place in the text (`#install`, `#다음-주`) led nowhere, since the browser does not look inside a shadow
  root, and with a `<base>` on the page it left the page. It now goes to the heading of that name (GitHub's rule), or to an `id` or
  `<a name>` a block drew. Clicks for a new tab and clicks the app has taken are left alone. One without a target stays on the page.
- `u-marked-block`: a block that could not be drawn is shown as its source, and the text after it stood right against that box.
- `u-prompt` took focus as soon as it appeared, which moves the page and can open the keyboard on a phone. Focus now moves only
  when asked: call `focus()`, which reaches the text (it stopped at the element before). Tab reaches the text in one step, not two.
  `u-text-block` still takes focus when text already shown turns `editable`.
- `u-prompt`: the send button stayed disabled with only a file attached, though Enter sent it, and was enabled for spaces alone.
- `u-ref-tag` without an `href`: it showed the «opens in a new tab» icon and words though there was nothing to open, and the source
  card could not be reached with the keyboard.
- `u-text-block` and `u-prompt`: after pasting more lines than fit, the end of the text — where the caret is — stayed out of
  view until the next key.
- Links in `u-table-block` cells had the browser's default link colour, a second one beside the links in the text around
  the table. They now follow `--fgColor-accent` like the rest of `u-marked-block`.

## [0.32.0] - 2026-12-23

### Added

- **`u-table-block` — `footer`**, a row under the table for totals. Give the cells, or a function that gets the rows on
  screen, so the total follows the search. It stays visible while the rows scroll and takes no part in search or sort.
  `footer-in-download` also writes it to the CSV/XLS file, which leaves it out by default.
- **`u-marked-block` and `u-table-block` — `highlights`**, words to mark in the rendered text, such as the numbers of an
  answer that are really in its data. Numbers match by value (`1350000` marks `1,350,000`) and only when they stand
  alone, never inside a code or a date; code, math and bare addresses are left out. Colours:
  `--chat-highlight-background`, `--chat-highlight-color`.

### Changed

- **Breaking: code colours are opt-in for elements imported by their own paths.** The package root still turns them on.
  An app that imports `dist/components/…` paths adds `import '@iyulab/chat-components/code-highlighting'` once, before the
  first code block is drawn; without it code is shown as plain text and the element does not reference `highlight.js`, so
  no highlighter chunk (or the address in its console warning) lands in the build output.
- **The code highlighter and the math renderer load when they are first needed.** Messages, markdown and the prompt no
  longer bring all of `highlight.js` (1.1 MB) and KaTeX (0.27 MB) with them: an app that splits its bundle starts with
  about a fifth of the size and loads each part with the first code block or formula, and one that does not split gets less
  than half. Until a part arrives the code is shown without colours and the formula as its source.
- **Code blocks colour the common languages, plus PowerShell and Dockerfile**, instead of every language Highlight.js has.
  Add another with `registerCodeLanguage(name, definition)`. A code block in a language it does not know now shows that
  name in its header instead of `plaintext`.

### Fixed

- **No block writes an inline `style` attribute**, so a page with a strict `style-src` gets no policy violations from code
  blocks, tables, the prompt, reference cards or the image viewer (with `@iyulab/components` 4.1 or later).
- **`u-table-block` no longer logs an error when its data is set as properties.** It reported a missing JSON script that
  only the markup form needs.
- **`u-prompt` — the send button names the look it has** (`appearance="solid"`). It still carried `variant="ghost"`, an
  attribute `u-button` no longer reads, so the markup said one look and the filled default was drawn. Nothing changes on
  screen; a style rule that matched `[variant="ghost"]` on this button must use `[appearance="solid"]`.

## [0.31.0] - 2026-12-16

### Changed — breaking

- **`@iyulab/components` 4 is required** (peer `^4.0.0`). This package imports components through the named subpaths that
  4.0 introduced, so 3.x no longer works with it; move both in the same install. The 4.0 changelog has the migration
  table for an app's own imports.

### Fixed

- **`u-marked-block` — no margin above its first block or below its last.** The rule that removes them was written for a
  wrapper the element does not draw, so a one-paragraph text kept 10px below it and a text that starts with a heading kept
  the heading's space above. Spacing around the element is now the page's alone; remove any negative margin that made up
  for it. Raw HTML written as a block, which is shown as text, is now a paragraph of its own with the space of one.

### Changed

- **Runtime dependency range follows the current minor release** (`marked` `^18.4.1`). No behaviour change.

## [0.30.1] - 2026-12-07

### Fixed

- **Bold and italic next to Korean, Japanese or Chinese text render in `u-marked-block`.** `**`a.txt`**입니다`,
  `**「重要」**です` and `请看**（注意）**。` showed their asterisks: CommonMark does not let a closing `**` that follows
  punctuation (a code span, `」`, `)`) be followed by a letter, and in these languages the next character attaches
  without a space. Following the CJK-friendly emphasis amendment, a CJK character there counts as punctuation for the
  flanking test. Text without CJK characters, and `**` inside Latin words, keep CommonMark behaviour.
- **The header of the sorted column in `u-table-block`, and the error icon of a chart block, are readable in the dark
  theme.** They used the colour the theme makes for surfaces, which as text on the dark page reaches a contrast of 2.7
  to 3.8; they now use the text step of the same role (`--u-<role>-color-strong`, 4.8 or more). In the light theme
  they are slightly darker.

## [0.30.0] - 2026-11-18

### Added

- **Development-mode warning for an unknown value of an enumerated attribute** (`variant`, `position`, `author`, `type`, `ratio`). A template attribute string is not
  type-checked, and a value outside the list matches no style rule, so the element silently rendered as if the attribute were
  unset — nothing in the console. It now logs one `console.warn` per element, attribute and value in development builds,
  naming the values that are accepted; rendering is unchanged and production builds do nothing. Built on `UElement.enumerated`
  of `@iyulab/components`.
- **`custom-elements.json` — a Custom Elements Manifest for every element.** The package ships `dist/custom-elements.json`
  (`@iyulab/chat-components/dist/custom-elements.json`, declared in the `customElements` field of `package.json`) so editors,
  documentation tools and AI agents can read each element's attributes, properties, events, slots and CSS parts without
  parsing the source. It is generated at build time (`npm run analyze`) and lists the events an element raises through
  `this.fire()` or `dispatchEvent()` with the type of their `detail`. It adds about 21 kB to the compressed package.

### Fixed

- **Code keeps its left-to-right order in a right-to-left page.** A `u-code-block` and an inline code span in `u-marked-block`
  took the page's direction as their paragraph direction, so the punctuation at the end of a code line (the `)` and `;` of
  `foo(bar);`) moved to the wrong end of the line; next to right-to-left words the same happened to a span in running text.
  Code is now isolated and laid out left to right whatever the page's direction is: its lines start at the left edge of the block.
  The block itself stays where the page puts it, and a left-to-right page is drawn as before.

- **A `u-ref-tag` source label keeps its own direction in a right-to-left page.** The text slotted into a citation tag is a
  name the app put there; in a right-to-left page a Latin name such as «Blue Harbor Co.» ended with its full stop at the wrong end.
  The label is now isolated (`<bdi>`), so it reads in its own order and stands where the tag puts it. A left-to-right page is
  drawn as before.

- **A `u-table-block` cell keeps its own direction in a right-to-left page.** The text of a cell is data. A line of Latin
  letters in a right-to-left page (a company name, a part number) had the page as its paragraph direction, so its full stop and a
  leading sign jumped to the other end: «Blue Harbor Co.» read «.Blue Harbor Co». Each cell is now isolated (`<bdi>`): the value
  reads in its own direction and stands where the cell puts it. A left-to-right page is drawn as before.

### Changed

- **Requires `@iyulab/components` ≥ 3.2.0** (the peer range was `>=3.1.0`). The enumerated-attribute lists above use
  `enumeratedValues` from that release; with an older components the module fails to load.
- **`u-table-block` orders text columns with digit runs read as numbers, in the app locale.** Sorting a column of text compared with the browser's default string order: `A-10` stood before `A-2`, and whether Hangul came before or after Latin followed each user's browser language. It now uses `compareText` from `@iyulab/components` — `A-2` before `A-10`, case and accents compare as the same letter, and the locale is `Locale.get()` (`<html lang>`, then the browser language, then `en`; `Locale.set('ko')` puts Hangul before Latin). Cells that both read as numbers still sort by value. Needs `@iyulab/components` 3.1.0 or newer (the peer range moves with it).
- **Runtime dependency ranges follow the current releases** (`highlight.js` `^11.12.0`, `katex` `^0.19.1`, `marked` `^18.2.0`). No behaviour change.

## [0.29.1] - 2026-11-11

### Changed

- **Table and file blocks and the corner tools of chart, image and map blocks mirror under `dir="rtl"`.** A table cell with no
  alignment of its own was given `align="left"` and the header `text-align: left`; both now follow the reading direction
  (`start`), as does the gap beside the sort icon. The remove button of a file block and the tools in the corner of a chart, an
  image lightbox and a map sit at the end side (`inset-inline-end`) instead of the right. **Left-to-right rendering is unchanged.**
  A column the author aligned (a Markdown column marker, `align="left" | "center" | "right"`) stays as written: that is a
  physical choice.
  The Markdown renderer (`u-marked-block`) mirrors too: the quote bar and the indent of a list or a definition sit at the start side.
  The image lightbox follows the reading direction as a whole: the previous button and its arrow are at the start edge (the right in a
  right-to-left page) and the next button at the end edge, the slide track and the gradient behind each button run the same way, and the
  arrow keys follow what they point at (in a right-to-left page the right arrow goes to the previous image). The reference card group
  (`u-ref-card-group`) does the same: the first card sits at the start side, the track moves toward the end, and the previous/next
  arrows point the right way. A message bubble keeps its `position` as a screen side.

## [0.29.0] - 2026-11-07

### Fixed

- **A `$…$` span that KaTeX cannot read stays as text.** A reply with two `$` in prose (for example `(~$)` and a later `5 USD$`)
  made the text between them a formula candidate; KaTeX threw on it, and either the whole reply was replaced by
  «An error occurred: KaTeX parse error …» or the exception left `render()` while a streamed answer re-rendered. The span is now
  read when the token is made; if it cannot be read there is no token and the `$` characters are ordinary text (a `$` inside such a
  span does not open a new formula after a non-space). Math that reads is drawn as before. `MarkedKatexOptions` no longer accepts
  `throwOnError` (the fallback is the behaviour; `throwOnError: false` would have turned the surrounding sentence into an
  error-styled span).

- **`u-file-block` shows the whole file name.** The name (and the name in the full-screen preview) was one line ending
  in «…» inside a card of at most 200px, so a long file name could not be read for anything but an image or a video.
  It now wraps.

- **Screen readers no longer announce «clickable» on the blocks' buttons and the file preview.** Measured with NVDA in
  browse mode, the file block's remove button and preview, the prompt's send button and the chart and image blocks'
  buttons were announced as «clickable»: each carried a click listener on the element. The handlers are now heard on
  the shadow root (`delegate` from `@iyulab/components`).

- **`u-table-block` search matches like the other tables.** It folds case and diacritics (`zurich` finds «Zürich»), lets a consonant-only Korean query match by initials, and — while a syllable is still being composed in an IME — reads the half-typed syllable as the start of its keystrokes, so the rows narrow as you type instead of staying unfiltered until the composition ends. It uses `Locale.matchesSearch` from `@iyulab/components`. The highlight of the found text still marks exact (case-insensitive) occurrences only.
### Changed

- Requires `@iyulab/components` 2.39.0 or later (was `>=1.51.0` — components 1.x is no longer accepted): the click handlers above use its `delegate` directive.

## [0.28.0] - 2026-10-30

### Added

- **Blocks whose content is one text can have a fence of their own.** `registerFenceBlock({ lang, tag, property, as })`
  and `ElementPromptBuilder.addFence()` map a fence language to one property of a block: `u-marked-block` hands
  that fence's body to the block as it is (`as: 'json'` parses it first). A diagram language or a formula no longer
  has to be escaped into a JSON string inside `block-json`. Only registered languages become blocks and only the
  registered property is assigned; the prompt built by `addFence()` tells the model which fence to use. The prompt's
  first rule now reads "for a block with a JSON schema" so that it does not contradict a fence block.

### Fixed

- **`u-prompt`: the input has a name that says what it is, and a host can give its own.** The textarea sits inside two
  shadow roots, so a name on the page never reached it and it was announced as "Text". `u-prompt` now passes its own
  `aria-label` to the input; without one the name is the locale's "Message" (`promptInput`). `u-text-block` also
  follows a later change of its `aria-label`.
- **`u-ref-card`: the type badge is localized.** It wrote `WEB` / `DOCUMENT` from the type value in every locale; it
  now writes the locale's `refTypeWeb` / `refTypeDocument` ("웹" / "문서" in Korean). English looks the same — the
  badge is drawn upper-case.
- **Block and card boxes survive a document-wide CSS reset.** In an app with Tailwind's preflight (or any
  `* { margin: 0; padding: 0; border: 0 }` reset) `u-code-block`, `u-table-block`, `u-prompt`, `u-ref-card`,
  `u-ref-card-group`, `u-ref-tag` and the extra blocks (`u-chart-block`, `u-images-block`, `u-map-block`,
  `u-video-block`) lost their borders, padding and the space between blocks — a document rule beats the shadow
  root's `:host` rule. The box is now drawn by a new `base` part inside the shadow root. Padding, a border or a margin
  you set on the host now adds outside that box; style the box with `::part(base)`.

- **A `block-json` block that cannot be built no longer disappears when the stream ends.** When the JSON was still
  broken at the end of a message (cut off by a token limit, or simply malformed), or named a `tag` that is not a
  registered block or not a defined element, `u-element-block` logged to the console and rendered nothing — the
  skeleton shown while streaming vanished and that part of the answer was lost without a trace. Once `loading` is
  off it now shows the fence's raw text as a `u-code-block` with `lang="block-json"`. While streaming it still shows
  the skeleton.

- **`u-table-block`: the XLS and CSV buttons no longer outweigh the table.** They were filled with the primary colour
  (the `u-button` default) and taller than the search box, so a secondary action drew the eye before the data.
  They are now outlined and neutral, and as tall as the search box. The padding the
  toolbar meant for them was set on the button host, outside its box; it is now the button's own `--btn-padding-*`.

## [0.27.4] - 2026-10-17

### Fixed

- **`u-marked-block`: a streaming answer no longer rebuilds the blocks that are already finished.** Every update (about
  every 80ms while text arrives) replaced the whole rendered HTML, so the text a reader had selected in an earlier
  paragraph was lost, a focused copy button in an earlier code block dropped the focus, and code blocks and tables were
  created again. The top-level blocks are now rendered one by one and an unchanged block keeps its DOM; only the growing
  last block is drawn again. The markup is the same as before (the output of each block is joined exactly as the parser
  joined it), and the parser and sanitizing rules are untouched.

## [0.27.3] - 2026-10-16

### Fixed

- `u-prompt`: the send button icon sits in the middle of its circle. Only the button host was sized to 32px; the inner
  button kept the `u-button` default padding, overflowed the circle (34×42) and pushed the icon down and right.

### Changed

- Console diagnostics begin with `[@iyulab/chat-components]`, so a message in a console shared by several packages says which one wrote it (several also say what to do next).

## [0.27.2] - 2026-10-15

### Fixed

- A sentence pasted or filled into the `u-prompt` input (an editable `u-text-block`) at once is shown whole. When its
  last line break fell within a scrollbar's width of the edge, the box could stop one line short with the rest behind
  an inner scrollbar: the textarea briefly overflowed, its scrollbar narrowed the text by that width, and the hidden
  copy that sets the height still measured the full width. While editable, both now reserve the same scrollbar
  space, so they wrap alike.

### Changed

- Without a token sheet, message and input text now use the sheet's body step (14px, line height 1.6) as
  their fallback instead of 16px and 1.5, so a block looks the same with or without `@iyulab/components` loaded.

## [0.27.1] - 2026-10-14

### Fixed

- An empty `u-text-block` (and the `u-prompt` input) is as tall as its wrapped placeholder. Since 0.27.0 a long
  placeholder wraps, but the box kept one line, so its second line was cut off behind a vertical scrollbar.

## [0.27.0] - 2026-10-14

### Changed

- **Blocks read the type tokens.** `u-marked-block`, `u-text-block` (and the `u-prompt` input it draws) and
  `u-code-block` take their font family, size and line height from `--u-font-base`, `--u-font-mono`,
  `--u-text-body-size` and `--u-text-body-leading`. A theme that sets these now reaches chat text the way it already
  reached chat colors. Without a token sheet nothing changes (16px, line height 1.5, the previous font stacks). **With
  the `@iyulab/components` sheet loaded, message and input text follow its body step — 14px, line height 1.6, the
  sheet's font stack — instead of 16px.** To keep a larger reading size in a chat panel, set `--u-text-body-size` on
  the panel.
- **`u-text-block` and the `u-prompt` input wrap.** Long text and placeholders wrap at the container width instead of
  scrolling sideways (`white-space: pre-wrap`, `overflow-wrap: anywhere`); the auto-height measurement wraps the same
  way. While editable on a coarse pointer the text keeps a 16px floor, so iOS Safari does not zoom in on focus.

### Removed

- Custom properties the blocks defined but never read: `--hljs-background-color` (`u-code-block` — its background is
  `--u-neutral-100`), `--base-size-8`, `--base-size-40`, `--base-text-weight-normal`, `--base-text-weight-medium`
  (`u-marked-block`). Setting them had no effect.

## [0.26.0] - 2026-10-14

### Changed

- **`u-marked-block`: a single tilde is text, not strikethrough.** GFM also strikes through `~text~`, so a paragraph
  with two ranges — «10~20, 3~5», «Takes ~5 min, sometimes ~10 min» — lost both tildes and drew a line through
  everything between them. Only `~~text~~` is strikethrough now, in paragraphs and table cells alike; a single tilde
  stays as written. Content that used single-tilde strikethrough shows the tildes instead.

## [0.25.2] - 2026-10-13

### Fixed

- `u-table-block` does not filter on a syllable still being composed with an IME (Korean, Japanese, Chinese). Typing
  «서울» with a Korean IME emptied the table at «ㅅ»; it now filters when the composition ends.
- `u-table-block` keeps its search box's `input` and `change` inside the block, as it already did `search`. With
  `@iyulab/components` 2.22, form controls re-dispatch these events so they bubble across shadow roots, and an
  ancestor watching for edits would read filtering the table as the user editing the page.
- `u-prompt` re-dispatches `remove` from a file chip with its `detail` and propagation intact (it used to reach only
  listeners on the prompt itself) — this comes from the `@iyulab/components` 2.22 fix.

## [0.25.1] - 2026-10-12

### Fixed

- **Blocks that render links are no longer announced as "clickable".** The `link-activate` delegation listened on the
  host element, and Chromium exposes an element with a click listener as clickable — NVDA said «clickable» each time
  focus entered a block, before the link itself. It now listens on the shadow root, which is not an element; activating
  a link still raises `link-activate` as before.
- The Korean hidden new-tab hint reads `, 새 창에서 열림` instead of `(새 창에서 열림)`. NVDA's Korean symbol table speaks
  parentheses at the default punctuation level, so every new-tab link was announced as «… 여는 괄호 새 창에서 열림 닫는
  괄호 …»; a comma is only a pause there.

## [0.25.0] - 2026-10-12

### Changed

- Markdown links (table cells included) open in a new tab with `rel="noopener noreferrer"` instead of moving the
  page that hosts the block. Model output can carry a link written by a third party, and one click on it navigated
  the host away. Same-document fragments (`#…`) and links whose unsafe protocol was neutralized still follow in
  place. The accessible name ends with «(opens in a new tab)», as for citations and map captions. `u-map-block`'s
  caption link gains `noreferrer`.

### Added

- **`link-activate`** — every link a block renders (`u-marked-block`, `u-table-block`, `u-ref-tag`, `u-ref-card`,
  `u-map-block`) asks the host before it is followed. A click, middle click or Enter fires a cancelable,
  bubbling, composed `link-activate` with `detail: { href, originalEvent }`; `preventDefault()` cancels the
  browser's navigation too, so an app can open the link in the system browser, route it in-app, or refuse it.
  Nested blocks fire once per press. React wrappers take `onLinkActivate`
  (`CustomEvent<LinkActivateEventDetail>`).

### Fixed

- The `UFileBlock` React wrapper's `onRemove` named `RemoveEventDetail` without importing it — the event was `any`
  under `skipLibCheck` and a `TS2304` error otherwise. Wrappers are now generated with `@iyulab/components` 2.20.2,
  whose generator imports every detail type.

## [0.24.0] - 2026-10-10

### Added

- `u-message` `author` (`'user'` | `'assistant'` | `'system'`) says who is speaking: a name is read to assistive
  technology before the content («AI assistant:», «You:») and is not shown. `position` only showed it visually.
  The name is skipped when the `header` slot has content — that is the visible name. `author-label` replaces the
  default name, for example with the assistant's product name. Names come from the locale registry (`authorUser`,
  `authorAssistant`, `authorSystem`).

### Changed

- While `loading`, the `u-message` body is `aria-busy="true"` and the loader is named «Generating a response»
  (locale key `generating`); the three dots are hidden from assistive technology.

## [0.23.0] - 2026-10-09

### Changed

- Comments inside the components' `css` styles are no longer shipped. A tagged template's body is a string, so a
  consumer's bundler could not remove them; they were design notes, sent to every browser.

### Added

- **`--chat-min-font-size`** — a floor for every block's text (unset by default). Secondary text is a fixed smaller
  ratio of the surrounding text — `u-ref-tag` 10/16, file metadata 10/14, code-block headers, table toolbars and
  `u-ref-card` badges and tags 12/16 — so a host with a minimum type size could not keep it above that minimum: a
  citation badge in a 14px chat was 8.75px. Set on the host or an ancestor, it reaches every block's text, including
  blocks inside `u-marked-block`; icon sizes are not floored. It also bounds `u-table-block`'s
  `--table-block-font-size` and `--table-block-meta-font-size` from below.

## [0.22.0] - 2026-10-08

### Added

- **`--table-block-font-size`** and **`--table-block-meta-font-size`** on `u-table-block` — the table's type size
  (default `calc(14em / 16)`) and the toolbar's (search box, row count and download buttons, default
  `calc(12em / 16)`). The sizes were fixed ratios of the surrounding text, so a host with a minimum type size could not
  keep the toolbar above it without enlarging all of its text. An `em` in the value resolves where it is used —
  `max(12px, 0.75em)` keeps the toolbar at 12px or more and still follows the host. Defaults are unchanged.

## [0.21.0] - 2026-10-08

### Fixed

- `u-ref-tag` and `u-ref-card` keep their visually hidden "opens in a new tab" hint inside the element. The hint is
  an absolutely positioned 1px box and the element was not positioned, so inside a scroll container that is not
  positioned (a chat transcript) it escaped the host's overflow clipping and stretched the document — the page grew a
  document scrollbar.
- Blocks follow the type size of the place they sit in. `u-table-block`, `u-code-block`, `u-file-block`,
  `u-ref-card`, `u-ref-card-group`, `u-ref-tag` and `u-chart-block` sized their text in fixed pixels, so a dense host
  (a chat panel at 13px) got a table and toolbars larger than the surrounding text. Sizes are now relative (`em`) and
  unchanged in a 16px context.
- `u-table-block` on a narrow host: the toolbar wraps instead of drawing the download buttons over the row count, and
  columns take their content width with a horizontal scroll instead of squeezing a long column until every row is
  several lines tall. On a wide host the table still fills the width.
- `u-table-block` keeps its search box's committed search inside the block — with `@iyulab/components` 2.17 a
  `search` event would otherwise leave the table, and a list source listening on an ancestor would take the table's own
  filtering as its search.

### Added

- **`--table-block-cell-max-width`** on `u-table-block` — the widest a body cell grows before its text wraps
  (default `32em`); `none` keeps cells on one line.

## [0.20.0] - 2026-10-07

### Added

- **`--table-block-max-height`** on `u-table-block` — the table area's height cap (default `480px`). A host
  `max-height` could shrink the table but not raise the cap or turn it off, so inside a list that already scrolls
  (a chat transcript) a long table always got a second vertical scroll of its own. `none` unfolds it.

## [0.19.1] - 2026-10-07

### Documentation

- `u-ref-card` lists its two new CSS parts, `preview` and `preview-blocked` (added in 0.19.0), in the skill reference
  and the component's own documentation.

## [0.19.0] - 2026-10-07

### Added

- **A citation source can carry a preview image** — `ReferenceSource.image` (`{ src, alt? }`, the shape of a
  `u-images-block` item). `u-ref-card` draws it above the snippet, in `u-ref-block` and in the cards of an inline
  citation's tooltip. Use it when the evidence is visual: a figure or chart taken from a document, a page
  thumbnail, a web page's lead image. It passes the same origin policy as markdown images
  (`setAllowedImagePrefixes`); a blocked image makes no request and its alt text shows as *Image blocked*.

## [0.18.1] - 2026-10-07

### Documentation

- The security guide still listed `u-table-block` cell `text` as trusted HTML. It now lists `text` as untrusted
  (rendered as text) and the new `html` field as the trusted-markup input, as 0.18.0 changed — in `docs/security.md`
  and the skill security reference.

## [0.18.0] - 2026-10-07

### Changed (breaking)

- **`u-table-block` cell `text` is plain text.** It was rendered as HTML, so a string meant as text — a name, a
  server value — injected markup, and search, sort and the CSV/XLS downloads read the tags too (a bold `9` sorted
  after `10`; searching `strong` matched every bold cell; downloads carried `<strong>`). A formatted cell now gives
  its markup in the new optional `html` field, used only for display. `u-marked-block` fills both, so markdown
  tables look the same. **Migration:** if you passed markup in `text`, move it to `html` and put the plain text in
  `text`.

### Fixed

- **Search highlighting no longer cuts markup.** It inserted `<mark>` into the cell's HTML string, splitting tags and
  entities (searching `amp` broke `&amp;`). Matches are now painted with the CSS Custom Highlight API over the
  rendered text; the DOM is unchanged.

## [0.17.5] - 2026-10-07

### Fixed

- **Deep imports register what they render.** `u-prompt` renders its input as `<u-text-block>` and `u-table-block`
  its search box as `<u-input>`, but each imported the class for a type only, so the build dropped both imports:
  importing either component by its own module path left the prompt without an input and the table without a
  search box. The package entry hid it (it registers every component).
- **`u-table-block`'s search box has a name** (new locale key `searchLabel` — en *Search rows*, ko *행 검색*); it had
  only its placeholder, which disappears as you type.

## [0.17.4] - 2026-10-07

### Fixed

- **`u-chart-block`'s "canvas unavailable" message follows a runtime locale switch** — it is looked up when drawn
  instead of stored as text. (With `@iyulab/components` 2.8.0 every component re-renders on `Locale.set()`.)

## [0.17.3] - 2026-10-06

### Fixed

- **`u-ref-block`'s default title follows the locale.** Without a `title` it showed a fixed English
  "References" in every language; it now comes from the locale (new key `references`, English and
  Korean built in).

## [0.17.2] - 2026-10-06

### Fixed

- **`u-text-block`'s text area is named.** It had only its placeholder, which disappears as soon as
  text is typed. It now takes the host's `aria-label`, or "Text" from the locale (new key
  `textBlock`, English and Korean built in).

## [0.17.1] - 2026-10-05

### Changed

- **KaTeX 0.19** (was 0.18). Math renders as before. KaTeX now reports a character it has no metrics
  for through its `strict` option (code `symbolNotInFont`): with the default `strict: "warn"` it is a
  console warning, with `strict: "error"` it is a render error — set `strict` in the markdown math
  options if you rely on either. A `strict` callback that returns nothing now warns; return `false`
  or `"ignore"` to stay quiet.

## [0.17.0] - 2026-10-05

### Added

- **Press targets follow `--u-target-size`** (the host's minimum target size from `@iyulab/components`).
  When it is set, the reference block header, reference card navigation, table sort buttons, the map
  caption link and the image/file preview close buttons are at least that size. Unset, nothing changes.
  Inline citation markers keep their size — they sit in a line of text.

## [0.16.1] - 2026-10-03

### Changed

- **Transitions follow the motion tokens, so reduced motion stops them.** Hover, expand and fade
  transitions in the blocks, reference cards and image gallery took fixed durations and kept moving for
  users who prefer reduced motion. They now read `--u-duration-*` from `@iyulab/components`, which drops
  to zero under `prefers-reduced-motion: reduce`. Some speeds move to the nearest step of the scale.
- **`u-prompt[loading]`'s sweeping border holds still under reduced motion** — the coloured band stays,
  so the busy state is still visible.

## [0.16.0] - 2026-09-30

### Added

- **`u-video-block` takes subtitle / caption tracks** — `tracks: VideoTrack[]`
  (`{ src, kind?, srclang?, label?, default? }`, WebVTT) for a direct video file. The `<video>` is
  drawn inside the shadow tree, so an app had no way to add a `<track>`. Also in the block schema, so
  block JSON can carry them. YouTube and Vimeo keep their own player's captions.

### Fixed

- **Links that open a new tab now say so to screen readers.** `u-ref-tag`, `u-ref-card` and the
  `u-map-block` caption open in a new tab; their accessible name now ends with a localized
  "(opens in a new tab)" (`opensInNewTab` in the message registry). The text is visually hidden —
  the external-link icon already shows it on screen.

### Documentation

- README: the Accessibility section links the KWCAG 2.2 table in `@iyulab/components`.

## [0.15.0] - 2026-09-30

### Changed

- **`u-chart-block` no longer changes Chart.js global defaults.** Its theme colors (text, ticks,
  grid, tooltip) used to be written to `Chart.defaults`, which also recolored any other Chart.js chart
  on the page. They are now options of that chart instance, merged under the `options` you pass —
  your values win, down to a single key.
- **`u-chart-block` uses the design-token chart palette.** Datasets that set no `backgroundColor` or
  `borderColor` take `--u-chart-color-1..N` (one color per slice for `pie`, `doughnut`, and
  `polarArea`), matching dashboards and `@iyulab/u-widgets`. Colors you set are kept, and the `data`
  object you pass is not modified. Without the token sheet, Chart.js defaults apply as before.
- **Peer ranges promise only tested majors:** `chart.js` is `^4.5.1` (was `>=4.5.1`), `@lit/react`
  `^1.0.8` (was `>=1.0.8`), and `react` `^18.0.0 || ^19.0.0` (was `>=18.0.0`).

## [0.14.1] - 2026-09-30

### Fixed

- **A citation whose index falls inside a link URL, an image, or inline code no longer breaks it.**
  The citation markup was restored into the `href` attribute (the link pointed at a truncated URL
  followed by markup) or into the `<code>` text. It is now placed right after the link, image, or code.
- **A citation that points past the text received so far is held until that text arrives.** During
  streaming it used to be drawn at the end of the partial text and then jump to its place.
- A citation with a negative or non-integer index is ignored. A negative index used to be counted
  from the end of the text and inserted mid-word.

## [0.14.0] - 2026-09-30

### Security

- 🔴 **Breaking — `block-json` renders only registered blocks and assigns only their schema's
  properties.** `u-element-block` used to create any element defined on the page and assign every
  property except six names (`innerHTML`, `outerHTML`, …). `block-json` is model output, so a
  prompt-injected document could create an element that renders a property as HTML (for example
  `u-table-block`'s cell text) and run script. Now a tag must be registered as a block, and only the
  names in that block's schema `properties` are assigned; other keys (including `style`) are dropped
  and logged to the console.
  - The four built-in extras register themselves when their module is imported, and
    `ElementPromptBuilder.add()` registers the schema it is given — extras set up as documented keep
    working.
  - New `registerElementBlock(schema)` for blocks you describe in your own prompt, and
    `getElementBlockProperties(tag)`.
  - The `blacklist` property of `u-element-block` is removed.
- **New `setAllowedImagePrefixes(prefixes)` — an origin policy for images in model output.** Markdown
  images in `u-marked-block` (table cells included) and the items of `u-images-block` load the URL the
  model wrote as soon as they render, so a prompt-injected response can send data to a third party in
  an image URL's query string. With a list set, only images whose resolved absolute URL starts with one
  of the prefixes are requested; any other image is drawn as its alt text (`Image blocked: …`,
  localized) and no request is made. The default (`undefined`) keeps loading every image; `[]` blocks
  all, `['*']` allows all. `getAllowedImagePrefixes()` and `resolveImageSource(src)` are exported too.
  - `data:image/…` URLs make no request and are shown under any policy — markdown images with such a
    URL used to be replaced by `#`.
  - A markdown image with a blocked protocol (`javascript:` and the like) is drawn as its alt text
    instead of `<img src="#">`, which requested the page itself as an image.
  - `u-images-block` now applies the same protocol check to `src` as markdown images do.
- New `docs/security.md` (and a skill reference) — what each input is trusted to contain, the requests
  the components make, and what is left to the application.
- New `sanitizeHref(url)` — the protocol check without HTML escaping, for property bindings.
  - Migration: a custom element that `block-json` should render needs its schema registered with
    `ElementPromptBuilder.add()` or `registerElementBlock()`, and every property the model may set
    must be listed in that schema's `properties`.

### Fixed

- **`u-ref-card` checks the protocol of its `url`, like `u-ref-tag` already did.** A citation source URL
  such as `javascript:…` became `#` in the inline citation but stayed as written in the card inside its
  tooltip. Both now use the same check.
- **`u-prompt` no longer sends on the Enter that finishes an IME composition.** Typing Korean (or
  another composed language) and pressing Enter sent the message and then left the last syllable in
  the box, so it was sent again. Requires `@iyulab/components` 1.51.0 or later.
- **Icons of `u-prompt`, `u-table-block`, `u-code-block` and the other components that use the
  bundled `internal-chat` set are drawn again.** The module that registers that set had no exports
  and was not declared in `sideEffects`, so the package build dropped it and those icons rendered at
  0×0 (0.11.1 – 0.13.0).
- **A table whose cell carries a citation keeps its rows.** The citation markup was inserted into the
  table's JSON payload after it had been serialized, which broke the JSON, and the table rendered
  empty. Citations inside `block-json` payloads are removed for the same reason.
- **`u-marked-block` keeps updating after it is detached and re-attached while a render or the
  streaming indicator is pending.** It used to stop updating for good, showing an intermediate
  frame, or leave a `block-json` block on its loading skeleton.
- Blocks that read their data from a `<script type="application/json">` child no longer log a
  "Missing script" error when they are moved in the DOM after loading.
- `@iyulab/chat-components/extra` registers the built-in extras on `ElementPromptBuilder.instance`,
  as documented. Adding your own extras there and calling `build()` again now returns the built-ins
  too; it used to return only yours.

## [0.13.0] - 2026-09-28

### Fixed

- **Escape in a file preview or an image lightbox opened inside a dialog closes only the viewer.**
  Both listened for Escape on the document themselves, so one press closed the viewer and the
  dialog under it. They now join `@iyulab/components`' layer stack, where one Escape closes the
  most recently opened layer. Arrow keys still page the lightbox. Requires `@iyulab/components`
  1.49.0 or later.

### Changed

- 🔴 **Breaking — `u-ref-card` no longer requests a favicon unless you choose where from.** A web
  card used to load `https://www.google.com/s2/favicons?domain=<host>` for every card, with no way to
  point it elsewhere or turn it off — each card sent the site's host name to a third party, and on a
  closed network every card made a request that failed. Cards now show no favicon by default. Set
  `URefCard.defaultFaviconUrl` (every card, including those inside `u-ref-block` and
  `u-ref-card-group`) or a card's `faviconUrl` property to a `(url) => string | undefined` resolver.
  A card without a `url` no longer falls back to the app's own `/favicon.ico`.
  Migration, to keep the previous look: `URefCard.defaultFaviconUrl = googleFaviconUrl;` (both
  exported from `@iyulab/chat-components`).

- The file preview and the image lightbox read `--u-layer-overlay` (9999, as before) — the shared
  stacking token from `@iyulab/components` — instead of their own number, so they stack in the
  same order as dialogs and drawers.

## [0.12.3] - 2026-09-21

### Documentation

- **The file and table blocks now list the CSS parts they expose.** Neither reference page had
  a `CSS Parts` section, so `card-main` (the file block's clickable card body) and
  `sort-button` (a table column header's sort toggle) were styleable but undocumented.

## [0.12.2] - 2026-09-20

### Fixed

- **A reference card's favicon announced itself as "favicon".** The image sits next to the title it
  belongs to and carries no information of its own, so a screen reader repeated an English word for
  every card. It is now marked decorative and skipped.

## [0.12.1] - 2026-09-15

### Fixed

- **`u-table-block` columns could not be sorted from the keyboard.** The sortable header cell only
  listened for clicks, took no focus and exposed no sort state. Each header now holds a button that
  fills the cell (the pointer target is unchanged), Enter or Space toggles the sort, and the header
  carries `aria-sort`. The button is exposed as the `sort-button` part.
- **`u-images-block` thumbnails and `u-file-block` previews could not be opened from the
  keyboard.** Both were click-only `div`s. A thumbnail is now a button (named by the image's `alt`,
  or "Open image N"); a previewable file card's body is a button named "Preview <name>", exposed as
  the `card-main` part, with the remove button kept outside it. Cards that cannot be previewed no
  longer show a pointer cursor or hover state. New locale keys: `openImage`, `previewFile`.

## [0.12.0] - 2026-09-10

### Changed

- **`@iyulab/components` moved from `dependencies` to `peerDependencies`.** It owns
  process-global state — the custom element registry and module-level singletons — so two
  copies in one install tree split that state with no error raised. Consumers already
  installing `@iyulab/components` are unaffected; the declaration now says that this package
  uses the copy they installed rather than fetching one of its own.

- **The KaTeX `marked` extension is now owned in-package**, replacing the third-party
  `marked-katex-extension`, and `katex` moves to `^0.18.7`. No published version of that
  extension satisfied both a `katex <0.19` peer range and compiled `.d.ts`/`.js` output, so
  depending on it pinned `katex` to 0.17 and required an install-time override that does not
  reach consumers of the published package at all. A browser regression pins the render
  contract first — delimiter parsing, `displayMode` versus block placement, and the inputs that
  must *not* be treated as maths (currency pairs, newlines inside inline maths) — so the
  replacement is demonstrably equivalent rather than merely plausible. The `.katex` coupling
  point is unchanged across both minors.

### Fixed

- **A `max-height` on `u-chart-block` or `u-map-block` now actually constrains the block.** Both
  laid their inner box out independently of the host — the chart viewport kept its content height
  and the map's frame kept a flat 300px — so a height set on the component shrank the component
  without shrinking what was inside it, and the surplus was clipped away by the block's own
  `overflow: hidden` with no scrollbar left to reach it. Measured at 600px wide against a 120px
  host: 248px of the chart and 180px of the map were unreachable. The toolbar and the chart area
  (and the map frame) now divide the component's height by layout, so a constraint on the component
  reaches them. The map's 300px is unchanged as the height you get when nothing constrains it.
  - `u-images-block`, `u-video-block` and `u-message` deliberately do **not** follow such a
    constraint: the first two derive height from width through `aspect-ratio`, and squeezing a
    message bubble hides content that the conversation itself already scrolls. They overflow
    visibly rather than clipping, and a browser regression now pins that distinction — not
    following a constraint and silently clipping are different things.

- **A `max-height` on `u-table-block` now actually constrains the table.** The scrolling table area
  carried a fixed 480px maximum of its own, so a height set on the component shrank the component
  without shrinking the table inside it: the surplus was clipped away by the block's own
  `overflow: hidden` with no scrollbar left to reach it. Measured with 40 rows and a 200px
  `max-height`, 330px of rows became unreachable. The header row and the table area now divide the
  component's height by layout, so a constraint on the component reaches the table and the rows
  stay reachable by scrolling. The 480px default is unchanged: left unconstrained, a long table
  still stops there rather than swallowing the conversation.

- **The reference carousel's navigation buttons presented a 16×16 pointer target**, below the
  24×24 CSS px minimum (WCAG 2.2 SC 2.5.8). Nothing visible changes: the buttons carry no
  border or background, and the icon size is still set by `font-size`.

## [0.11.9] - 2026-09-08

### Fixed

- **Inline citation badges rendered as the literal placeholder text instead of a
  `u-ref-tag`.** Any `u-marked-block` given a non-empty `refs` array was affected,
  with no special content required, from `0.11.7` onward. The XSS hardening added
  in that release escapes every raw HTML token, and the placeholder the component
  splices into the markdown source was an HTML comment — which the markdown
  parser classifies as exactly that. Escaping turned it into text that the restore
  pass no longer recognised, so the marker survived into the DOM and appeared
  mid-sentence.

  The placeholder is now a private-use sentinel that markdown gives no meaning to,
  so it tokenises as plain text and escaping is a no-op on it. This removes the
  coupling between the sanitizer and the placeholder format rather than adding an
  exemption to it: a future sanitizing hook cannot break the round trip again.
  Exempting the comment form in the renderer would also have let author text
  matching the internal format through unescaped.

  **The hardening is unchanged.** Raw HTML written by an author is still escaped,
  and a regression covers that alongside the round trip.

### Changed

- **A `<!--ref:N-->` written by an author inside a code block is no longer
  stripped.** It used to collide with the component's internal placeholder format
  and was removed with it; now it is ordinary content, and a code block shows what
  was written.

## [0.11.8] - 2026-09-07

### Fixed

- **The table block's toolbar stayed English in every locale.** `UTableBlock`
  was the only block component that never went through the message registry
  at all — it did not even import it — so its search placeholder, row-count
  label, and Excel/CSV download tooltips were English literals regardless of
  the active locale. Routed all four through the existing registry. The
  row-count label uses the registry's existing `{name}` interpolation
  (`'{shown} / {total} Rows'`), so no new API was needed.

## [0.11.7] - 2026-09-01

### Fixed

- **Some tooltips stayed English after switching locale.** `UFileBlock`'s
  remove button and `UChartBlock`'s PNG/JSON-download and full-screen
  buttons localized their `aria-label` via the existing message registry
  but left `title` as an English literal in the same template, so the
  visible tooltip didn't follow `aria-label` into Korean. Routed `title`
  through the same registry calls.

## [0.11.6] - 2026-09-01

### Fixed

- **Several icon-only buttons had no accessible name.** The image lightbox's
  close/previous/next buttons, the prompt's send/stop button, the file
  preview's remove button, and the chart block's full-screen toggle showed
  only an icon with no `aria-label` and no text content, so screen readers
  announced them as plain "button". Added `aria-label` via the existing
  locale registry.

## [0.11.5] - 2026-08-31

### Security

- **`UMarkedBlock` rendered unsanitized markdown output.** `marked` dropped
  its built-in `sanitize` option in v5 and leaves that entirely to the
  consumer; this component piped `marked`'s output straight into
  `unsafeHTML()` without ever making that call. Raw HTML embedded in
  markdown source (`<img onerror>`, `<script>`) ran verbatim, and
  `javascript:`/`data:`/`vbscript:` hrefs in ordinary links, images, and
  autolinks passed through untouched. Table cells hit the same gap
  through a second path (`renderTable`'s inline parser call was missing
  its options, silently falling back to `marked`'s unconfigured default
  renderer). Fenced-code-block content had the same problem one layer
  down — it reached `unsafeHTML()` unescaped even though a comment
  already claimed otherwise.
  Fixed by adding renderer overrides built on this package's existing
  HTML/href sanitizers (no new dependency) and closing both bypass
  paths.

## [0.11.4] - 2026-08-27

### Fixed

- **`u-ref-card-group`'s previous/next buttons and `u-file-block`'s preview
  close button had no accessible name.** All three are icon-only controls;
  without an explicit label a screen reader announced them as unnamed
  buttons. They now carry a localized `aria-label` (English and Korean).

## [0.11.3] - 2026-08-25

### Fixed

- **Pin `marked-katex-extension` to `5.1.10`.** Versions `5.1.11`/`5.1.12` publish their `types`
  field pointing at raw TypeScript source instead of compiled declarations (`./src/index.ts`
  instead of `./src/index.d.ts`). Under a strict `tsconfig.json` (`noImplicitReturns`,
  `noUnusedParameters`) with `moduleResolution: "bundler"`, that source file itself fails
  typecheck — for this package's own CI, and for any downstream project that installs it fresh
  and typechecks with similarly strict settings. No newer patched release exists yet, so the
  range is pinned exact instead of `^5.1.10`; it will widen again once upstream fixes the
  regression.

## [0.11.2] - 2026-08-07

### Fixed

- 🔴**`sideEffects` omitted this package's own entry barrel, so bundlers dropped every element
  registration.** The barrel that `exports["."]` resolves to exists solely to register the custom
  elements, but it was not in the `sideEffects` allowlist. A consumer writing
  `import '@iyulab/chat-components'` — the form this package's own documentation recommends — had the module
  elided entirely in a production build. The failure is silent: the build succeeds with no warning,
  the tags remain in the DOM, and an unregistered custom element renders nothing.

  Registration modules were already listed correctly. That was not enough: a dropped barrel means
  they are never reached.

  The `./extra` and `./react` subpath entries had the same gap.

  Both the source-resolved and published-artifact forms of every affected entry point are now
  declared, so workspace consumers and installed consumers get the same guarantee.

## [0.11.1] - 2026-08-05

### Fixed

- **Reference tag tooltip: the anchor gap was never applied.** The tooltip was configured
  with a `distance` attribute, which `u-tooltip` does not define — the offset property is
  `offset`. The tooltip now sits at the intended distance from its anchor.

## [0.11.0] - 2026-08-04

### Changed

- **로딩 자리표시자를 `u-skeleton[lines]` 로 회수했다** (표 블록 · 엘리먼트 블록).
  폭만 다른 막대 **9줄을 손으로 반복**하던 자리이며, 렌더 결과는 같다(마지막 줄이 짧아지는
  것은 종전 마크업도 그렇게 적고 있었다). `@iyulab/components >= 1.23.0` 이 필요하다.

- ⚠**차트 오류 문구가 «영어 기본 + 로케일 레지스트리»로 이주했다.** `Canvas 2D context` 실패
  안내가 한국어 리터럴이었다 — 화면에 그대로 뜨는 문자열이다.

  ```ts
  import { Locale } from '@iyulab/components';
  import { messages } from '@iyulab/chat-components';

  Locale.set('ko');                      // 한국어 환경은 종전 문구를 본다
  messages.register('ja', { canvasUnavailable: '…' });
  ```

  ⚠**한 키뿐인데 레지스트리를 둔 이유**: 영어 리터럴만으로는 한국어 앱이 그 문구를 되돌릴
  방법이 없다. 표준은 *"영어 기본 **+ 레지스트리**"* 다.

### Requires

- `@iyulab/components >= 1.23.0` (`Locale.namespace`) — 의존 하한을 올렸다.

## [0.10.0] - 2026-08-03

### Fixed

- ★**Firefox·Safari 에서 다크 코드블록·다크 마크다운이 적용된 적이 없던 문제.**

  두 컴포넌트의 다크 팔레트(구문 강조 15색 · 마크다운 11색)가
  `:host-context([theme="dark"])` **단독**으로 선언돼 있었다. 그 선택자는 크로미움
  전용이라, 나머지 두 엔진에서는 어두운 코드블록 위에 **라이트용 색이 그대로** 남았다.

  ```
  u-code-block     구문 강조 15색
  u-marked-block   본문·테두리·강조 11색
  ```

  섀도 루트 안에서 문서 루트의 테마를 읽는 수단 중 **상속되는 것은 `color-scheme`** 이고,
  `light-dark()` 가 그 값을 따른다. 테마 시트가 `:root[theme="dark"] { color-scheme: dark }`
  를 이미 선언하므로 별도 배선이 필요 없다.

  ⚠**소비자 조치**: 테마 시트를 로드하지 않고 `theme` 속성만 세우고 있다면 다크가
  적용되지 않는다 — 문서 루트에 `color-scheme: dark` 를 함께 선언할 것.
  `@supports` 가드가 있어 `light-dark()` 미지원 브라우저는 **라이트로 떨어진다**
  (종전 Firefox·Safari 와 같은 결과 — 회귀가 아니다).

- **참조 카드 헤더의 포커스 링이 팔레트에 없는 색이었다** — `rgba(100, 150, 250, .6)`
  를 굽고 있었다. 다른 컴포넌트의 포커스 링과 색이 달랐고 브랜드를 따라오지 않았다.
  역할 토큰(`--u-primary-color-strong`)을 읽도록 고쳤다 — 디자인 시스템의 전역 포커스 링과
  같은 값이다.

### Added

- **섀도 안 테마 해석 회귀 테스트** — 실제 크로미움에서 `color-scheme` 을 뒤집어
  구문색·본문색이 따라오는지 확인한다. 커스텀 프로퍼티를 직접 읽지 않고 **그것을 소비하는
  선언의 계산색**을 재는데, `getComputedStyle().getPropertyValue()` 는 해석된 색이 아니라
  `light-dark(...)` 문자열 그대로를 돌려주기 때문이다.

## [0.9.1] - 2026-08-02

### Fixed

- **토큰 폴백 리터럴 9곳이 정본 시트와 어긋나 있던 문제.**
  `var(--u-danger-color, #E53935)` 처럼 배선된 리터럴은 **시트 값의 복제**여야 하는데,
  ⑴ `@iyulab/components` 1.16.0 의 역할 단 재매핑을 받지 못한 값(6곳)과
  ⑵ 애초에 시트에 없던 임의 값(`#4a90e2`·`#f3f4f6`·`rgba(0,0,0,0.02)` — 3곳)이 섞여 있었다.

  ⚠**이 결함은 개발 환경에서 절대 드러나지 않는다.** 토큰 시트가 있으면 폴백은 아예
  평가되지 않는다 — 깨지는 곳은 시트를 로드하지 않은 소비자의 화면이고, 우리가 보지
  못하는 자리다. 모노레포 루트의 `npm run tokens:sync` 가 이제 정본 시트와 대조한다.

## [0.9.0] - 2026-08-01

### Changed

- **강조·상태·텍스트 색이 역할 토큰을 경유한다**(팔레트 직접 참조 33 → 21).
  종전에는 팔레트(`--u-blue-600` 등)를 직접 읽어, 소비자가 브랜드를 다른 색으로 잡아도
  참조 카드의 링크 강조나 배지 색이 따라오지 않았다. 팔레트는 **이름이 곧 값의 약속**이라
  소비자가 그것을 덮으면 *진짜 그 색*이 필요한 곳까지 오염된다.

  ⚠**남은 21곳은 의도적이다** — 표면 단계(`--u-neutral-{0,50,100,200,600}`)와 상태 표면
  틴트(`--u-{blue,green,red}-0`)에는 역할 층에 등가물이 없다. 상호작용 상태 이름
  (`--u-bg-color-hover` 등)에 면 높이를 얹으면 의미가 어긋나므로 옮기지 않았다.
  대조 테스트가 예외 목록을 고정한다.

### Fixed

- **소스 규약 테스트가 실행되지 않던 설정 문제 수정** — `vitest.config.ts` 의 `include` 가
  `tests/browser/**` 뿐이라 그 밖의 테스트 파일은 **실패가 아니라 부재로** 조용히 빠졌다.
  `unit` 프로젝트를 추가했다.

## [0.8.0] - 2026-07-19

### Fixed
- **채팅 메시지의 이모지가 조용히 분해되던 결함 수정** — `stripZeroWidth` 가 보이지 않는 문자를 제거하면서 ZWJ(U+200D)까지 지웠다. ZWJ 는 이모지 시퀀스를 결합하는 조판 문자이므로, `UMarkedBlock` 이 메시지 본문에 이 함수를 적용할 때 가족·직업 이모지가 낱개로 쪼개졌다(👨‍👩‍👧 → 👨👩👧). 이제 표시 경로는 ZWJ 를 보존하고, URL 위생 경로(`escapeHtmlHref`)는 종전대로 ZWJ 까지 제거해 `java<ZWJ>script:` 형태의 protocol 우회를 계속 차단한다. 두 경로의 요구가 반대이므로 문자 집합을 분리했다. 회귀 테스트 7건 추가.

### Changed
- **이 패키지의 eslint 가 실제로 동작하기 시작했다.** `eslint.config.js` 의 두 결함 — (1) `files: ["src/**/*"]` 가 ESLint 9 에서 universal 패턴이라 `.ts` 를 opt-in 하지 못함, (2) 배열 프리셋(`tseslint.configs.recommended`)을 객체 스프레드해 프리셋이 무력화됨 — 을 수정했다. `build` 스크립트의 `eslint &&` 게이트는 매칭 파일이 0개라 항상 통과하고 있었다. 위 이모지 결함은 이 복구로 처음 드러났다.
- `npm run lint` / `npm run lint:fix` 스크립트 추가.
- **타입 정밀화(소비자 영향 가능)**: `BaseJsonSchema` 의 `default`/`enum`/`examples` 가 `any` → 새 `JsonValue` 타입으로, `FileBlockItem.data` 가 `any` → `unknown` 으로 좁혀졌다. 값을 그대로 사용하던 코드는 좁히기(narrowing)나 캐스팅이 필요할 수 있다.
- `UMarkedBlock`: 재할당 없는 `let` → `const`.

## [0.7.1] - 2026-07-12

### Fixed

- `u-ref-card`: no longer logs a spurious `Missing <script type="application/json">` console error on every render when driven by property bindings (the pattern `u-ref-block` itself uses). `URefCard` now overrides `UDataElement.load()` to skip JSON loading gracefully when neither a `data` argument nor a `<script type="application/json">` child is present; the script-payload path (used by `u-marked-block` reference tooltips via `URefCard.buildHTML`) is unaffected. Cards always rendered correctly — the error was cosmetic console noise, but it fired once per reference card per message in downstream consoles. (Reported by the Filer project.)
- `URefCard`'s redundant `error()` override was removed — since 0.7.0 the `UDataElement` base logs to the console without rendering an error card, so the override duplicated base behavior. Genuine load errors now log as `failed to load data for [u-ref-card]` instead of `Error in URefCard:`.

### Added

- Browser-mode regression tests (vitest + playwright, matching the `@iyulab/components` test setup) covering both `u-ref-card` data paths and the `u-ref-block` sources rendering acceptance criteria.

## [0.7.0] - 2026-07-07

### Changed

- **Breaking:** The View system is renamed to the **Extra** system, rendered via `u-element-block`, and the 4 built-in extras (chart/images/map/video) are no longer part of the core entrypoint:
  - `u-view` → `u-element-block` (`UElementBlock`, in `components/blocks/`)
  - `u-chart-view`/`u-images-view`/`u-map-view`/`u-video-view` → `u-chart-block`/`u-images-block`/`u-map-block`/`u-video-block` (`UChartBlock`/`UImagesBlock`/`UMapBlock`/`UVideoBlock`, in the new `components-extra/` folder, each with a co-located `{Name}Block.schema.ts`)
  - `view-json` fenced code blocks → `block-json`
  - `ViewPromptBuilder` → `ElementPromptBuilder`; the `PresetView`/`ViewDefinition` preset bit-flag system is dropped — each built-in extra defines its own `ElementSchema` in its `.schema.ts` file instead of a central preset map. `types/Views.ts` and `types/JsonSchema.ts` are merged into `types/Schema.ts`.
  - The `./chart` subpath is replaced by `./extra`, which exports a ready-built `prompt` string with all 4 built-ins registered:

    ```ts
    import { prompt as extraInstructions } from '@iyulab/chat-components/extra';
    ```

    Need only one or two and want to skip bundling the rest (e.g. skip `chart.js`)? Import the specific component directly via `@iyulab/chat-components/dist/components-extra/UImagesBlock.js` instead.
  - `u-element-block` no longer shows an error card for unregistered tags or invalid data — it renders nothing and logs to the console instead, since an unregistered tag is more often a missing `/extra` import than a real error.

- `u-marked-block` now tracks a `streaming` state (resets a 1500ms idle timer on every `value` update). A `block-json` extra's `loading` stays `true` until **both** its own fence is closed **and** the message has been idle for 1500ms, instead of turning off as soon as its own fence closes while the rest of the message keeps streaming.
- The 0.6.0 note about `./react` still re-exporting the chart component regardless of exclusion no longer applies — moving chart out of `components/` into `components-extra/` also dropped it from the generated `react/index.js` barrel.
- `UChartBlock` now imports `chart.js/auto` statically instead of lazy-loading it at render time. `chart.js` remains an optional peer dependency — only the load timing changed.
- Switched the icon set used by `u-code-block`, `u-table-block`, `u-prompt`, `u-ref-card`, `u-ref-tag`, and `u-chart-block` from ad-hoc `lib="bootstrap"` references to the package's own bundled icon set (`lib="internal-chat"`, see `src/utilities/icons.ts`).
- `UDataElement`-based components (`u-table-block`, `u-ref-card`, `u-element-block`, and any custom subclass) no longer render an error card UI when `data`/JSON parsing fails — the error is logged to the console only.
- `u-file-block`: preview now opens by clicking anywhere on the card instead of only the thumbnail (see **Removed** for the download button).
- `u-prompt`: `send` and `stop` events now fire with `bubbles: false, composed: false` (no longer cross the shadow boundary); send button restyled as a circular ghost button.
- `u-table-block`: fixed a CSS custom property typo, `--u-primary` → `--u-primary-color`, for the active sort column color.

### Removed

- **Breaking:** Legacy `u-submit`/`u-cancel` DOM events removed from `UPrompt`. They were dispatched alongside `send`/`stop` since 0.5.1 as a deprecation-period compatibility alias; 0.6.0 was the announced removal target. Use `send`/`stop` instead.
- **Breaking:** Removed unused components and their public exports:
  - Blocks: `u-tool-block` (`UToolBlock`), `u-think-block` (`UThinkBlock`), `u-json-block` (`UJsonBlock`)
  - Buttons: `u-attach-button` (`UAttachButton`), `u-vote-button` (`UVoteButton`), `u-copy-button` (`UCopyButton` — `u-code-block` now uses the copy-button shipped by `@iyulab/components` instead)
  - Intent system: `u-question-intent` (`UQuestionIntent`), `IntentPromptBuilder`, `PresetIntent`, `types/Intents.ts`
  - Related types: `ThinkingBlockItem` and `ToolBlockItem` removed from the `BlockItem` union; `AttachEvent`/`ChoiceEvent` removed
- **Breaking:** `FileBlockItem.status` and `UFileBlock.status` removed (unused in practice). `u-file-block` now renders an actual `<img>`/`<video>` thumbnail for image/video files with a `url` (instead of a generic icon) and opens a full-size overlay on click; other file types keep the icon. The download button and its click handler are also removed — there is no built-in download affordance anymore.
- **Breaking:** `u-code-block`'s `loading` property is removed — the header always shows the language icon now (no streaming spinner state).

  There is no drop-in replacement for the intent system or the removed blocks/buttons; if you rely on any of them, stay on `0.6.x` or vendor the component from that version's source.

## [0.6.0] - 2026-05-21

### Changed

- **Breaking:** `UChartView` removed from main entrypoint. Consumers must now explicitly import from the `@iyulab/chat-components/chart` subpath.

  **Migration:**
  ```ts
  // Before (0.5.x)
  import { UChartView } from '@iyulab/chat-components';

  // After (0.6.0)
  import '@iyulab/chat-components/chart';              // element registration only
  import { UChartView } from '@iyulab/chat-components/chart'; // + class export
  ```

  `PresetView.Chart` and `PRESET_VIEW_DEFINITIONS` remain in the main entrypoint — calling `ViewPromptBuilder.use(PresetView.Chart)` still works, but `UChartView` must be registered separately via the chart subpath.

- `ViewDefinition.element` is now optional. Definitions without `element` (e.g. chart) skip the custom element conflict check in `ViewPromptBuilder.add()`.

### Why

Bundlers that perform static analysis of dynamic imports (e.g. Turbopack / Next.js 16+) would fail at build time with `Can't resolve 'chart.js/auto'` even when `chart.js` is declared as an optional peer dependency, because `UChartView` was reachable from the main `index.js` barrel. Moving it to a separate subpath eliminates the static-analysis path for projects that don't use charts.

> **Note:** The `./react` subpath (`@iyulab/chat-components/react`) still re-exports `UChartView` due to a limitation in the react-wrapper build plugin. React consumers that don't use charts and target Turbopack should avoid the `./react` barrel import and import individual wrappers instead (e.g. `@iyulab/chat-components/react/UMarkedBlock`), or install `chart.js`.

## [0.5.2] - 2026-05-08

### Changed
- Updated runtime dependencies to newer patch/minor releases, including `@iyulab/components` (`^1.0.3` -> `^1.0.5`) and markdown stack updates (`marked` `^17.0.5` -> `^18.0.3`, `marked-katex-extension` `^5.1.7` -> `^5.1.8`).
- Refactored markdown HTML placeholder logic by extracting it from `UMarkedBlock` into a dedicated utility (`HtmlPlaceholder`) without changing public API behavior.

## [0.5.1] - 2026-04-15

### Added
- `UPrompt`: restored 0.4.x compatibility by emitting legacy `u-submit`/`u-cancel` events **alongside** `send`/`stop`; scheduled for removal in 0.6.0 (`@deprecated`).
- Refined `SendEventDetail` to `{ value: string; files?: FileBlockItem[] }`; `UPrompt.submit()` now emits the actual value in `detail`.
- Added `StopEventDetail` as an interface (currently empty, reserved for future extension).
- Added `MIGRATION.md` with a 0.4.x -> 0.5.x migration guide and documented breaking-change policy.

### Fixed
- Mitigated silent failures for vanilla DOM consumers in 0.5.0 by introducing aliases for event-name changes (`u-submit`/`u-cancel` -> `send`/`stop`), which had previously been documented only as type renames (`USubmitEvent` -> `SendEvent`).

## [0.5.0] - 2026-04-01

### Added
- `AttachEvent` (`attach`) — file attach event (`detail.files: File[]`)
- `ChoiceEvent` (`choice`) — choice selection event (`detail.value: string`)
- DOM Agent utilities (`src/utilities/dom-agent/`) — experimental LLM web automation suite: `DOMScanner`, `DOMController`, `DOMAgent`, `DOMPromptBuilder` (currently excluded from main index export)
- `./react` package export entry point; `@lit/react` and `react` added as optional `peerDependencies`
- `html2canvas` dependency for screenshot capture support
- `ThinkingBlockItem.loading?: boolean` and `ToolBlockItem.loading?: boolean` fields
- `skills/iyulab-chat-components/` — full component reference and utility documentation

### Changed
- **Breaking:** Widget System renamed to View System: `UWidget` → `UView`, `UImagesWidget` → `UImagesView`, `UVideoWidget` → `UVideoView`, `UMapWidget` → `UMapView`, `UChartWidget` → `UChartView`; `WidgetDefinition` / `PresetWidget` → `ViewDefinition` / `PresetView`; `WidgetPromptBuilder` → `ViewPromptBuilder`
- **Breaking:** Action System renamed to Intent System: `UQuestionAction` → `UQuestionIntent`; `ActionDefinition` → `IntentDefinition`; `ActionPromptBuilder` → `IntentPromptBuilder`; `types/Actions.ts` → `types/Intents.ts`; `types/Widgets.ts` → `types/Views.ts`
- **Breaking:** `UCancelEvent` → `StopEvent`; `USubmitEvent` → `SendEvent`
- **Breaking:** `UFilesBlock` → `UFileBlock`; `FilesBlockItem` + `FileItem` → `FileBlockItem`; `FileUploadStatus` type removed — replaced by inline `status?: "idle" | "uploading" | "error"` field
- **Breaking:** `UToolBlock.heading` property renamed to `title`
- **Breaking:** `package.json` exports simplified from `./dist/*` to direct `./src/*` mapping; `chart.js` moved from `dependencies` to optional `peerDependencies`
- Component file structure consolidated: `.component.ts` + `.ts` split merged into single `.ts` file; registration switched to `@customElement()` decorator
- `UThinkBlock`: added `auto-scroll` attribute, public `scrollToBottom()` method, wheel/touch scroll interruption
- Updated dependencies: `@iyulab/components` ^0.4.0 → ^1.0.1, `marked` ^17.0.3 → ^17.0.5, `vite` ^7.3.1 → ^8.0.3, `openai` (dev) ^6.25.0 → ^6.33.0
- `README.md` fully rewritten; new `docs/` pages added (architecture, block system, events, intent system, view system)

### Fixed
- `UTableBlock`: inline markdown (`**bold**`, `` `code` ``, `<br>`, etc.) inside table cells now renders correctly using `Parser.parseInline()` instead of displaying as raw text

### Removed
- `UReportButton`, `URetryButton`, `UShareButton`
- `UCancelEvent`, `USubmitEvent` (replaced by `StopEvent`, `SendEvent`)
- `UQuestionAction` (replaced by `UQuestionIntent`)
- `UWidget`, `UImagesWidget`, `UVideoWidget`, `UMapWidget`, `UChartWidget` (replaced by View equivalents)
- `ActionPromptBuilder`, `WidgetPromptBuilder` (replaced by `IntentPromptBuilder`, `ViewPromptBuilder`)
- `types/Actions.ts`, `types/Widgets.ts` (replaced by `types/Intents.ts`, `types/Views.ts`)
- `utilities/converters.ts` (moved to `@iyulab/components`)
- All `.component.ts` split files

## [0.4.0] - 2026-03-03

### Added
- Widget System: `UWidget`, `UImagesWidget`, `UVideoWidget`, `UMapWidget`, `UChartWidget`
- Action System: `UQuestionAction` for clickable question choices (rendered from `action-json` block)
- New block types: `UFilesBlock` (file attachment list), `UTableBlock` (table display)
- `JsonSchema` types for LLM use (`BooleanJsonSchema`, `StringJsonSchema`, `NumberJsonSchema`, `ArrayJsonSchema`, `ObjectJsonSchema`)
- `ActionDefinition`, `ActionSchema`, `PresetAction`, `WidgetDefinition`, `PresetWidget` types
- `FilesBlockItem`, `FileItem`, `MessageFit` types
- `ActionPromptBuilder`, `WidgetPromptBuilder` LLM prompt generation utilities

### Changed
- **Breaking:** `UMessage.items` prop removed — block components must now be inserted via slots
- **Breaking:** `UMessage` base class changed from `BaseElement` to `UElement`; added `fit` attribute (`MessageFit`)
- `UMarkedBlock`: markdown rendering logic fully reworked
- `UPrompt`: style improvements

### Removed
- `UDotLoader` component

## [0.3.0] - 2026-01-22

### Added
- `URefBlock` component for displaying multiple reference sources
- Enhanced `URefCard` and `URefTag` components with improved functionality

### Changed
- `TextBlockReference` renamed to `ReferenceCitation`; field `name` renamed to `label`
- `url` field in `ReferenceSource` changed to optional

## [0.2.0] - 2026-01-16

### Added
- `UPrompt`, `UDotLoader` components for enhanced chat UI
- Reference components: `URefCard`, `URefCardGroup`, `URefTag`
- Button components: `UReportButton`, `URetryButton`, `UShareButton`, `UVoteButton`
- `UCancelEvent` replacing `UStopEvent`
- Type definitions: `BlockItem`, `BlockReference`, `JsonNode`
- Utility converters for data transformation
- Test utilities: `generator.ts`, `messages.ts`

### Changed
- `UJsonViewer` renamed to `UJsonBlock`
- Enhanced styling and functionality across multiple block components
- Updated `UAttachButton` and `UCopyButton` styling and behavior
- Improved `UMessage` component structure and styling

### Removed
- `USendButton`, `UThinkButton`
- `UStopEvent` (replaced by `UCancelEvent`)
- `UMessage.types.ts` (types moved to dedicated types directory)
- Internal `date-helpers` utility

## [0.1.1] - 2025-12-19

### Fixed
- Fixed `package.json` exports field with correct paths

## [0.1.0] - 2025-12-19

### Added
- Initial release
