// Player card as an HTML string: photo, rating, name and one line of info.
import { overall, tier, type PlayerData } from './model.ts';
import { icon } from './icons.ts';

export function esc(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

export function photoHTML(photo: string, name: string): string {
  return photo
    ? `<img src="${esc(photo)}" alt="${esc(name)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" />`
    : `<span class="ph">${icon('user')}</span>`;
}

export function cardHTML(p: PlayerData, opts: { href?: string; large?: boolean } = {}): string {
  const ovr = overall(p.ratings);
  const t = tier(ovr);
  const tag = opts.href ? 'a' : 'div';
  const hrefAttr = opts.href ? ` href="${esc(opts.href)}"` : '';
  const meta = opts.large
    ? [p.position, p.number ? `#${p.number}` : '', p.team].filter(Boolean).join(' · ')
    : `${p.position} · by ${p.creator}`;
  return `<${tag} class="pcard t-${t.key}${opts.large ? ' pcard-lg' : ''}"${hrefAttr}>
  <div class="pcard-photo">${photoHTML(p.photo, p.name)}<span class="pcard-ovr">${ovr}</span></div>
  <div class="pcard-name">${esc(p.name)}</div>
  <div class="pcard-meta">${esc(meta)}</div>
</${tag}>`;
}
