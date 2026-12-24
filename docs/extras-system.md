# Extras System

Extras let the LLM render rich media content — charts, maps, image galleries, videos — directly inside a chat message by outputting a `block-json` fenced code block.

**Extras are rendered automatically** by `u-marked-block`. No manual parsing is required.

---

## How It Works

1. **Register** extra definitions with `ElementPromptBuilder`
2. **Build** and inject the resulting instruction string into your LLM system prompt
3. **Automatic rendering**: `u-marked-block` detects `block-json` blocks and passes them to `u-element-block`, which creates the appropriate custom element with the specified properties

````
Here is the sales data for Q1:

```block-json
{
  "tag": "u-chart-block",
  "properties": {
    "type": "bar",
    "data": {
      "labels": ["Jan", "Feb", "Mar"],
      "datasets": [{ "label": "Revenue ($k)", "data": [120, 98, 145] }]
    }
  }
}
```
````

---

## Setup

The 4 built-in extras (chart/images/map/video) are not part of the core package — import `@iyulab/chat-components/extra` to register all of them at once and get a ready-built prompt fragment:

```ts
import '@iyulab/chat-components';
import { prompt } from '@iyulab/chat-components/extra';

// Attach to system prompt
const systemPrompt = `You are a helpful assistant.\n\n${prompt}`;
```

`prompt` is built once at import time from the 4 built-in schemas (`u-images-block`, `u-video-block`, `u-map-block`, `u-chart-block`). If you register additional custom extras via `ElementPromptBuilder.instance.add(...)`, call `ElementPromptBuilder.instance.build()` again to get a prompt fragment that includes both the built-ins and your custom extras.

No parse step needed — just render markdown normally:

```ts
markedBlock.value = llmResponse; // extras inside are rendered automatically
```

If you only need one or two of the built-ins and want to avoid bundling the rest (e.g. skip `chart.js` entirely), import the specific component directly instead of the bulk `/extra` entry:

```ts
import '@iyulab/chat-components/dist/components-extra/UImagesBlock.js';
```

---

## Diagrams, charts, figures and forms by declaration

A `mermaid` fence needs nothing: `u-marked-block` draws it.

Four more blocks are drawn by engines your app installs. Each has its own entry, so an app takes only what it uses:

| Fence | Entry | Install |
|---|---|---|
| `declart` — diagrams | `@iyulab/chat-components/blocks/diagram` | `@iyulab/declart-web` |
| `u-widget` — charts, figures, states | `@iyulab/chat-components/blocks/widget` | `@iyulab/u-widgets`, `echarts` |
| `u-scene` — engineering figures to scale | `@iyulab/chat-components/blocks/scene` | `@iyulab/u-scene` |
| `formdown` — a form to fill in | `@iyulab/chat-components/blocks/form` | `@formdown/core`, `@formdown/ui` |

```ts
import '@iyulab/chat-components/blocks/diagram';
import '@iyulab/chat-components/blocks/widget';
import '@iyulab/chat-components/blocks/scene';
import '@iyulab/chat-components/blocks/form';
import { ElementPromptBuilder } from '@iyulab/chat-components';

const systemPrompt = `You are a helpful assistant.\n\n${ElementPromptBuilder.instance.build()}`;
```

The engines are loaded when the first block appears. A declaration that cannot be drawn stays on screen as code.

A form sends nothing by itself: its answers come out of the `compose` event as text for the input. `u-conversation` puts them there.

Vite's development server must not pre-bundle the diagram engine: `optimizeDeps: { exclude: ['@iyulab/declart-web'] }`.

---

## Preset Extras

### `u-images-block` — Image Gallery

Carousel with lightbox. Up to 3 slides visible at once; keyboard navigable.

```json
{
  "tag": "u-images-block",
  "properties": {
    "items": [
      { "src": "https://example.com/photo.jpg", "alt": "Description", "caption": "Caption" }
    ]
  }
}
```

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `items` | `{ src, alt?, caption? }[]` | ✓ | Image array |

---

### `u-video-block` — Video Player

Auto-detects YouTube, Vimeo, or direct video file from the URL.

```json
{
  "tag": "u-video-block",
  "properties": {
    "src": "https://www.youtube.com/watch?v=VIDEO_ID"
  }
}
```

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `src` | `string` | ✓ | YouTube, Vimeo, or direct video URL |
| `poster` | `string` | — | Poster image for direct files |
| `ratio` | `'16:9'\|'4:3'\|'1:1'` | — | Aspect ratio (default: `'16:9'`) |
| `tracks` | `VideoTrack[]` | — | Subtitle / caption tracks (WebVTT) for direct files — `{ src, kind?, srclang?, label?, default? }` |

---

### `u-chart-block` — Chart

Chart.js chart with PNG/JSON download and automatic dark/light theme sync. Dataset colors follow the `--u-chart-color-*` palette unless the data sets them; theme colors apply to that chart only (`Chart.defaults` is untouched).

```json
{
  "tag": "u-chart-block",
  "properties": {
    "type": "line",
    "data": {
      "labels": ["Mon", "Tue", "Wed"],
      "datasets": [{ "label": "Users", "data": [100, 130, 120] }]
    },
    "options": { "plugins": { "legend": { "position": "bottom" } } }
  }
}
```

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `type` | `ChartType` | ✓ | `'bar'`, `'line'`, `'pie'`, `'doughnut'`, `'radar'`, etc. |
| `data` | `ChartData` | ✓ | Chart.js data object |
| `options` | `ChartOptions` | — | Chart.js options |

