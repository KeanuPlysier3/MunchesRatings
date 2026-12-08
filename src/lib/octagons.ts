// Tabs (Overview + 7 categories) with the octagon chart and a stat list underneath.
// Used on a stat sheet page and on a person page.
import { CATEGORIES, MAX } from './attributes.ts';
import { esc } from './card.ts';
import { categoryAverage, categoryRating, overall, type Ratings } from './model.ts';
import { radarSVG } from './radar.ts';

let tab = 'overview';

const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));
const overviewVals = (r: Ratings) => CATEGORIES.map((c) => Math.round(categoryAverage(r, c.key) * 10) / 10);

function area(a: Ratings, b: Ratings | null): string {
  const isOverview = tab === 'overview';
  const c = CATEGORIES.find((x) => x.key === tab);
  const labels = isOverview ? CATEGORIES.map((x) => x.name) : c!.attributes;
  const va = isOverview ? overviewVals(a) : a[c!.key];
  const vb = b ? (isOverview ? overviewVals(b) : b[c!.key]) : null;
  const rows = labels
    .map(
      (l, i) => `<li><span class="sl-name">${esc(l)}</span>
        <span class="sl-bars"><i style="width:${(va[i] / MAX) * 100}%"></i>${vb ? `<i class="b" style="width:${(vb[i] / MAX) * 100}%"></i>` : ''}</span>
        <b>${fmt(va[i])}</b>${vb ? `<b class="b">${fmt(vb[i])}</b>` : ''}</li>`,
    )
    .join('');
  const score = isOverview ? overall(a) : categoryRating(a, c!.key);
  return `<div class="chart-card">
      <div class="chart-head"><h2>${isOverview ? 'Overview' : esc(c!.name)}</h2><span class="score-pill">${score}</span></div>
      ${radarSVG({ labels, a: va, b: vb })}
    </div>
    <ul class="statlist${vb ? ' cmp' : ''}">${rows}</ul>`;
}

export function renderOctagons(root: HTMLElement, a: Ratings, b: Ratings | null): void {
  const tabs = [{ key: 'overview', name: 'Overview', color: 'ink' }, ...CATEGORIES]
    .map((t) => `<button type="button" class="tab${tab === t.key ? ' on' : ''}" data-tab="${t.key}" data-color="${t.color}">${esc(t.name)}</button>`)
    .join('');
  root.innerHTML = `<nav class="tabs">${tabs}</nav><section class="chart-area">${area(a, b)}</section>`;
  root.querySelector('.tabs')!.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest('button.tab') as HTMLButtonElement | null;
    if (!btn) return;
    tab = btn.dataset.tab!;
    root.querySelectorAll('.tab').forEach((t) => t.classList.toggle('on', t === btn));
    btn.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    root.querySelector('.chart-area')!.innerHTML = area(a, b);
  });
}
