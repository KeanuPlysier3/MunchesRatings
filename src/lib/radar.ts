// Draws the octagon (radar) chart as an SVG string.
// Green = the player, blue = optional comparison player (like the reference image).
import { MAX } from './attributes.ts';

export const VB_W = 900;
export const VB_H = 590;
export const CX = VB_W / 2;
export const CY = VB_H / 2 + 4;
export const R = 178;

export const GREEN = '#22e3a0';
export const BLUE = '#4fc3f7';

const RING_FILLS = ['#30333d', '#363944', '#3d404c', '#454857', '#4f5263'];
const FONT = 19;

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

function textWidth(s: string, size = FONT): number {
  let w = 0;
  for (const ch of s) w += /[0-9]/.test(ch) ? 0.6 : /[A-Z&]/.test(ch) ? 0.66 : /[ il.'\-/]/.test(ch) ? 0.3 : 0.58;
  return w * size;
}

interface Piece {
  text: string;
  color: string;
  badge?: boolean;
  weight?: number;
}

function formatValue(v: number, max: number): string {
  return Number.isInteger(v) ? String(v) : max === MAX ? v.toFixed(1) : String(Math.round(v));
}

export interface RadarOptions {
  labels: string[];
  a: number[];
  b?: number[] | null;
  max?: number;
  interactive?: boolean;
  activeIndex?: number;
}

/** Returns an <svg> string. Works for any number of axes (8 = octagon). */
export function radarSVG(opts: RadarOptions): string {
  const { labels, a, b, interactive, activeIndex } = opts;
  const max = opts.max ?? MAX;
  const n = labels.length;
  const out: string[] = [];
  out.push(
    `<svg class="radar" viewBox="0 0 ${VB_W} ${VB_H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(
      labels.map((l, i) => `${l} ${formatValue(a[i], max)}`).join(', '),
    )}">`,
  );

  // background bands, outer -> inner (lighter towards the middle)
  const levels = RING_FILLS.length;
  for (let l = levels; l >= 1; l--) {
    const vals = labels.map(() => (max * l) / levels);
    out.push(`<polygon points="${poly(vals, max)}" fill="${RING_FILLS[levels - l]}" />`);
  }
  // axis lines
  for (let i = 0; i < n; i++) {
    const [x, y] = point(i, n, max, max);
    const hl = interactive && activeIndex === i;
    out.push(
      `<line x1="${CX}" y1="${CY}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${hl ? GREEN : '#ffffff'}" stroke-opacity="${hl ? 0.5 : 0.06}" stroke-width="${hl ? 2 : 1}" />`,
    );
  }

  // series
  const series: [number[], string][] = [];
  if (b && b.length === n) series.push([b, BLUE]);
  series.push([a, GREEN]);
  for (const [vals, color] of series) {
    out.push(
      `<polygon points="${poly(vals, max)}" fill="${color}" fill-opacity="0.07" stroke="${color}" stroke-width="3" stroke-linejoin="round" />`,
    );
  }
  if (interactive) {
    a.forEach((v, i) => {
      const [x, y] = point(i, n, v, max);
      out.push(
        `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${activeIndex === i ? 9 : 7}" fill="#1b1d24" stroke="${GREEN}" stroke-width="3" />`,
      );
    });
  }

  // labels with values
  for (let i = 0; i < n; i++) {
    const ang = angleFor(i, n);
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    const lr = R + 30;
    const lx = CX + cos * lr;
    const ly = CY + sin * lr;
    const va = a[i];
    const vb = b && b.length === n ? b[i] : null;

    const nums: Piece[] = [];
    if (vb === null) {
      nums.push({ text: formatValue(va, max), color: GREEN, weight: 700 });
    } else {
      nums.push({ text: formatValue(va, max), color: GREEN, badge: va > vb });
      nums.push({ text: formatValue(vb, max), color: BLUE, badge: vb > va });
    }
    const label: Piece = { text: labels[i], color: '#e9eaf0', weight: 500 };
    const side = cos > 0.3 ? 'right' : cos < -0.3 ? 'left' : 'center';
    const pieces = side === 'right' ? [label, ...nums] : [...nums, label];

    const GAP = 12;
    const widths = pieces.map((p) => textWidth(p.text) + (p.badge ? 14 : 0));
    const total = widths.reduce((s, w) => s + w, 0) + GAP * (pieces.length - 1);
    let x = side === 'right' ? lx : side === 'left' ? lx - total : lx - total / 2;
    let y = ly + FONT / 3;
    if (side === 'center') y = sin < 0 ? ly - 2 : ly + FONT;
    else y += sin * 8;

    pieces.forEach((p, k) => {
      const w = widths[k];
      if (p.badge) {
        out.push(
          `<rect x="${x.toFixed(1)}" y="${(y - FONT - 6).toFixed(1)}" width="${w.toFixed(1)}" height="${FONT + 15}" rx="7" fill="${p.color}" />`,
        );
        out.push(
          `<text x="${(x + w / 2).toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-size="${FONT}" font-weight="700" fill="#10131a">${esc(p.text)}</text>`,
        );
      } else {
        out.push(
          `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${FONT}" font-weight="${p.weight ?? 600}" fill="${p.color}">${esc(p.text)}</text>`,
        );
      }
      x += w + GAP;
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
