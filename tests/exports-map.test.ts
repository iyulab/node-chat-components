import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';

/**
 * The public paths are the named subpaths in `exports`, not the file layout. Every element that the package root or
 * `/extra` registers has `./<name>` (its class name without the `U`), every utility the root exports has
 * `./utilities/<name>`, and every target is a source module that exists. A wildcard over the build output would make each
 * file name a public contract again.
 */
const ROOT = resolve(__dirname, '..');
const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf-8'));
const exportsMap = pkg.exports as Record<string, unknown>;
const barrel = readFileSync(resolve(ROOT, 'src/index.ts'), 'utf-8');
const extra = readFileSync(resolve(ROOT, 'src/extra.ts'), 'utf-8');
const kebab = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

const modules = (source: string) => [...source.matchAll(/^export (?:\*|\{[^}]*\}) from '\.\/(.+)\.js';/gm)].map(m => m[1]);
const missing = (paths: string[], key: (name: string) => string) =>
  paths.filter(path => exportsMap[key(path.split('/').pop()!)] !== `./src/${path}.js`);

describe('exports — named subpaths', () => {
  it('has no wildcard over the build output', () => {
    expect(Object.keys(exportsMap).filter(k => k.startsWith('./dist'))).toEqual([]);
  });

  it('gives every element of the root and of /extra its own subpath, pointing at the module that registers it', () => {
    const elements = [...modules(barrel), ...modules(extra)].filter(path => path.startsWith('components'));
    expect(elements.length).toBeGreaterThan(20);
    expect(missing(elements, name => `./${kebab(name.replace(/^U/, ''))}`)).toEqual([]);
  });

  it('gives every utility the root exports a ./utilities/ subpath', () => {
    const utilities = modules(barrel).filter(path => path.startsWith('utilities/'));
    expect(utilities.length).toBeGreaterThan(10);
    expect(missing(utilities, name => `./utilities/${kebab(name)}`)).toEqual([]);
  });

  it('points every source subpath at a module that exists', () => {
    const targets = Object.entries(exportsMap).filter(([, v]) => typeof v === 'string' && v.startsWith('./src/')) as [string, string][];
    expect(targets.filter(([, v]) => !existsSync(resolve(ROOT, v.replace(/\.js$/, '.ts')))).map(([k]) => k)).toEqual([]);
  });
});

describe('/fences', () => {
  it('reaches no element and no engine: a server without a browser reads it', () => {
    const seen = new Set<string>();
    const walk = (file: string) => {
      if (seen.has(file)) return;
      seen.add(file);
      const source = readFileSync(file, 'utf-8');
      for (const [, name] of source.matchAll(/^(?:import|export) (?!type )[^;]*?from '([^']+)'/gm)) {
        expect(name, `${file} → ${name}`).toMatch(/^\./);
        walk(resolve(file, '..', name.replace(/\.js$/, '.ts')));
      }
    };
    walk(resolve(ROOT, 'src/fences.ts'));
    expect([...seen].filter((file) => !/\.schema\.ts$|\/utilities\/|\/fences\.ts$/.test(file))).toEqual([]);
  });
});
