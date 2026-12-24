import type { FileBlockItem } from "../types/BlockItem.js";
import type { PromptPick } from "../types/PromptPicker.js";

/**
 * `send` 이벤트의 detail 페이로드.
 * - `value`: 사용자가 입력한 텍스트 (trim된 원본, 빈 문자열일 수 있음)
 * - `files`: 첨부된 파일 목록 (있는 경우)
 * - `picks`: 글에서 부른 것, 글에 선 차례로 (`pickers` 를 준 입력창만). 자리는 `value` 안의 자리다
 */
export interface SendEventDetail {
  value: string;
  files?: FileBlockItem[];
  picks?: PromptPick[];
}
export type SendEvent = CustomEvent<SendEventDetail>;

declare global {
  interface HTMLElementEventMap {
    'send': SendEvent;
  }
}
