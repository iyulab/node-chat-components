import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * An element imported on its own must not reach highlight.js: a bundler follows dynamic imports too, so even a highlighter
 * that loads on first use ends up in the build output — with its chunk and the outside address in its warning. The app
 * turns colours on by importing the `code-highlighting` entry; the barrel brings that entry with it.
 *
 * The walk follows every relative import (static, dynamic, re-export) from the source and records the bare specifiers
 * it meets. Type-only imports are skipped — they leave no code behind.
 */
const src = resolve(dirname(fileURLToPath(import.meta.url)), '../src');

function reached(entry: string): Set<string> {
  const seen = new Set<string>();
  const bare = new Set<string>();
  const visit = (file: string) => {
    if (seen.has(file)) return;
    seen.add(file);
    // 주석 안의 예제 import 는 코드가 아니다 — 지우고 읽는다.
    const code = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    const specifiers = [
      ...code.matchAll(/^\s*(?:import|export)(?!\s+type\b)[^'";]*?from\s*['"]([^'"]+)['"]/gm),
      ...code.matchAll(/^\s*import\s*['"]([^'"]+)['"]/gm),
      ...code.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g),
    ].map((m) => m[1]);
    for (const spec of specifiers) {
      if (!spec.startsWith('.')) {
        bare.add(spec);
        continue;
      }
      const ts = resolve(dirname(file), spec).replace(/\.js$/, '.ts');
      if (existsSync(ts)) visit(ts);
    }
  };
  visit(resolve(src, entry));
  return bare;
}
const highlightJs = (specs: Set<string>) => [...specs].filter((s) => s.startsWith('highlight.js'));

describe('the code highlighter is opt-in', () => {
  it.each(['components/blocks/UMarkedBlock.ts', 'components/blocks/UCodeBlock.ts'])(
    '🔴%s alone does not reach highlight.js',
    (entry) => {
      expect(highlightJs(reached(entry))).toEqual([]);
    },
  );

  it('the code-highlighting entry reaches it', () => {
    expect(highlightJs(reached('code-highlighting.ts'))).not.toEqual([]);
  });

  it('the barrel brings the code-highlighting entry', () => {
    expect(highlightJs(reached('index.ts'))).not.toEqual([]);
  });

  it('math still loads on first use from the element (not opt-in)', () => {
    expect(reached('components/blocks/UMarkedBlock.ts').has('katex')).toBe(true);
  });
});
