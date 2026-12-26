/** 입력창에서 고를 수 있는 항목 하나 — 그것이 사람인지 명령인지는 부품이 모른다. */
export interface PromptPickItem {
  /** 앱이 알아보는 열쇠 — 이름이 같은 둘도 이것으로 갈린다. */
  key: string;
  /** 보이는 이름이자 글에 들어가는 글자. */
  name: string;
  /** 이름 아래 덧붙이는 말(주소 · 하는 일). 찾을 때도 본다. */
  note?: string;
  /** 오른쪽에 서는 종류 낱말(«사람» · «에이전트»). */
  kind?: string;
  /** 이름 말고도 손으로 쳐서 부를 수 있는 글자(아이디 · 영문 이름). 찾을 때도 본다. */
  aliases?: string[];
  /** 앞에 서는 아이콘 이름. 없으면 이름의 첫 글자가 선다. */
  icon?: string;
  /** `icon` 의 아이콘 라이브러리. */
  iconLib?: string;
  /** 앞에 서는 그림의 주소. `icon` 보다 먼저다. */
  image?: string;
}

/** 여는 글자 하나와 그 목록. */
export interface PromptPicker {
  /** 목록을 여는 글자 — `@` · `/`. */
  sign: string;
  /** 고를 수 있는 것. */
  items: PromptPickItem[];
  /** 목록의 접근성 이름(«부를 상대» · «명령»). */
  label?: string;
  /**
   * 여는 자리.
   * - `word`(기본): 글의 처음이나 빈칸 · 여는 괄호 · 따옴표 뒤. 맞는 것이 없으면 그렇게 알린다.
   * - `start`: 글의 맨 앞에서만. 맞는 것이 없으면 그냥 글이다(`/etc/hosts`).
   */
  at?: 'word' | 'start';
}

/** 글 안의 고른 것 하나 — `value.slice(start, end)` 가 여는 글자까지 포함한 그 자리다. */
export interface PromptPick {
  sign: string;
  key: string;
  name: string;
  start: number;
  end: number;
}
