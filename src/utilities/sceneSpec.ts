import type * as engineering from '@iyulab/u-scene/engineering';

/**
 * 답 글이 부를 수 있는 그림 — 엔진의 프리셋 이름에서 `Diagram` 을 뺀 것.
 *
 * `scallopSection` 은 빠진다: 그 모델은 글자를 짓는 함수를 받아서 JSON 으로 쓸 수 없다.
 */
export const PRESETS = [
  'angle', 'bendSection', 'boxLayout', 'compositeSection', 'curve', 'floorPlan', 'gearMesh', 'leaningMember', 'normalCurve',
  'posture', 'rectSection', 'ringSection', 'threadProfile',
] as const;
export type ScenePreset = (typeof PRESETS)[number];

type Model = Record<string, unknown>;
const isObject = (value: unknown): value is Model => typeof value === 'object' && value !== null && !Array.isArray(value);

/** 그릴 수 있는 선언이면 프리셋과 그 모델을, 아니면 이유를 돌려준다. */
export function readScene(value: unknown): { preset: ScenePreset; model: Model } | { refused: string } {
  if (!isObject(value) || typeof value.preset !== 'string') return { refused: 'a scene is an object with a "preset" name' };
  const preset = PRESETS.find((name) => name === value.preset);
  if (!preset) return { refused: `"${value.preset}" is not a preset an answer can draw` };
  // 손잡이는 앱의 입력을 움직이는 것이라 답 글에서는 이을 데가 없다.
  const { preset: _preset, handles: _handles, ...model } = value;
  if (preset === 'curve' && Array.isArray(model.markers)) {
    model.markers = model.markers.map((marker: unknown) => {
      if (!isObject(marker)) return marker;
      const { handle: _handle, ...rest } = marker;
      return rest;
    });
  }
  return { preset, model };
}

/** 프리셋 하나를 부른다. 모델이 맞지 않으면 엔진이 던지고, 그릴 것이 없으면 `null` 이다. */
export function buildScene(engine: typeof engineering, preset: ScenePreset, model: Model) {
  return (engine[`${preset}Diagram`] as (model: unknown) => ReturnType<typeof engineering.angleDiagram>)(model);
}
