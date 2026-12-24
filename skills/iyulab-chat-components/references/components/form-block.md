# u-form-block

```ts
import '@iyulab/chat-components/blocks/form';
```

**Tag:** `u-form-block` — draws a `formdown` fence in an answer: a form that asks for several things at once. Not part of the core
entrypoint; it needs the engine:

```bash
npm install @formdown/core @formdown/ui
```

````
```formdown
# Request a delivery
@item(Item)*: [text]
@count(How many): [number required min=1]
@place(Where to): [radio options="dock=Loading dock,desk=Front desk"]
```
````

Importing the entry maps the fence to the block and adds how to write one to `ElementPromptBuilder.instance.build()`. The engine is
loaded when the first form appears.

## Where the answers go

**The block sends nothing.** Its button fires `compose` with the answers as text, one line for each field:

```
Item: Bolts M10
How many: 40
Where to: Loading dock
```

`u-conversation` puts that into its input, after anything already written there, and the person sends it. With a prompt of your own:

```ts
thread.addEventListener('compose', (e) => { prompt.value = e.detail.text; prompt.focus(); });
```

Empty fields are left out, and so are fields a condition (`visible-if`) hides. When something required is missing the form says so
and moves the focus there.

A question the agent waits for is a different thing: see [ask-block](./ask-block.md).

## What is drawn

A form in an answer was written by a model. The block reads the fields and writes a new form from what it knows; the text itself
never reaches the engine.

- Types: `text` `textarea` `email` `tel` `url` `number` `range` `date` `time` `datetime-local` `month` `week` `select` `radio`
  `checkbox`
- Kept: label, `required`, `placeholder`, `description`, `value`, `options`, `allow-other`, conditions, `min` `max` `step`
  `minlength` `maxlength` `rows` `switch`, and `## sections`. Everything else that was written on a field is dropped.
- Buttons in the form are left out; there is one already.
- A form with any other field, such as `password`, `file` or `hidden`, is not drawn. Neither is one with a line that cannot be read, or
  with fields in a table. The reason goes to the console and the text that was written stays on screen as code.
- The browser is asked not to fill the fields in by itself (`autocomplete="off"`).

What was typed stays while the rest of the answer arrives. It is not stored: opening the conversation again shows an empty form.

## Properties

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `form` | `string` | `undefined` | The formdown text. Property only |

## Events

| Event | Detail | Description |
|-------|--------|-------------|
| `compose` | `{ text: string }` | The answers as text, to put into the input |
