/** 모델에게 알리는 도식 종류 · 위젯마다 하나 — 알린 모양이 실제로 그려지는지 시험이 전부 그려 본다. */
export const DIAGRAMS: Record<string, unknown>[] = [
  { kind: 'flow', title: '반품 처리', lang: 'ko', items: [{ label: '접수' }, { label: '검수', status: 'warning' }, { label: '환불', emphasis: 'primary' }] },
  { kind: 'flow', view: 'cycle', items: [{ label: 'Plan' }, { label: 'Do' }, { label: 'Check' }, { label: 'Act' }] },
  { kind: 'flow', view: 'funnel', items: [{ label: 'Visit' }, { label: 'Cart' }, { label: 'Paid' }] },
  { kind: 'flow', view: 'swimlane', items: [{ actor: 'Shop', label: 'Order' }, { actor: 'Store', label: 'Pack' }] },
  { kind: 'hierarchy', nodes: [{ label: 'Head' }, { label: 'A', parent: 'Head' }, { label: 'B', parent: 'Head' }] },
  { kind: 'hierarchy', view: 'fishbone', title: 'Late', nodes: [{ label: 'People' }, { label: 'Tools' }, { label: 'Old', parent: 'Tools' }] },
  { kind: 'hierarchy', view: 'mind_map', nodes: [{ label: 'Core' }, { label: 'One', parent: 'Core' }, { label: 'Two', parent: 'Core' }] },
  { kind: 'hierarchy', view: 'decision', nodes: [{ label: 'New?' }, { label: 'Try it', parent: 'New?', answer: 'yes' }, { label: 'Keep', parent: 'New?', answer: 'no' }] },
  { kind: 'timeline', events: [{ date: '2026-01', label: 'Start' }, { start: '2026-02', end: '2026-04', label: 'Trial' }] },
  { kind: 'state', states: [{ id: 'a', label: 'Open', role: 'initial' }, { id: 'b', label: 'Closed', role: 'terminal' }], transitions: [{ from: 'a', to: 'b', trigger: 'paid' }] },
  { kind: 'system', groups: [{ id: 'g', label: 'Inside' }], nodes: [{ id: 'x', label: 'App', group: 'g' }, { id: 'y', label: 'User' }], links: [{ from: 'y', to: 'x', label: 'asks' }] },
  { kind: 'comparison', columns: [{ label: 'Speed' }, { label: 'Cost' }], rows: [{ label: 'A', cells: ['fast', 'high'] }, { label: 'B', cells: ['slow', 'low'] }] },
  { kind: 'tier', items: [{ label: 'Top' }, { label: 'Middle' }, { label: 'Base' }] },
  { kind: 'tier', view: 'concentric', items: [{ label: 'Core' }, { label: 'Outer' }] },
  { kind: 'hub_spoke', center: 'Hub', spokes: [{ label: 'A' }, { label: 'B' }, { label: 'C' }] },
  { kind: 'matrix', x_axis: 'Worth', y_axis: 'Rush', quadrants: ['top-left', 'top-right', 'bottom-left', 'bottom-right'].map((position) => ({ label: position, position })) },
  { kind: 'venn', sets: [{ label: 'A' }, { label: 'B' }], intersections: [{ sets: ['A', 'B'], label: 'Both' }] },
];

const months = [{ month: 'Jan', a: 12, b: 7 }, { month: 'Feb', a: 18, b: 9 }, { month: 'Mar', a: 15, b: 11 }];

