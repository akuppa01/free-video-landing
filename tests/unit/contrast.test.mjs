// WCAG 2.2 contrast checks for the design tokens in assets/css/site.css.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../../assets/css/site.css', import.meta.url), 'utf8');
const token = (name) => {
  const m = css.match(new RegExp('--' + name + ':\\s*(#[0-9A-Fa-f]{6})'));
  assert.ok(m, 'token --' + name + ' not found');
  return m[1];
};

const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

// [foreground, background, minimum] — 4.5 for body/small text, 3 for large text and UI.
const pairs = [
  ['ink', 'ivory', 4.5],
  ['ink', 'paper', 4.5],
  ['muted', 'ivory', 4.5],
  ['muted', 'paper', 4.5],
  ['bronze-ink', 'ivory', 4.5],
  ['bronze-ink', 'paper', 4.5],
  ['on-dark', 'charcoal', 4.5],
  ['on-dark-muted', 'charcoal', 4.5],
  ['bronze', 'charcoal', 4.5],
  ['stone', 'ivory', 3],
];

for (const [fg, bg, min] of pairs) {
  test(`--${fg} on --${bg} meets ${min}:1`, () => {
    const r = ratio(token(fg), token(bg));
    assert.ok(r >= min, `${fg} on ${bg} is ${r.toFixed(2)}:1`);
  });
}
