// Draws the octagon (radar) chart as an SVG string.
// Lime = the player, orange = optional comparison player.
// Labels wrap onto two lines and text is big, so it stays readable on a phone.
import { MAX } from './attributes.ts';

export const VB_W = 720;
export const VB_H = 584;
export const CX = VB_W / 2;
export const CY = VB_H / 2;
export const R = 160;

export const LIME = '#c6f432';
export const PINK = '#ff7a2e'; // comparison colour (orange)
const INK = '#0f2419';
const CREAM = '#f6efe1';
const RING_FILLS = ['#14301f', '#183926', '#1d432e', '#244e38', '#2c5a42'];

const FONT = 26; // label size
const NUM = 28; // value size
const LINE = 32;

export function angleFor(i: number, n: number): number {
  return -Math.PI / 2 + (i * 2 * Math.PI) / n;
}

function point(i: number, n: number, value: number, max = MAX): [number, number] {
  const a = angleFor(i, n);
  const r = (Math.max(0, value) / max) * R;
  return [CX + Math.cos(a) * r, CY + Math.sin(a) * r];
}

function poly(values: number[], max = MAX): string {
  return values.map((v, i) => point(i, values.length, v, max).map((c) => c.toFixed(1)).join(',')).join(' ');
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

function textWidth(s: string, size: number): number {
  let w = 0;
  for (const ch of s) w += /[0-9]/.test(ch) ? 0.64 : /[A-Z&]/.test(ch) ? 0.7 : /[ il.'\-/]/.test(ch) ? 0.32 : 0.6;
  return w * size;
}

/** Split a label in max 2 lines of ~12 characters. */
export function wrap(label: string): string[] {
  if (label.length <= 11) return [label];
  const words = label.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (cur && (cur + ' ' + w).length > 12) {
      lines.push(cur);
      cur = w;
    } else cur = cur ? cur + ' ' + w : w;
  }
  if (cur) lines.push(cur);
  return lines.length > 2 ? [lines[0], lines.slice(1).join(' ')] : lines;
}

function fmt(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

export interface RadarOptions {
  labels: string[];
  a: number[];
  b?: number[] | null;
  max?: number;
  interactive?: boolean;
  activeIndex?: number;
}

export function radarSVG(opts: RadarOptions): string {
  const { labels, a, b, interactive, activeIndex } = opts;
  const max = opts.max ?? MAX;
  const n = labels.length;
  const hasB = !!b && b.length === n;
  const out: string[] = [];
  out.push(
    `<svg class="radar" viewBox="0 0 ${VB_W} ${VB_H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(
      labels.map((l, i) => `${l} ${fmt(a[i])}`).join(', '),
    )}">`,
  );

  for (let l = RING_FILLS.length; l >= 1; l--) {
    const vals = labels.map(() => (max * l) / RING_FILLS.length);
    out.push(`<polygon points="${poly(vals, max)}" fill="${RING_FILLS[RING_FILLS.length - l]}" stroke="${INK}" stroke-opacity=".35" />`);
  }
  for (let i = 0; i < n; i++) {
    const [x, y] = point(i, n, max, max);
    const hl = interactive && activeIndex === i;
    out.push(
      `<line x1="${CX}" y1="${CY}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${hl ? LIME : CREAM}" stroke-opacity="${hl ? 0.7 : 0.08}" stroke-width="${hl ? 3 : 1.5}" />`,
    );
  }

  const series: [number[], string][] = [];
  if (hasB) series.push([b!, PINK]);
  series.push([a, LIME]);
  for (const [vals, color] of series) {
    out.push(
      `<polygon points="${poly(vals, max)}" fill="${color}" fill-opacity="0.12" stroke="${color}" stroke-width="4" stroke-linejoin="round" />`,
    );
  }
  if (interactive) {
    a.forEach((v, i) => {
      const [x, y] = point(i, n, v, max);
      const on = activeIndex === i;
      out.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${on ? 13 : 10}" fill="${on ? LIME : INK}" stroke="${LIME}" stroke-width="4" />`);
    });
  }

  for (let i = 0; i < n; i++) {
    const ang = angleFor(i, n);
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    const lx = CX + cos * (R + 24);
    const ly = CY + sin * (R + 24);
    const side = cos > 0.3 ? 'right' : cos < -0.3 ? 'left' : 'center';
    const anchor = side === 'right' ? 'start' : side === 'left' ? 'end' : 'middle';

    // numbers row
    const va = a[i];
    const vb = hasB ? b![i] : null;
    const nums: { t: string; c: string; badge: boolean }[] =
      vb === null
        ? [{ t: fmt(va), c: LIME, badge: true }]
        : [
            { t: fmt(va), c: LIME, badge: va >= vb },
            { t: fmt(vb), c: PINK, badge: vb > va },
          ];
    const lines = wrap(labels[i]);
    const blockH = LINE * (lines.length + 1) + 4;
    let top: number; // y of the top of the block
    if (side === 'center') top = sin < 0 ? ly - blockH : ly + 4;
    else top = ly - blockH / 2 + sin * 14;

    // numbers
    const GAP = 8;
    const widths = nums.map((p) => textWidth(p.t, NUM) + (p.badge ? 18 : 0));
    const total = widths.reduce((s, w) => s + w, 0) + GAP * (nums.length - 1);
    let x = anchor === 'start' ? lx : anchor === 'end' ? lx - total : lx - total / 2;
    const ny = top + NUM;
    nums.forEach((p, k) => {
      const w = widths[k];
      if (p.badge) {
        out.push(`<rect x="${x.toFixed(1)}" y="${(ny - NUM + 1).toFixed(1)}" width="${w.toFixed(1)}" height="${NUM + 8}" rx="9" fill="${p.c}" />`);
        out.push(`<text x="${(x + w / 2).toFixed(1)}" y="${(ny + 1).toFixed(1)}" text-anchor="middle" font-size="${NUM}" font-weight="800" fill="${INK}">${esc(p.t)}</text>`);
      } else {
        out.push(`<text x="${x.toFixed(1)}" y="${(ny + 1).toFixed(1)}" font-size="${NUM}" font-weight="800" fill="${p.c}">${esc(p.t)}</text>`);
      }
      x += w + GAP;
    });

    // label lines
    lines.forEach((line, k) => {
      const y = top + NUM + 8 + LINE * (k + 1);
      out.push(`<text x="${lx.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" font-size="${FONT}" font-weight="700" fill="${CREAM}">${esc(line)}</text>`);
    });
  }

  out.push('</svg>');
  return out.join('');
}

/** Nearest axis to a point (in viewBox coordinates). */
export function nearestAxis(x: number, y: number, n: number): number {
  let ang = Math.atan2(y - CY, x - CX) + Math.PI / 2; // 0 = top
  if (ang < 0) ang += Math.PI * 2;
  return Math.round(ang / ((Math.PI * 2) / n)) % n;
}

/** Value at a point, projected onto a given axis. */
export function valueOnAxis(x: number, y: number, index: number, n: number, max = MAX): number {
  const a = angleFor(index, n);
  const proj = (x - CX) * Math.cos(a) + (y - CY) * Math.sin(a);
  return Math.max(1, Math.min(max, Math.round((proj / R) * max)));
}
