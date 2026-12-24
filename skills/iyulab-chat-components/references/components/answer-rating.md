# u-answer-rating

```ts
import '@iyulab/chat-components/dist/components/answer/UAnswerRating.js';
```

**Tag:** `u-answer-rating`

Good or bad, and why. A bad rating counts at once; the reason is asked afterwards and may be left out. Pressing the same
button again takes the rating back. [`u-thread`](./thread.md) shows it under each answer when `rateable` is set.

```ts
rating.reasons = ['The figures are wrong', 'It misread the question'];
rating.addEventListener('rate', (e) => { rating.rating = e.detail.rating ?? undefined; save(e.detail.rating); });
```

The element does not change `rating` itself: set it from the event, and set it back if saving fails.

## Properties

| Property | Type | Default | Reflect | Description |
|----------|------|---------|---------|-------------|
| `rating` | `TurnRating` | `undefined` | — | `{ value: 'good' \| 'bad', reason? }` |
| `reasons` | `readonly string[]` | `[]` | — | Reasons to choose from. Without them there is only a field to write in |

## Events

| Event | Detail | Description |
|-------|--------|-------------|
| `rate` | `{ rating: TurnRating \| null }` | Rated, or taken back (`null`). A reason comes as a second event |
