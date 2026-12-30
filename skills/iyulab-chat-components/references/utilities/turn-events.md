# Turns and events

```ts
import { applyTurnEvent, settleTurn, groupTurnParts } from '@iyulab/chat-components';
import type { Turn, TurnPart, TurnEvent } from '@iyulab/chat-components';
```

A `Turn` is one question and its answer. The answer is a list of parts in the order they came — `text`, `reasoning`,
`tool`, `ask`, `data` — because an agent writes, calls a tool, and writes again. These functions do not touch the DOM and
assume no wire format: map your stream to `TurnEvent`.

## Turn

```ts
{ id: 't1', question: 'Which parts should I reorder?', state: 'completed', stages: [], parts: [{ type: 'text', text: 'Three.' }] }
```

| Field | Description |
|-------|-------------|
| `id`, `question` | — |
| `state` | `running`, `completed`, `stopped` (by the person), `failed`, `interrupted` (the connection was cut) |
| `parts` | The answer, in order. Each has a `type`: `text`, `reasoning`, `tool`, `ask` or `data` |
| `stages` | `{ name, detail? }[]` — what was done on the way. `[]` when there are none |
| `error` | `{ code?, message }` of a `failed` turn |
| `askedAt`, `files`, `picks`, `readAs`, `rating` | Optional: when, what was given with the question, the question as it was read, the rating |

A `tool` part: `{ type: 'tool', id, name, label?, state, input?, output?, error?, startedAt?, endedAt? }`; its `state` is
`running`, `done`, `failed`, `denied` or `stopped`. An `ask` part: see [`u-ask-block`](../components/ask-block.md#askpart).

Keep the turns as they are and give them back from `open`. An unfinished one is shown as `interrupted`, or joined again with
`resume`.

## applyTurnEvent(turn, event)

Returns a new turn; the given one is not changed.

| Event | Effect |
|-------|--------|
| `{ type: 'text', delta }` | Continues the last part if it is text, otherwise opens a new one |
| `{ type: 'tool', id, …changes }` | Same `id`: overwrites the given fields. New `id`: adds a call (`state` starts as `running`) |
| `{ type: 'reasoning', id, delta?, done? }` | Adds to the thought. It is also done when another part begins |
| `{ type: 'ask', id, …changes }` | A question or an approval, by the same rule as `tool`. Nothing here ever answers it; one still open when the turn ends becomes `closed` |
| `{ type: 'data', id?, kind, data }` | A structured part. With an `id`, a later one takes its place — a card that goes from waiting to applied. `u-thread` draws the kinds `data-query` ([`DataAnswer`](../components/data-answer.md)) and `document-query` ([`DocumentAnswer`](../components/document-answer.md)) |
| `{ type: 'stage', name, detail? }` | Adds a stage |
| `{ type: 'restart' }` | Empties what was built |
| `{ type: 'turn', turn }` | Last event: the whole turn replaces what was built |
| `{ type: 'end', state, error? }` | Last event: what was built is the answer. `state` is `completed`, `stopped`, `failed` or `interrupted` |

Events after the end are dropped, except `restart` and `turn`; an `interrupted` turn accepts more and runs again.

```ts
for await (const event of events) turn = applyTurnEvent(turn, event);
if (turn.state === 'running') turn = applyTurnEvent(turn, { type: 'end', state: 'interrupted' });
```

## settleTurn(turn)

For a stored turn that has ended: tools and reasoning left `running` become `stopped`, open questions `closed`. A missing `stages` or
`parts` is filled with `[]`.

## groupTurnParts(parts)

Puts each run of tools and reasoning into `{ type: 'steps', id, parts }` for `u-tool-group`; other parts pass through. The
`id` is that of the first part, so it is a stable key while the group grows.
