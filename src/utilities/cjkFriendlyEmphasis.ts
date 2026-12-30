import { Tokenizer, type MarkedExtension } from "marked";

/**
 * A Korean, Japanese or Chinese character — the scripts that attach a particle or the next character without a space.
 * (Fullwidth punctuation such as `「」（）。` is already punctuation to CommonMark.)
 */
const CJK = /\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}/u.source;
/** The letters that hold the place of a citation (`HtmlPlaceholder`). `**「a」**[1]` closed at the `[` before it became one. */
const PLACEHOLDER = "\\uE000\\uE001";
/** What counts as punctuation for the flanking test when the other side of the run is punctuation. */
const YIELDING = CJK + PLACEHOLDER;
/** Punctuation as CommonMark counts it (Unicode P and S), less the delimiters themselves. */
const PUNCT = /(?:(?![*_~])[\p{P}\p{S}])/u.source;
/** A CJK character on one side of a delimiter run whose other side is punctuation. */
const BESIDE_PUNCT_RUN = new RegExp(`(?<=${PUNCT}[*_]+)[${YIELDING}]|[${YIELDING}](?=[*_]+${PUNCT})`, "gu");
const CJK_CHAR = new RegExp(`^[${YIELDING}]$`, "u");
const RUN_BEFORE_PUNCT = new RegExp(`^[*_]+${PUNCT}`, "u");
/** What a masked CJK character becomes — punctuation the delimiter scanner already uses for its own masks. */
const AS_PUNCT = "+";

/**
 * CJK-friendly emphasis for marked: `**\`a.txt\`**입니다`, `**「重要」**です` and `请看**（注意）**。` are emphasis.
 *
 * CommonMark's flanking rule does not let a delimiter run with punctuation on one side and a letter on the other both
 * open and close, so when a CJK character follows a closing run (or precedes an opening one) that has punctuation on
 * its other side, the asterisks stayed on the page. Following the CJK-friendly amendment proposed for CommonMark, such a
 * character counts as punctuation for the flanking test. Only that case changes: a CJK character next to a run that
 * has a letter or a space on its other side already flanks as CommonMark wants, and text with no CJK character is not
 * touched.
 */
export function cjkFriendlyEmphasis(): MarkedExtension {
  return {
    hooks: {
      // The scanner looks for the closing run in this masked copy; the text itself is cut from the source.
      emStrongMask: (src) => src.replace(BESIDE_PUNCT_RUN, (ch) => AS_PUNCT.repeat(ch.length)),
    },
    tokenizer: {
      // The opening run reads the character before it from the source, not from the masked copy.
      emStrong(src, maskedSrc, prevChar) {
        const prev = prevChar && CJK_CHAR.test(prevChar) && RUN_BEFORE_PUNCT.test(src) ? AS_PUNCT : prevChar;
        return Tokenizer.prototype.emStrong.call(this, src, maskedSrc, prev);
      },
    },
  };
}
