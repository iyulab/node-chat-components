# u-data-answer

```ts
import '@iyulab/chat-components/dist/components/answer/UDataAnswer.js';
```

**Tag:** `u-data-answer`

An answer made by querying data: the text and the table it rests on. Values of the table are marked where the text states
them, so a reader can check one against the other. [`u-thread`](./thread.md) draws it for a `data` part whose `kind` is
`data-query`, together with the text before it.

```ts
answer.text = 'Ann Works bought the most: 1,200 EUR.';
answer.data = {
  columns: [
    { name: 'code', label: 'Customer', nameColumn: 'name' },   // the name, with the code under it
    'name',
    { name: 'amount', label: 'Sales', unit: 'EUR', total: 'sum' },
    { name: 'share', label: 'Share', total: null },            // a figure that must not be added up
  ],
  rows: [{ code: 'C-10', name: 'Ann Works', amount: 1200, share: '60%' }],
  period: { from: '2026-11-01', to: '2026-11-30' },
  followUps: ['By item'],
};
```

- **Totals are never guessed.** Without `total: 'sum'` on a column there is no total row. When rows are missing
  (`truncated`), only `totals` from the source is shown; the rows that arrived are not added up.
- Whole numbers of up to two digits are not marked in the text: the 11 of a date would match an 11 in the table by chance.
- Four-digit numbers have a thousands separator only in a column that adds up; others may be years.
- Downloads hold the values, not the text on screen, and codes in a column of their own.

## Properties

| Property | Type | Default | Reflect | Description |
|----------|------|---------|---------|-------------|
| `text` | `string` | `''` | — | The text of the answer (markdown) |
| `data` | `DataAnswer` | `undefined` | — | The table and how to read it |
| `question` | `string` | `undefined` | — | What was asked. With it, an answer that ignored the period offers to correct the question |

## DataAnswer

Every field is optional.

| Field | Type | Description |
|-------|------|-------------|
| `outcome` | `string` | `unverified`: the text was withheld and is shown as a warning. `no_views`: shown as a note. Any other value draws text and table |
| `columns` | `(string \| AnswerColumn)[]` | In order. A plain name, or `{ name, label?, unit?, total?, nameColumn? }` |
| `rows` | `Record<string, unknown>[]` | By column name |
| `truncated` | `boolean` | There are more rows |
| `rowCount` | `number` | How many there are in all |
| `totals` | `Record<string, unknown>` | Totals over every row, by column name |
| `period` | `{ from, to } \| null` | The days the answer covers, `yyyy-MM-dd` |
| `periodIsNow` | `boolean` | The state right now, for a period that includes today |
| `periodIgnored` | `boolean` | Not limited to the period that was asked about: a warning stands before the text |
| `followUps` | `string[]` | What to ask next |
| `parts` | `(DataAnswer & { question, text? })[]` | One answer for each thing that was asked |

## Events

| Event | Detail | Description |
|-------|--------|-------------|
| `compose` | `{ text: string }` | Text to put into the input: something to ask next, or the question to add a period to. It is not sent, so it can be corrected first |

## CSS Parts

| Part | Description |
|------|-------------|
| `notice` | The line about the period or a withheld text |
| `branch` | One of several answers |
| `follow-ups` | What to ask next |
