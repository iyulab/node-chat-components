import type { KatexRenderer } from './markedKatex.js';
import { LazyModule } from './LazyModule.js';

/** 수식 조판기(KaTeX) — 수식이 처음 나올 때 불러온다. */
export const mathRenderer = new LazyModule<KatexRenderer>(
  async () => (await import('katex')).default,
  'The math renderer did not load; formulas are shown as their TeX source.',
);
