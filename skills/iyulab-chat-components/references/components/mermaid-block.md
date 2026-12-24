# u-mermaid-block

**Tag:** `u-mermaid-block` — draws a `mermaid` fence in an answer. `u-marked-block` does it without anything to turn on, and
`mermaid` comes with the package.

````
```mermaid
flowchart LR
  A[Receive] --> B{Inspect}
  B -->|passed| C[Refund]
  B -->|failed| D[Send back]
```
````

The engine is loaded when the first diagram appears; until then an app carries none of it.

- **Colours and type** — follow the design tokens of the page, light and dark. Colours written in the diagram (`classDef`,
  `style`) are kept.
- **Narrow places** — a flow written left to right is drawn top to bottom when that fits better, and charts take the width
  there is. What is still too wide shrinks a little, then scrolls sideways; the scrolling area can be reached with Tab.
- **Mistakes** — the reason goes to the console and the text that was written stays on screen as code.
- **Untrusted text** — links, pictures and HTML in a diagram are left out, whatever configuration the diagram carries.
- **Names** — the picture is one image. Its name is `accTitle` when the diagram has one, otherwise the words in it.
- **Your own instance** — an app that uses mermaid itself keeps its configuration; this block has a separate one.

To draw the fence with another element, register it after importing the package:
`registerFenceBlock({ lang: 'mermaid', tag: 'x-my-diagram', property: 'value' })`.

## Properties

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `value` | `string` | `undefined` | The diagram in mermaid syntax |

## CSS Parts

| Part | Description |
|------|-------------|
| `viewport` | The area that scrolls sideways when the diagram is wider than its place |