export const WIDGETS: Record<string, unknown>[] = [
  { widget: 'chart.bar', title: '월별 주문', data: months, mapping: { x: 'month', y: ['a', 'b'] } },
  { widget: 'chart.line', data: months, mapping: { x: 'month', y: ['a', 'b'] } },
  { widget: 'chart.area', data: months, mapping: { x: 'month', y: 'a' } },
  { widget: 'chart.pie', data: months, mapping: { label: 'month', value: 'a' } },
  { widget: 'chart.scatter', data: months, mapping: { x: 'a', y: 'b' } },
  { widget: 'chart.histogram', data: [1, 2, 2, 3, 3, 3, 4, 4, 5] },
  { widget: 'chart.waterfall', data: [{ item: 'In', amount: 50 }, { item: 'Out', amount: -20 }], mapping: { x: 'item', y: 'amount' } },
  { widget: 'metric', data: { value: 1284, unit: '건', label: '주문', change: 12.5, trend: 'up' } },
  { widget: 'stat-group', data: [{ label: '주문', value: 1284, unit: '건' }, { label: '반품', value: 12, unit: '건' }], options: { format: 'number' } },
  { widget: 'gauge', data: { value: 73 }, options: { min: 0, max: 100, unit: '%' } },
  { widget: 'progress', data: { value: 65 }, options: { min: 0, max: 100, unit: '%' } },
  { widget: 'status', data: [{ label: '1호기', value: '가동', tone: 'ok' }, { label: '2호기', value: '점검', tone: 'warn' }] },
  { widget: 'steps', data: [{ label: '모으기', status: 'done' }, { label: '셈', status: 'active' }, { label: '쓰기', status: 'pending' }] },
  { widget: 'compose', layout: 'grid', children: [{ widget: 'metric', data: { value: 42 } }, { widget: 'chart.bar', data: months, mapping: { x: 'month', y: 'a' } }] },
];

/** 답 글에 흔한 mermaid 종류 — 이름은 우리가 부르는 말이다. */
export const MERMAID: Record<string, string> = {
flowchart:'flowchart LR\n  A[접수] --> B{검수}\n  B -->|통과| C[환불]\n  B -->|실패| D[돌려보냄]\n  classDef hot fill:#f96,stroke:#333\n  class B hot',
sequence:'sequenceDiagram\n  participant A as 사용자\n  participant B as 서버\n  A->>B: 묻기\n  B-->>A: 답',
class:'classDiagram\n  Animal <|-- Duck\n  Animal : +int age\n  Animal: +isMammal()',
state:'stateDiagram-v2\n  [*] --> 열림\n  열림 --> 닫힘 : 결제\n  닫힘 --> [*]',
er:'erDiagram\n  CUSTOMER ||--o{ ORDER : places\n  ORDER { int id string name }',
gantt:'gantt\n  title 일정\n  dateFormat YYYY-MM-DD\n  section 준비\n  설계 :a1, 2026-01-01, 10d\n  구현 :after a1, 20d',
pie:'pie title 비율\n  "가" : 40\n  "나" : 60',
mindmap:'mindmap\n  root((중심))\n    하나\n    둘',
timeline:'timeline\n  title 연혁\n  2024 : 시작\n  2025 : 확장',
gitgraph:'gitGraph\n  commit\n  branch dev\n  commit\n  checkout main\n  merge dev',
journey:'journey\n  title 하루\n  section 아침\n    출근: 3: 나\n    회의: 2: 나, 너',
quadrant:'quadrantChart\n  title Q\n  x-axis Low --> High\n  y-axis Low --> High\n  A: [0.3, 0.6]',
xychart:'xychart-beta\n  title "매출"\n  x-axis ["1월", "2월", "3월"]\n  y-axis "억" 0 --> 10\n  bar [3, 5, 8]',
sankey:'sankey-beta\n\nA,B,10\nA,C,5',
kanban:'kanban\n  할일\n    [문서 쓰기]\n  끝\n    [시험]',
block:'block-beta\n  columns 2\n  a["가"] b["나"]',
architecture:'architecture-beta\n  group api(cloud)[API]\n  service db(database)[DB] in api\n  service s(server)[Server] in api\n  db:L -- R:s',
};

