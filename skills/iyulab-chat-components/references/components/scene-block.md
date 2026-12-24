# u-scene-block

```ts
import '@iyulab/chat-components/blocks/scene';
```

**Tag:** `u-scene-block` — draws a `u-scene` fence in an answer: an engineering figure to scale, such as an angle, a section, a
pallet load or a curve. Not part of the core entrypoint; it needs the engine:

```bash
npm install @iyulab/u-scene
```

````
```u-scene
{
  "preset": "leaningMember",
  "title": "A 4 m ladder with its foot 1 m from the wall",
  "memberLength": 4, "baseDistance": 1, "height": 3.873,
  "labels": { "length": "4 m", "height": "3.87 m", "base": "1 m", "angle": "75.5°" }
}
```
````

Importing the entry maps the fence to the block and adds how to write one to `ElementPromptBuilder.instance.build()`. The engine is
loaded when the first figure appears. Colours come from the design tokens of the page and follow it into the dark.

## What is drawn

`preset` is the name of a diagram of `@iyulab/u-scene/engineering` without `Diagram`; the other fields are the model of that diagram,
in the same object:

`angle` · `leaningMember` · `bendSection` · `rectSection` · `ringSection` · `compositeSection` · `threadProfile` · `gearMesh` ·
`boxLayout` · `floorPlan` · `normalCurve` · `curve` · `posture`

- The figure calculates nothing. Numbers place the shapes and every label is shown as it was written.
- `handles` are left out: an answer has no input for them to move.
- Give a `title`. It is the name of the figure for a screen reader.
- An unknown preset, or a model the engine does not take, is not drawn: the reason goes to the console and the text that was
  written stays on screen as code.
- In a narrow place the figure shrinks as long as its letters can be read, and scrolls sideways after that.

To draw a figure your own app calculated, use the engine directly.

## Properties

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `scene` | `object` | `undefined` | `{ preset, title?, … }`, the preset and its model. Property only |

## CSS Parts

| Part | Description |
|------|-------------|
| `viewport` | The area that scrolls sideways when the diagram is wider than its place |
