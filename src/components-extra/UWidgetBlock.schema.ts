import type { FenceBlockSchema } from '../utilities/PromptBuilder.js';

/** 위젯 펜스 — 본문은 u-widgets 선언(JSON) 하나다. */
const schema: FenceBlockSchema = {
  lang: 'u-widget',
  tag: 'u-widget-block',
  property: 'spec',
  as: 'json',
  description: `Draws a chart, a figure or a small table from numbers you have. Use only numbers from the conversation or from a tool — never made-up ones. A few numbers read better in a sentence.

Every declaration has \`widget\` and \`data\`, and may have \`title\`. \`"options": {"format": "number"}\` groups the digits of a figure. For charts, \`mapping\` names the fields of \`data\` to draw.

| widget | use | data and mapping |
|---|---|---|
| \`chart.bar\` | compare categories | rows; \`{x, y}\` — \`y\` may be a list of fields |
| \`chart.line\`, \`chart.area\` | a course over time | rows; \`{x, y}\` — \`y\` may be a list of fields |
| \`chart.pie\` | parts of a whole, six at most | rows; \`{label, value}\` |
| \`chart.scatter\` | two measures against each other | rows; \`{x, y}\` |
| \`chart.histogram\` | how values are spread | a list of numbers |
| \`chart.waterfall\` | what adds up to a change | rows; \`{x, y}\` |
| \`metric\` | one figure | \`{value, unit?, label?, change?, trend?}\`, \`trend\`: \`up\`, \`down\` or \`flat\` |
| \`stat-group\` | a few figures side by side | \`[{label, value, unit?}]\` |
| \`gauge\`, \`progress\` | a value within a range | \`{value}\` with \`options: {min, max, unit?}\` |
| \`status\` | states of several things | \`[{label, value, tone?}]\`, \`tone\`: \`ok\`, \`warn\`, \`alarm\` or \`idle\` |
| \`steps\` | how far something has come | \`[{label, status}]\`, \`status\`: \`done\`, \`active\`, \`pending\` or \`error\` |
| \`compose\` | several of these together | no \`data\`; \`layout\`: \`stack\`, \`row\` or \`grid\`, and \`children\` |

A plain table is written as a Markdown table, not as a widget. Buttons, forms, images and video are not drawn.`,
  example: `{
  "widget": "chart.bar",
  "title": "Orders by month",
  "data": [
    { "month": "Jan", "orders": 120 },
    { "month": "Feb", "orders": 150 }
  ],
  "mapping": { "x": "month", "y": "orders" }
}`,
};

export default schema;
