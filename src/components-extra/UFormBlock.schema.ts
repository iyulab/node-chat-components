import type { FenceBlockSchema } from '../utilities/PromptBuilder.js';

/** 서식 펜스 — 본문은 formdown 서식 글이다. */
const schema: FenceBlockSchema = {
  lang: 'formdown',
  tag: 'u-form-block',
  property: 'form',
  as: 'text',
  description: `Asks the person for several things at once, as a form. Use it when you need three or more details to go on, or details with a fixed set of answers; ask for one thing in a sentence instead. What they fill in comes back as their next message, one line for each field: «label: value».

One field on a line: \`@name(Label): [type attributes]\`. \`name\` is a short English word, different for each field. Write the label in the language of the conversation.

| type | asks for |
|---|---|
| \`text\`, \`textarea\` | words, a longer text |
| \`email\`, \`tel\`, \`url\` | an address, a phone number, a link |
| \`number\`, \`range\` | a number; \`min\`, \`max\`, \`step\` |
| \`date\`, \`time\`, \`datetime-local\`, \`month\`, \`week\` | a day or a time |
| \`select\`, \`radio\` | one of \`options="value=Shown text,other=Other text"\` |
| \`checkbox\` | yes or no; with \`options\`, any number of them |

Attributes: \`required\`, \`placeholder="…"\`, \`description="…"\` for a line of help, \`value="…"\` for what is already known, \`allow-other\` to let them write another choice. Show a field only when it matters: \`visible-if="kind=return"\`. \`# Title\` may come first, and \`## Section\` starts a section.

Never ask for a password, a card number or a secret. Do not add a submit button; there is one.`,
  example: `# Request a delivery
@item(Item)*: [text required]
@count(How many): [number required min=1]
@day(Delivery day): [date]
@place(Where to): [radio options="dock=Loading dock,desk=Front desk"]`,
};

export default schema;
