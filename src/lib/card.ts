// Player card (2K / FIFA style) as an HTML string.
import { CATEGORIES } from './attributes.ts';
import { categoryRating, overall, tier, type PlayerData } from './model.ts';

export function esc(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
}

export function cardHTML(p: PlayerData, opts: { href?: string; large?: boolean } = {}): string {
  const ovr = overall(p.ratings);
  const t = tier(ovr);
  const tag = opts.href ? 'a' : 'div';
  const hrefAttr = opts.href ? ` href="${esc(opts.href)}"` : '';
  const stats = CATEGORIES.map(
    (c) => `<li><b>${categoryRating(p.ratings, c.key)}</b><span>${c.short}</span></li>`,
  ).join('');
  return `<${tag} class="pcard tier-${t.key}${opts.large ? ' pcard-lg' : ''}"${hrefAttr}>
  <div class="pcard-shine"></div>
  <div class="pcard-top">
    <div class="pcard-ovr"><strong>${ovr}</strong><span>OVR</span></div>
    <div class="pcard-pos">${esc(p.position)}</div>
    <div class="pcard-tier">${t.label}</div>
  </div>
  <div class="pcard-face" data-num="${esc(p.number || '')}">
    <span class="pcard-initials">${esc(initials(p.name))}</span>
  </div>
  <div class="pcard-name">${esc(p.name)}</div>
  <div class="pcard-team">${esc(p.team || 'Free agent')}${p.number ? ` · #${esc(p.number)}` : ''}</div>
  <ul class="pcard-stats">${stats}</ul>
  <div class="pcard-by">rated by ${esc(p.creator)}</div>
</${tag}>`;
}
