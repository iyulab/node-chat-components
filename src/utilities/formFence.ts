import type { Field, FormdownContent } from '@formdown/core';

/**
 * 모델이 쓴 서식에서 그려도 되는 것만 남긴다.
 *
 * 서식 엔진은 필드에 적힌 속성을 HTML 속성으로 그대로 옮긴다(`onfocus` · `formaction` · `style`). 페이지의 개발자가 쓴 서식을
 * 전제로 한 것이라, 답 글의 서식은 읽어 낸 필드에서 아래 것만 골라 **새로 쓴 서식**으로 넘긴다 — 원문은 엔진에 닿지 않는다.
 */
const TYPES: ReadonlySet<string> = new Set([
  'text', 'textarea', 'email', 'tel', 'url', 'number', 'range', 'date', 'time', 'datetime-local', 'month', 'week',
  'select', 'radio', 'checkbox',
]);
/** 누르는 것 — 보내는 단추는 블록이 하나 둔다. */
const ACTIONS: ReadonlySet<string> = new Set(['submit', 'reset', 'button', 'image']);
const ATTRIBUTES = ['min', 'max', 'step', 'minlength', 'maxlength', 'rows', 'switch'] as const;

/** 읽은 글에서 필드와 묶음이 있던 자리. */
const PLACE = /<!--FORMDOWN_(FIELD|GROUP_START|GROUP_END)_(.*?)-->/g;

export interface ReadForm {
  /** 서식 위에 글자로 보일 것 — 제목과, 필드가 아닌 줄. */
  intro: string[];
  /** 적힌 차례 그대로. `section` 은 그 필드가 놓인 묶음의 이름이다. */
  fields: (Field & { section?: string })[];
}

/** 그려도 되는 서식이면 거른 것을, 아니면 이유를 돌려준다. */
export function readForm(parsed: FormdownContent): ReadForm | { refused: string } {
  const wrong = parsed.diagnostics?.find((d) => d.severity === 'error');
  if (wrong) return { refused: wrong.message };

  const form: ReadForm = { intro: [], fields: [] };
  let section: string | undefined;
  for (const line of parsed.markdown.split('\n')) {
    for (const [, what, id] of line.matchAll(PLACE)) {
      if (what === 'GROUP_START') section = parsed.groupDeclarations?.find((g) => g.id === id)?.label;
      else if (what === 'GROUP_END') section = undefined;
      else {
        const field = parsed.forms[Number(id)];
        if (ACTIONS.has(field.type) || ACTIONS.has(String(field.attributes?.type))) continue;
        if (!TYPES.has(field.type)) return { refused: `an answer cannot ask for a "${field.type}" field` };
        if (field.name in Object.prototype) return { refused: `"${field.name}" cannot be the name of a field` };
        if (form.fields.some((f) => f.name === field.name)) return { refused: `two fields are named "${field.name}"` };
        form.fields.push({ ...safeField(field), section });
      }
    }
    const text = line.replace(PLACE, '').trim();
    // 필드로 읽히지 않은 필드 — 빠뜨린 채 물으면 답이 모자란다.
    if (/^@[\w[{]/.test(text)) return { refused: `this line is not a field: ${text}` };
    if (/^<table/i.test(text)) return { refused: 'fields in a table are not drawn' };
    const heading = /^(#{1,6})\s+(.+)$/.exec(text);
    if (heading && (heading[1].length > 1 || form.fields.length > 0)) section = heading[2];
    else if (text) form.intro.push(heading ? heading[2] : text);
  }
  return form.fields.length ? form : { refused: 'there is no field in the form' };
}

function safeField(field: Field): Field {
  const { name, type, label, required, placeholder, description, errorMessage, options, allowOther, otherLabel, content, conditions, compute } = field;
  // 브라우저가 채워 주지 않는다 — 모델이 `email` 이라고 이름 지은 칸에 그 사람의 주소가 저절로 들어가면 안 된다.
  const attributes: Record<string, unknown> = { autocomplete: 'off' };
  for (const key of ATTRIBUTES) {
    const value = field.attributes?.[key];
    if (typeof value === 'number' || typeof value === 'boolean' || (typeof value === 'string' && /^[\w:.-]*$/.test(value))) attributes[key] = value;
  }
  const value = ['string', 'number', 'boolean'].includes(typeof field.value) ? field.value : undefined;
  return { name, type, label, required, placeholder, description, errorMessage, options, allowOther, otherLabel, content, conditions, compute, value, attributes };
}

/** 거른 필드로 새로 쓴 서식. `format` 은 엔진의 `formatField`. */
export function writeForm(form: ReadForm, format: (field: Field) => string): string {
  const lines: string[] = [];
  let open: string | undefined;
  for (const { section, ...field } of form.fields) {
    if (section && section !== open) lines.push(`## [${section.replace(/[[\]]/g, ' ').trim()}]`);
    open = section;
    lines.push(format(field));
  }
  return lines.join('\n');
}

export interface AnswerWords {
  yes: string;
  no: string;
}

/**
 * 적은 것을 사람이 읽고 고칠 수 있는 글로 — 한 줄에 하나, «이름: 값». 비운 칸과 조건으로 숨은 칸은 빠진다.
 *
 * @param hidden 지금 조건으로 숨은 칸인가 — 값은 남아 있어도 사람이 본 답이 아니다
 */
export function writeAnswers(form: ReadForm, data: Readonly<Record<string, unknown>>, hidden: (name: string) => boolean, words: AnswerWords): string {
  const lines: string[] = [];
  for (const field of form.fields) {
    if (hidden(field.name)) continue;
    const shown = (value: unknown) => field.options?.find((o) => o.value === String(value))?.label ?? String(value);
    const raw = data[field.name];
    let text: string;
    if (field.type === 'checkbox' && !field.options) text = raw === true || raw === 'true' ? words.yes : words.no;
    else text = (Array.isArray(raw) ? raw : [raw]).filter((v) => v !== undefined && v !== null && v !== '').map(shown).join(', ').trim();
    if (!text) continue;
    const name = (field.type === 'checkbox' && !field.options && field.content) || field.label || field.name;
    lines.push(text.includes('\n') ? `${name}:\n${text}` : `${name}: ${text}`);
  }
  return lines.join('\n');
}
