// Shared by the two position widgets of module 3: the arithmetic of code/_lib/positions.py, and a clock face to draw.
// If the Python file changes, change this copy too. It defines no element and registers no flow.
import { svg } from './attention-logic.js';

export const FULL_TURN = 2 * Math.PI;
export const HOUR = FULL_TURN / 12;
export const X5 = [[0, 0, 0, 0, 0], [0, 0, 2, 0, 0], [2, 1, 0, 0, 0], [0, 1, 0, 0, 0]];
export const WQ_BACK = [[0, 0, 0, 0, -5], [0, 0, 0, 5, 0]];
export const WK_HAND = [[0, 0, 0, 1, 0], [0, 0, 0, 0, 1]];
export const WV5 = [[2, 0, 0, 0, 0], [0, 0, 2, 0, 0]];

export const quarterHand = (p) => [[0, 1], [1, 0], [0, -1], [-1, 0]][p % 4];
export const addPositions = (words, rows) => words.map((word, i) => word.map((x, j) => x + rows[i][j]));
export const turn = ([x, y], angle) => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return [x * c - y * s, x * s + y * c];
};
export const rope = (rows, speeds, start = 0) => rows.map((row, p) => speeds.flatMap((speed, i) => turn(row.slice(2 * i, 2 * i + 2), (start + p) * speed)));

/** An arrow from the middle (cx, cy) to [right, up], `r` pixels per unit. Returns SVG elements. */
export function arrowParts(cx, cy, [right, up], r, cls) {
  const [x, y] = [cx + right * r, cy - up * r];
  const len = Math.hypot(x - cx, y - cy);
  if (len < 1) return [svg('circle', { cx, cy, r: 3, class: `${cls} pl-dot` })];
  const [ux, uy] = [(x - cx) / len, (y - cy) / len];
  const head = Math.min(8, len / 2);
  const corner = (side) => `${(x - head * ux + side * head * 0.6 * uy).toFixed(1)} ${(y - head * uy - side * head * 0.6 * ux).toFixed(1)}`;
  return [svg('path', { d: `M ${cx} ${cy} L ${x.toFixed(1)} ${y.toFixed(1)} M ${corner(1)} L ${x.toFixed(1)} ${y.toFixed(1)} L ${corner(-1)}`, class: cls })];
}

/** The same arrow inside a flow step. */
export function flowArrow(api, id, cx, cy, [right, up], r, opts = {}) {
  api.arrow(id, cx, cy, cx + right * r, cy - up * r, { k: null, ...opts });
}
