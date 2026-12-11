// Player card: photo first (like Sorare), rating + position in one corner (like FUT),
// name and one line of info underneath. No photo -> the player's initials.
import { overall, tier, type PlayerData } from './model.ts';

export function esc(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

export function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join('') || '?'
  );
}

export function photoHTML(photo: string, name: string): string {
  return photo
    ? `<img src="${esc(photo)}" alt="${esc(name)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" />`
    : `<span class="ph">${esc(initials(name))}</span>`;
}

/** Long words get a smaller font so names never break in the middle of a word. */
function nameSize(name: string): string {
  const longest = Math.max(...name.split(/\s+/).map((w) => w.length));
  return longest > 11 ? ' xlong' : longest > 8 ? ' long' : '';
}

export function cardHTML(p: PlayerData, opts: { href?: string; large?: boolean; meta?: string; ovr?: number } = {}): string {
  const ovr = opts.ovr ?? overall(p.ratings);
  const t = tier(ovr);
  const tag = opts.href ? 'a' : 'div';
  const hrefAttr = opts.href ? ` href="${esc(opts.href)}"` : '';
  const real = p.person && p.person.trim().toLowerCase() !== p.name.trim().toLowerCase() ? p.person : '';
  const meta =
    opts.meta ??
    (opts.large
      ? [real ? `= ${real}` : '', p.number ? `#${p.number}` : '', p.team].filter(Boolean).join(' · ') || 'Free agent'
      : `${real ? `${real} · ` : ''}by ${p.creator}`);
  return `<${tag} class="pcard t-${t.key}${opts.large ? ' pcard-lg' : ''}"${hrefAttr}>
  <div class="pcard-photo">
    ${photoHTML(p.photo, p.name)}
    <span class="pcard-dot"></span>
    <div class="pcard-rating"><b>${ovr}</b><span>${esc(p.position)}</span></div>
    <div class="pcard-name${nameSize(p.name)}">${esc(p.name)}</div>
  </div>
  <div class="pcard-meta"><span>${esc(meta)}</span></div>
</${tag}>`;
}
