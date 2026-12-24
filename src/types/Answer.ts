/** 표의 칸 하나에 대해 원천이 아는 것. 이름만 알면 글자 하나로 준다. */
export interface AnswerColumn {
  /** `rows` 의 열쇠 */
  name: string;
  /** 머리에 보일 낱말. 없으면 `name` */
  label?: string;
  /** 단위 — 머리에 붙는다(«매출 (원)») */
  unit?: string;
  /** 더할 수 있는 칸이면 `sum`, 비율 · 단가처럼 더하면 뜻이 없는 숫자 칸이면 `null`. 어느 칸에도 없으면 합계 줄이 없다. */
  total?: 'sum' | null;
  /** 이 칸은 코드이고 그 이름은 이 이름의 칸에 있다 — 이름 아래 코드로 한 칸에 그린다. */
  nameColumn?: string;
}

/** 자료를 조회해 만든 답 — 글이 말하는 것의 근거인 표와, 그 표를 어떻게 읽을지. */
export interface DataAnswer {
  /**
   * 답이 어떻게 끝났는가. `unverified` 는 글을 거둔 것이라 경고로, `no_views` 는 안내로 보인다. 나머지와 모르는 값은
   * 글과 표를 그대로 보인다.
   */
  outcome?: string;
  columns?: readonly (string | AnswerColumn)[];
  rows?: readonly Readonly<Record<string, unknown>>[];
  /** 행이 더 있다 — `rows` 는 앞부분이다. */
  truncated?: boolean;
  /** 전체 행 수 */
  rowCount?: number;
  /** 칸 이름 → 전체 행의 합계. 잘린 표의 합계는 이것이 있을 때만 보인다. */
  totals?: Readonly<Record<string, unknown>>;
  /** 답이 한정된 기간(`yyyy-MM-dd`, 양끝 포함) */
  period?: { from: string; to: string } | null;
  /** 물어본 기간에 오늘이 들어 있고 답은 지금 상태다. */
  periodIsNow?: boolean;
  /** 물어본 기간으로 한정되지 않은 답이다. */
  periodIgnored?: boolean;
  /** 이어서 물을 것 */
  followUps?: readonly string[];
  /** 여러 가지를 물었을 때 갈래마다의 답 */
  parts?: readonly (Omit<DataAnswer, 'parts'> & { question: string; text?: string })[];
}

/** 문서에서 찾은 구절 하나 */
export interface AnswerPassage {
  /** 글이 `[n]` 으로 부르는 번호 */
  n: number;
  title: string;
  heading?: string | null;
  content: string;
  documentId?: string;
}

/** 문서에서 찾아 만든 답 — 글의 `[n]` 이 구절을 가리킨다. */
export interface DocumentAnswer {
  /** `unverified` 는 글을 거둔 것이라 경고로 보인다. 나머지와 모르는 값은 글과 구절을 그대로 보인다. */
  outcome?: string;
  citations?: readonly AnswerPassage[];
  /** 글이 실제로 인용한 번호 */
  cited?: readonly number[];
}
