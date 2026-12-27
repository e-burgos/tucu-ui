import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const cssRoot = join(__dirname, '../../assets/css');
const themeFiles = (theme: string) => {
  const root = join(cssRoot, 'macos', theme);
  return readdirSync(root).map((name) => join(root, name));
};
const files = [
  ...themeFiles('tahoe'),
  ...themeFiles('sonoma'),
  join(cssRoot, 'tokens/surfaces.css'),
];

describe('macOS backdrop-filter', () => {
  it.each(files)(
    'declares the prefixed property first so minifiers keep the standard one: %s',
    (file) => {
      expect(readFileSync(file, 'utf8')).not.toMatch(
        /(?<![-\w])backdrop-filter:[^;{}]*;\s*-webkit-backdrop-filter:/
      );
    }
  );

  it.each(files)('keeps every @supports condition well formed: %s', (file) => {
    expect(readFileSync(file, 'utf8')).not.toMatch(/@supports[^{]*;/);
  });
});
