# u-widget-block

```ts
import '@iyulab/chat-components/blocks/widget';
```

**Tag:** `u-widget-block` — draws a `u-widget` fence in an answer: charts, figures, states, steps. Not part of the core
entrypoint; it needs the engine and its chart library:

```bash
npm install @iyulab/u-widgets echarts
```

````
```u-widget
{ "widget": "chart.bar", "data": [{ "month": "Jan", "orders": 120 }, { "month": "Feb", "orders": 150 }], "mapping": { "x": "month", "y": "orders" } }
```
````

Importing the entry maps the fence to the block and adds how to write one to `ElementPromptBuilder.instance.build()`. The engine is
loaded when the first widget appears, and the chart library when the first chart does. Colours, type and the chart palette
come from the design tokens of the page; no extra theme sheet is needed.

## What is drawn

A declaration in an answer was written by a model, so only widgets that show data are drawn:

`chart.*` · `metric` · `stat-group` · `gauge` · `progress` · `bar-list` · `table` · `list` · `kv` · `status` · `status-card` ·
`status-grid` · `steps` · `callout` · `header` · `divider` · `code` · `math` · `compose` (when all of its children are in this list)

Anything else — forms, buttons, images, video, an unknown name, a declaration the engine finds invalid — is not drawn: the reason
goes to the console and the text that was written stays on screen as code. `actions` and form fields are left out, and so is
`options.echarts`, which would be handed to the chart library as it is. Pictures in `status-card` and `list` follow
`setAllowedImagePrefixes`.

To draw a widget your own app wrote, use `<u-widget>` directly.

## Properties

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `spec` | `object` | `undefined` | The u-widgets declaration. Property only |
