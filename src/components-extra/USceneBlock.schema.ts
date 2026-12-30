import type { FenceBlockSchema } from '../utilities/PromptBuilder.js';

/** 공학 장면 펜스 — 본문은 프리셋 이름과 그 모델(JSON)이다. */
const schema: FenceBlockSchema = {
  lang: 'u-scene',
  tag: 'u-scene-block',
  property: 'scene',
  as: 'json',
  description: `Draws an engineering figure to scale: an angle, a section, a pallet load, a curve. Use it when a shape or a position explains a result better than words. To compare many numbers, use a chart instead.

One object: \`preset\` and the fields of that preset. Give numbers without units and in one unit. The figure calculates nothing: use only values that were given or calculated, never guessed ones. Every label is shown exactly as written, so write it finished, with its value and unit. \`title\` says in a few words what the figure shows; always give it. Colours are chosen for you.

| preset | shows | fields |
|---|---|---|
| \`angle\` | angles, 0 to 210° | \`rays: [{angleDeg, label, severity?}]\`; \`band?: {fromDeg, toDeg, label?, severity?}\` an allowed range; \`baselineLabel?\` |
| \`leaningMember\` | a ladder, brace or ramp against a wall | \`memberLength\`, \`baseDistance\`, \`height\` (they must close into a right triangle); \`labels: {length, height, base, angle}\`; \`band?: {fromDeg, toDeg, label}\` |
| \`bendSection\` | a bent sheet | \`thicknessMm\`, \`insideRadiusMm\`, \`bendAngleDeg\`, \`kFactor?\`; \`labels: {thickness, insideRadius, bendAngle, neutralAxis?}\` |
| \`rectSection\` | a slot in a plate, or a strip on a base | \`kind\`: \`opening\` or \`strip\`; \`widthMm\`, \`thicknessMm\`; \`labels: {width, thickness, ratio?}\` |
| \`ringSection\` | a pipe or a flange | \`outerDiameterMm\`, \`innerDiameterMm\`, \`boltCircleDiameterMm?\` with \`boltCount?\`; \`labels: {outer, inner, wall, notToScale}\` |
| \`compositeSection\` | an I, T or box section | \`width\`, \`height\`; \`rects: [{x, y, w, h}]\`, \`circles: [{cx, cy, r}]\` (may be empty), \`holeRects?\`, \`holeCircles?\`, from the top left; \`dims: [{key, x1, y1, x2, y2, orientation: "horizontal" or "vertical"}]\`; \`labels: {<key>: text}\` |
| \`threadProfile\` | a screw thread | \`pitchMm\`, \`threadAngleDeg\`, \`majorDiameterMm\`, \`minorDiameterMm?\`; \`labels: {pitch, angle, major, minor?}\` |
| \`gearMesh\` | one gear, or two that mesh | \`driver: {pitchDiameter}\`, \`driven?: {pitchDiameter}\`; \`labels: {driver, driven?, centerDistance?, notToScale}\` |
| \`boxLayout\` | boxes on a pallet, from above and the side | \`floorLength\`, \`floorWidth\`, \`boxes: [{x, y, length, width}]\` of one layer, \`layers\`, \`boxHeight\`, \`deckHeight?\`, \`limitHeight?\`; \`labels: {length, width, height, limit?}\` |
| \`floorPlan\` | lights or sprinklers spread over a room | \`roomLengthM\`, \`roomWidthM\`, \`fixtureCount\`; \`labels: {length, width}\` |
| \`normalCurve\` | a process against its limits | \`mean\`, \`sigma\`, \`lsl?\`, \`usl?\`; \`labels: {mean, sigma?, lsl?, usl?, outLow?, outHigh?}\` |
| \`curve\` | where one point is on a calculated curve | \`x\` and \`y\`: \`{min, max, label?, ticks?: [{value, label}]}\`; \`series: [{points: [{x, y}]}]\`, x increasing; \`references?: [{axis: "x" or "y", value, label?}]\`; \`markers?: [{x, y, label?}]\` |
| \`posture\` | a working posture from the side | \`trunkDeg\`, \`neckDeg\`, \`kneeDeg\`, \`upperArmDeg\`, \`lowerArmDeg\`, \`wristDeg\`; \`labels\`: a text for each of the six; \`severity?\`: for each of them |

\`severity\` is \`ok\`, \`warn\`, \`alarm\` or \`info\`.`,
  example: `{
  "preset": "leaningMember",
  "title": "A 4 m ladder with its foot 1 m from the wall",
  "memberLength": 4,
  "baseDistance": 1,
  "height": 3.873,
  "band": { "fromDeg": 70, "toDeg": 80, "label": "safe" },
  "labels": { "length": "4 m", "height": "3.87 m", "base": "1 m", "angle": "75.5°" }
}`,
};

export default schema;
