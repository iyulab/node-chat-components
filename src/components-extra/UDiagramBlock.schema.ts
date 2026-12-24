import type { FenceBlockSchema } from '../utilities/PromptBuilder.js';

/** 도식 펜스 — 본문은 declart 선언(JSON) 하나다. */
const schema: FenceBlockSchema = {
  lang: 'declart',
  tag: 'u-diagram-block',
  property: 'declaration',
  as: 'json',
  description: `Draws a diagram. Declare only what is in it — never colours, sizes or positions. Use it for steps, structure, order in time or a comparison that is hard to follow as sentences; do not use it for numbers.

Every declaration has \`kind\` and may have \`title\` and \`view\`. Set \`"lang": "ko"\` when the labels are Korean. Unknown fields are errors. Keep labels short.

| kind | use | fields |
|---|---|---|
| \`flow\` | steps in order | \`items: [{label}]\`; \`view\`: \`process\` (default), \`cycle\`, \`funnel\`, \`swimlane\` (each item also has \`actor\`) |
| \`hierarchy\` | a tree, causes, a decision | \`nodes: [{label, parent?}]\`, \`parent\` is another node's label; \`view\`: \`org_chart\`, \`fishbone\`, \`mind_map\`, \`decision\` (every node but the first has \`answer\`) |
| \`timeline\` | events and periods | \`events: [{date, label}]\` or \`[{start, end, label}]\`, dates as YYYY, YYYY-MM or YYYY-MM-DD; at least two |
| \`state\` | states and what moves between them | \`states: [{id, label, role?}]\`, \`role\`: \`initial\` or \`terminal\`; \`transitions: [{from, to, trigger?}]\` |
| \`system\` | parts inside boundaries, joined by links | \`groups: [{id, label}]\`, \`nodes: [{id, label, group?}]\`, \`links: [{from, to, label?}]\` |
| \`comparison\` | things against criteria | \`columns: [{label}]\`, \`rows: [{label, cells: [text]}]\`, one cell per column |
| \`tier\` | ranked or nested levels | \`items: [{label}]\`; \`view\`: \`pyramid\`, \`concentric\` |
| \`hub_spoke\` | one centre and what belongs to it | \`center\`, \`spokes: [{label}]\` |
| \`matrix\` | a 2×2 | \`x_axis\`, \`y_axis\`, four \`quadrants: [{label, position}]\`, \`position\`: \`top-left\`, \`top-right\`, \`bottom-left\`, \`bottom-right\` |
| \`venn\` | what two or three sets share | \`sets: [{label}]\`, \`intersections: [{sets: [label], label}]\` |

Items of \`flow\`, \`tier\`, \`hub_spoke\` and \`timeline\` take \`status\`: \`success\`, \`warning\` or \`critical\`, and \`emphasis\`: \`primary\`.`,
  example: `{
  "kind": "flow",
  "title": "Handling a return",
  "items": [
    { "label": "Receive" },
    { "label": "Inspect", "status": "warning" },
    { "label": "Refund" }
  ]
}`,
};

export default schema;
