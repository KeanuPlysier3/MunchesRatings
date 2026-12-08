// Player card as an HTML string. Flat colours, thick ink outline, sticker OVR.
import { CATEGORIES } from './attributes.ts';
import { categoryRating, overall, tier, type PlayerData } from './model.ts';

export function esc(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** Person silhouette used when there is no photo. */
export const PLACEHOLDER = `<svg class="ph" viewBox="0 0 80 100" aria-hidden="true"><circle cx="40" cy="36" r="17"/><path d="M8 100c0-21 14-35 32-35s32 14 32 35z"/></svg>`;

export function photoHTML(photo: string, name: string): string {
  return photo
    ? `<img src="${esc(photo)}" alt="${esc(name)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" />`
    : PLACEHOLDER;
}

export function cardHTML(p: PlayerData, opts: { href?: string; large?: boolean } = {}): string {
  const ovr = overall(p.ratings);
  const t = tier(ovr);
  const tag = opts.href ? 'a' : 'div';
  const hrefAttr = opts.href ? ` href="${esc(opts.href)}"` : '';
  const stats = CATEGORIES.map((c) => `<li><b>${categoryRating(p.ratings, c.key)}</b><span>${c.short}</span></li>`).join('');
  return `<${tag} class="pcard t-${t.key}${opts.large ? ' pcard-lg' : ''}"${hrefAttr}>
  <div class="pcard-photo">
    ${photoHTML(p.photo, p.name)}
    <div class="pcard-ovr"><b>${ovr}</b><span>OVR</span></div>
    <div class="pcard-pos">${esc(p.position)}${p.number ? ` <i>#${esc(p.number)}</i>` : ''}</div>
  </div>
  <div class="pcard-name">${esc(p.name)}</div>
  <div class="pcard-team">${esc(p.team || 'Free agent')}</div>
  <ul class="pcard-stats">${stats}<li class="tier"><span>${t.label}</span></li></ul>
  <div class="pcard-by">by ${esc(p.creator)}</div>
</${tag}>`;
}
