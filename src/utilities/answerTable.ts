import { formatNumber } from '@iyulab/components/utilities/format';
import type { TableCell } from '../components/blocks/UTableBlock.js';
import type { AnswerColumn, DataAnswer } from '../types/Answer.js';

type Row = Readonly<Record<string, unknown>>;

/** `u-table-block` 에 넣을 것. */
export interface AnswerTable {
  headers: TableCell[];
  rows: TableCell[][];
  footer?: TableCell[];
}

const DATE_TIME = /^(\d{4}-\d\d-\d\d)T(\d\d:\d\d(?::\d\d)?)(?:\.\d+)?(Z|[+-]\d\d:?\d\d)?$/;

/** 사람이 읽을 글자. 시각이 없는 날짜는 날짜만, 숫자는 로캘의 자릿점으로 쓴다. */
function shown(value: unknown, column: AnswerColumn): string {
  if (value === null || value === undefined) return '';
  // 더하는 칸이 아니면 네 자리에는 자릿점을 찍지 않는다 — 연도(2026)일 수 있다.
  if (typeof value === 'number') return formatNumber(value, { maximumFractionDigits: 6, useGrouping: column.total === 'sum' ? 'always' : 'min2' });
  if (typeof value === 'object') return JSON.stringify(value);
  const text = String(value);
  const time = DATE_TIME.exec(text);
  if (!time) return text;
  const [, date, clock, zone] = time;
  return !zone && /^00:00(:00)?$/.test(clock) ? date : `${date} ${clock}${zone ?? ''}`;
}

const raw = (value: unknown): string | number | undefined => (typeof value === 'number' || typeof value === 'string' ? value : undefined);

/** 답의 자료를 표로 — 코드 칸은 이름 아래로 접고, 합계 줄은 칸 정보가 있을 때만 낸다. 그릴 칸이 없으면 `undefined`. */
export function answerTable(data: DataAnswer, totalLabel: string): AnswerTable | undefined {
  const all = (data.columns ?? []).map((c): AnswerColumn => (typeof c === 'string' ? { name: c } : c));
  const byName = new Map(all.map((c) => [c.name, c]));
  const named = (c: AnswerColumn) => (c.nameColumn !== undefined && c.nameColumn !== c.name ? byName.get(c.nameColumn) : undefined);
  const folded = new Set(all.map((c) => named(c)?.name));
  const columns = all.filter((c) => !folded.has(c.name));
  const rows = data.rows ?? [];
  if (!columns.length || !rows.length) return undefined;

  const align = (c: AnswerColumn): TableCell['align'] =>
    c.total !== undefined || (!named(c) && rows.some((r) => typeof r[c.name] === 'number') && rows.every((r) => r[c.name] == null || typeof r[c.name] === 'number'))
      ? 'right' : null;
  const cell = (row: Row, c: AnswerColumn): TableCell => {
    const name = named(c);
    const code = shown(row[c.name], c);
    // 이름이 없는 코드는 코드만 보인다.
    if (name && row[name.name] != null && row[name.name] !== '') return { text: shown(row[name.name], name), detail: code, align: align(c) };
    return { text: code, value: raw(row[c.name]), align: align(c) };
  };
  return {
    headers: columns.map((c) => {
      const label = c.label ?? named(c)?.label ?? c.name;
      return { text: c.unit ? `${label} (${c.unit})` : label, align: align(c), ...(named(c) && { detail: c.name }) };
    }),
    rows: rows.map((row) => columns.map((c) => cell(row, c))),
    footer: footerOf(data, columns, rows, totalLabel, align),
  };
}

function footerOf(data: DataAnswer, columns: AnswerColumn[], rows: readonly Row[], label: string, align: (c: AnswerColumn) => TableCell['align']): TableCell[] | undefined {
  const totalOf = (c: AnswerColumn): unknown => {
    if (c.total !== 'sum') return undefined;
    if (data.totals && Object.hasOwn(data.totals, c.name)) return data.totals[c.name];
    // 받은 행이 전부일 때만 더한다 — 잘린 표에서 더한 값은 틀린 합계다.
    if (data.truncated || !rows.every((r) => r[c.name] == null || typeof r[c.name] === 'number')) return undefined;
    const sum = rows.reduce((n, r) => n + ((r[c.name] as number | null | undefined) ?? 0), 0);
    return Number(sum.toPrecision(15));
  };
  const totals = columns.map(totalOf);
  if (totals.every((t) => t == null)) return undefined;
  return columns.map((c, i) => {
    if (totals[i] != null) return { text: shown(totals[i], c), value: raw(totals[i]), align: align(c) };
    return i === 0 ? { text: label, align: null } : { text: '—', value: '', align: align(c) };
  });
}

/**
 * 글에서 표시할 낱말 — 자료에 있는 값과 이름. 두 자리까지의 정수는 뺀다: «11월» · «상위 5곳» 의 수가 어느 칸의 수와 우연히 같으면
 * 자료에 없는 말이 근거가 있는 것처럼 보인다.
 */
export function evidenceIn(data: DataAnswer): string[] {
  const words = new Set<string>();
  for (const value of [...(data.rows ?? []).flatMap((row) => Object.values(row)), ...Object.values(data.totals ?? {})]) {
    if (typeof value === 'number' ? Number.isInteger(value) && Math.abs(value) < 100 : typeof value !== 'string') continue;
    // 글은 늘어난 것을 «+18%» 가 아니라 «18%» 로 쓴다.
    const word = String(value).trim().replace(/^\+/, '');
    if (word.length > 1 && !/^[-−]?\d{1,2}$/.test(word)) words.add(word);
  }
  return [...words];
}
