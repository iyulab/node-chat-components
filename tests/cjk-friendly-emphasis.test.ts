import { describe, it, expect } from 'vitest';
import { Marked } from 'marked';
import { cjkFriendlyEmphasis } from '../src/utilities/cjkFriendlyEmphasis.js';

/**
 * Emphasis next to Korean, Japanese or Chinese text. CommonMark does not let a closing `**` preceded by punctuation (a
 * code span's backtick, `)`, `」`) be followed by a letter, and in these languages the following particle or character
 * attaches without a space — so `**\`a.txt\`**입니다` showed its asterisks. The CJK-friendly rule treats a CJK character
 * next to the delimiter like punctuation for that test; Latin text keeps CommonMark behaviour.
 */
const on = new Marked({ gfm: true }).use(cjkFriendlyEmphasis());
const off = new Marked({ gfm: true });
const inline = (m: Marked, s: string) => m.parseInline(s) as string;

describe('CJK-friendly emphasis', () => {
  it.each([
    ['**`a.txt`**입니다', '<strong><code>a.txt</code></strong>입니다'],
    ['파일 이름은 **`orchard-plan-1205.txt`**입니다.', '파일 이름은 <strong><code>orchard-plan-1205.txt</code></strong>입니다.'],
    ['**a.txt**입니다', '<strong>a.txt</strong>입니다'],
    ['**`a.txt`** 입니다', '<strong><code>a.txt</code></strong> 입니다'],
    ['**「重要」**です', '<strong>「重要」</strong>です'],
    ['この**「重要」**です', 'この<strong>「重要」</strong>です'],
    ['**（注意）**请看', '<strong>（注意）</strong>请看'],
    ['请看**（注意）**。', '请看<strong>（注意）</strong>。'],
    // a citation written right after the emphasis: its place is held by private-use letters while the text is read
    ['**「a」**\uE0000\uE001, **6.3(%)**\uE0001\uE001입니다', '<strong>「a」</strong>\uE0000\uE001, <strong>6.3(%)</strong>\uE0001\uE001입니다'],
    ['한국어 *(기울임)*을 씁니다', '한국어 <em>(기울임)</em>을 씁니다'],
  ])('%s', (src, html) => {
    expect(inline(on, src)).toBe(html);
  });

  it('the first rows are what CommonMark alone leaves literal (the check is meaningful)', () => {
    expect(inline(off, '**`a.txt`**입니다')).toContain('**');
    expect(inline(off, '이것은**「重要」**')).toContain('**');
  });

  it.each([
    ['snake**case**', 'snake<strong>case</strong>'],
    ['a**中**b', 'a<strong>中</strong>b'],
    ['**bold**', '<strong>bold</strong>'],
    ['2 * 3 * 4', '2 * 3 * 4'],
    ['**`a.txt`**is', '**<code>a.txt</code>**is'],
    ['snake_case_name', 'snake_case_name'],
  ])('Latin text keeps CommonMark: %s', (src, html) => {
    expect(inline(on, src)).toBe(inline(off, src));
    expect(inline(on, src)).toBe(html);
  });
});