---

### `u-map-block` — Map

OpenStreetMap embed with marker and label.

```json
{
  "tag": "u-map-block",
  "properties": {
    "lat": 37.5665, "lng": 126.9780,
    "zoom": 14,
    "label": "Seoul City Hall",
    "description": "Jung-gu, Seoul"
  }
}
```

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `lat` | `number` | ✓ | Latitude |
| `lng` | `number` | ✓ | Longitude |
| `zoom` | `number` | — | Zoom level 1–19 (default: `15`) |
| `label` | `string` | — | Marker label |
| `description` | `string` | — | Marker description |

---

## Registering Custom Extras

You can register any custom element as an extra — just define it and register its schema:

```ts
import { ElementPromptBuilder } from '@iyulab/chat-components';
import type { ElementSchema } from '@iyulab/chat-components';

// Define and register the custom element yourself
class MyTimelineBlock extends HTMLElement { /* ... */ }
customElements.define('my-timeline-block', MyTimelineBlock);

const def: ElementSchema = {
  tag: 'my-timeline-block',
  description: 'Display a sequence of events on a timeline',
  properties: {
    events: {
      type: 'array',
      items: { type: 'object', properties: {
        date:  { type: 'string', description: 'ISO date string' },
        title: { type: 'string', description: 'Event title' },
      }, required: ['date', 'title'] },
      description: 'Array of timeline events',
    }
  },
  required: ['events'],
};

ElementPromptBuilder.instance.add(def);
```

The element just needs to accept standard property assignments. `add()` also registers the schema as a renderable block: `u-element-block` binds only the property names listed in the schema's `properties` and ignores any other key. If you write your own prompt instead of using `ElementPromptBuilder`, register the schema directly:

```ts
import { registerElementBlock } from '@iyulab/chat-components';

registerElementBlock(def);
```

### Blocks whose content is one text — their own fence

Some blocks take a single piece of text rather than several fields: a diagram language, a formula, a code-like spec.
Through `block-json` the model would have to put that text inside a JSON string and escape every newline and quote.
Register a fence language for such a block instead — the fence body goes into one property as it is:

```ts
import { ElementPromptBuilder, registerFenceBlock } from '@iyulab/chat-components';

ElementPromptBuilder.instance.addFence({
  lang: 'diagram',          // the fence language the model writes
  tag: 'x-diagram-block',   // a defined custom element
  property: 'spec',         // receives the fence body
  as: 'text',               // 'text' (default) assigns the body as a string; 'json' parses it first
  description: 'Draws a flow diagram from its declaration.',
  example: 'kind = "flow"',
});

// or, when you write the prompt yourself:
registerFenceBlock({ lang: 'diagram', tag: 'x-diagram-block', property: 'spec' });
```

Only registered languages become blocks — any other fence is still a code block — and only the registered property is
assigned. While the message streams the block shows a skeleton; if it cannot be built once the stream has ended, the
fence body is shown as a code block in that language. `block-json` itself cannot be registered as a fence language.

---

## Error Handling

If the LLM outputs a `tag` that isn't a registered block (e.g. you forgot to import `@iyulab/chat-components/extra`, or a custom extra's schema was never registered or its element isn't defined yet), `u-element-block` does **not** show an error card — it logs to the console, and once the message has finished streaming it shows the fence's raw text as a `block-json` code block, so that part of the answer is not silently lost. The same fallback covers JSON that is still broken when the stream ends. Check the console during development.

Genuine data errors (invalid `properties`, assignment failures) are also console-only for the same reason.

---

## Security

`block-json` is model output, so treat it as untrusted: a prompt-injected document, attachment, or tool result can put any JSON there. `u-element-block` therefore only renders what you have registered:

- **Tags** — only blocks registered with `ElementPromptBuilder.add()` or `registerElementBlock()`, and fence languages registered with `addFence()` or `registerFenceBlock()`. The four built-in extras register themselves when their module is imported. Any other element, even one defined on the page, is not created.
- **Properties** — only the names in that block's schema `properties`. Other keys (including `style`, `id`, or event-handler names) are not assigned and are logged to the console.

A custom extra should accept data only. If one of its properties is rendered as HTML, sanitize it inside the element — the schema allows the name, not the content.

---

## ElementPromptBuilder API

| Method | Description |
|--------|-------------|
| `ElementPromptBuilder.instance` | Singleton accessor |
| `.add(definition: ElementSchema)` | Register a custom extra (throws on tag conflict). Also registers it as a renderable block |
| `.addFence(fence: FenceBlockSchema)` | Map a fence language to one property of a block and describe it in the prompt (throws on language conflict) |
| `.build(): string` | Generate system prompt instruction string |

`registerElementBlock(schema)` registers a block without adding it to a prompt — use it when you write the prompt yourself. `getElementBlockProperties(tag)` returns the property names a registered block accepts, or `undefined`. `registerFenceBlock(fence)` and `getFenceBlock(lang)` do the same for fence languages.
