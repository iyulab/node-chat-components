# u-diagram-block

```ts
import '@iyulab/chat-components/blocks/diagram';
```

**Tag:** `u-diagram-block` — draws a `declart` fence in an answer. Not part of the core entrypoint; it needs the engine:

```bash
npm install @iyulab/declart-web
```

````
```declart
{ "kind": "flow", "title": "Handling a return", "items": [{ "label": "Receive" }, { "label": "Inspect", "status": "warning" }, { "label": "Refund" }] }
```
````

Importing the entry maps the fence to the block and adds how to write one to `ElementPromptBuilder.instance.build()`. The engine
(WebAssembly, about 0.8 MB compressed) is loaded when the first diagram appears.

- **Refused declarations** — the reason goes to the console and the text that was written stays on screen as code. When only
  `view` is wrong, the diagram is drawn in the usual view of its `kind`.
- **Light and dark** — follows the `color-scheme` of the place it stands in.
- **Narrow places** — shrinks to four fifths of its size, then scrolls sideways; the scrolling area can be reached with Tab.
- **Names** — the picture is one image with a name and a sentence of what it shows, written by the engine. Set `"lang": "ko"` in the
  declaration for Korean.

## Bundlers

Vite 8 builds it without a plugin. Its development server must not pre-bundle the engine:

```ts
// vite.config.ts
export default defineConfig({ optimizeDeps: { exclude: ['@iyulab/declart-web'] } });
```

Under a Content Security Policy, WebAssembly needs `script-src 'wasm-unsafe-eval'`.

## Properties

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `declaration` | `object \| string` | `undefined` | The declart declaration, or its JSON text. Property only |

## CSS Parts

| Part | Description |
|------|-------------|
| `viewport` | The area that scrolls sideways when the diagram is wider than its place |
