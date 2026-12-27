import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const css = readFileSync(
  join(__dirname, '../../assets/css/macos/tahoe/macos-foundations.css'),
  'utf8'
);
const blocks = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];

describe('Tahoe DataTable tokens', () => {
  it('declares --color-table-* only with zero specificity so apps can override them on :root', () => {
    const owners = blocks
      .filter(([, , body]) => /--color-table-[\w-]+:/.test(body))
      .map(([, selector]) => selector.replace(/\/\*[\s\S]*?\*\//g, '').trim());
    expect(owners).toEqual([
      ':where(html.macos-tahoe)',
      ':where(html.macos-tahoe.dark)',
    ]);
  });
});
