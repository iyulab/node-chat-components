# u-tool-group

```ts
import '@iyulab/chat-components/dist/components/blocks/UToolGroup.js';
```

**Tag:** `u-tool-group`

The tool calls and reasoning between two pieces of text, as one line. While something runs the line names it; when all is
done it says how many tools were used and how long it took. Press it to see each part.

- A failed call and its reason stay under the line while the group is closed (the last three when there are more).
- A call that was not allowed is not counted as used; the line says so separately.
- One part alone is drawn as its own line. Reasoning without text is not drawn.
- The start and the end are each announced once to assistive technology.

```html
<u-tool-group .parts=${steps.parts}></u-tool-group>
```

Get `parts` from `groupTurnParts(turn.parts)` — see [turn-events](../utilities/turn-events.md).

---

## Properties

| Property | Type | Default | Reflect | Description |
|----------|------|---------|---------|-------------|
| `parts` | `readonly (ToolPart \| ReasoningPart)[]` | `[]` | — | The calls and thoughts, in order. Pass a new array when it changes |
| `open` | `boolean` | `false` | ✓ | Whether every part is shown |

## CSS Parts

| Part | Description |
|------|-------------|
| `header` | The line of the group |
| `label` | Its text |
| `rows` | The parts below it |