/** `u-scene` 로 부를 수 있는 그림 — 프리셋마다 하나. */
export const SCENES: Record<string, unknown>[] = [
  { preset: 'angle', title: '사다리 각도', rays: [{ angleDeg: 75.5, label: '75.5°', severity: 'ok' }], band: { fromDeg: 70, toDeg: 80, label: '안전' }, baselineLabel: '바닥' },
  { preset: 'leaningMember', title: '사다리', memberLength: 4, baseDistance: 1, height: 3.873, band: { fromDeg: 70, toDeg: 80, label: '안전' }, labels: { length: '4 m', height: '3.87 m', base: '1 m', angle: '75.5°' } },
  { preset: 'bendSection', title: '굽힘', thicknessMm: 2, insideRadiusMm: 3, bendAngleDeg: 90, kFactor: 0.42, labels: { thickness: 't 2 mm', insideRadius: 'R3', bendAngle: '90°', neutralAxis: '중립축' } },
  { preset: 'rectSection', title: '슬롯', kind: 'opening', widthMm: 6, thicknessMm: 3, labels: { width: '6 mm', thickness: '3 mm', ratio: '2 : 1' } },
  { preset: 'ringSection', title: '플랜지', outerDiameterMm: 200, innerDiameterMm: 100, boltCircleDiameterMm: 160, boltCount: 8, labels: { outer: '바깥 200 mm', inner: '안 100 mm', wall: '벽 50 mm', notToScale: '비율 아님' } },
  { preset: 'compositeSection', title: 'H 형강', width: 200, height: 200, rects: [{ x: 0, y: 0, w: 200, h: 12 }, { x: 0, y: 188, w: 200, h: 12 }, { x: 96, y: 12, w: 8, h: 176 }], circles: [], dims: [{ key: 'h', x1: 200, y1: 0, x2: 200, y2: 200, orientation: 'vertical' }], labels: { h: '200 mm' } },
  { preset: 'threadProfile', title: 'M10 나사', pitchMm: 1.5, threadAngleDeg: 60, majorDiameterMm: 10, minorDiameterMm: 8.376, labels: { pitch: '1.5 mm', angle: '60°', major: '10 mm', minor: '8.376 mm' } },
  { preset: 'gearMesh', title: '기어 한 쌍', driver: { pitchDiameter: 40 }, driven: { pitchDiameter: 80 }, labels: { driver: 'z 20', driven: 'z 40', centerDistance: '60 mm', notToScale: '비율 아님' } },
  { preset: 'boxLayout', title: '팔레트', floorLength: 1100, floorWidth: 1100, boxes: [0, 1].flatMap((i) => [0, 1, 2].map((j) => ({ x: i * 550, y: j * 360, length: 550, width: 360 }))), layers: 4, boxHeight: 300, deckHeight: 150, limitHeight: 1500, labels: { length: '1,100 mm', width: '1,100 mm', height: '1,350 mm', limit: '한계 1,500 mm' } },
  { preset: 'floorPlan', title: '조명 배치', roomLengthM: 12, roomWidthM: 8, fixtureCount: 12, labels: { length: '12 m', width: '8 m' } },
  { preset: 'normalCurve', title: '공정 능력', mean: 10, sigma: 0.1, lsl: 9.7, usl: 10.25, labels: { mean: '10.00', sigma: 'σ 0.10', lsl: '하한 9.70', usl: '상한 10.25', outHigh: '0.6%' } },
  { preset: 'curve', title: '압력 손실', x: { min: 0, max: 4, label: '유량 (m³/h)', ticks: [0, 2, 4].map((value) => ({ value, label: String(value) })) }, y: { min: 0, max: 16, label: '손실 (kPa)', ticks: [0, 8, 16].map((value) => ({ value, label: String(value) })) }, series: [{ points: [0, 1, 2, 3, 4].map((x) => ({ x, y: x * x })) }], references: [{ axis: 'y', value: 12, label: '한계 12' }], markers: [{ x: 3, y: 9, label: '9 kPa' }] },
  { preset: 'posture', title: '작업 자세', trunkDeg: 40, neckDeg: 15, kneeDeg: 10, upperArmDeg: 50, lowerArmDeg: 60, wristDeg: 10, labels: { trunkDeg: '몸통 40°', neckDeg: '목 15°', kneeDeg: '무릎 10°', upperArmDeg: '위팔 50°', lowerArmDeg: '아래팔 60°', wristDeg: '손목 10°' }, severity: { trunkDeg: 'warn' } },
];
