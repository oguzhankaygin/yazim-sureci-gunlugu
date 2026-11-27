import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('YZ tablosu yatay kaydırılır ve tarih ile araç hücreleri satır bölmez', () => {
  const css = readFileSync(new URL('../docs/style.css', import.meta.url), 'utf8');
  assert.match(css, /\.table-wrap\s*\{[^}]*overflow(?:-x)?:\s*auto\b/);
  assert.match(css, /\.table-wrap\s+:is\(th,\s*td\):nth-child\(-n\+2\)\s*\{[^}]*white-space:\s*nowrap\b/);
});
