// "You" modal: your average, best stats, what to work on, self vs others, who rated you.
import { CATEGORIES, type Category } from './attributes.ts';
import { fetchAll } from './api.ts';
import { cardHTML, esc } from './card.ts';
import { askName, getCreator, href } from './config.ts';
import { averageRatings, overall, sameName, type Player, type Ratings } from './model.ts';
import { avgCard, buildWorld, ranked, type PersonStats, type World } from './people.ts';
import { slug } from './roster.ts';
import { TIPS } from './tips.ts';

export interface AttrScore {
  cat: Category;
  attr: string;
  value: number;
}
export interface Gap extends AttrScore {
  self: number;
}
export interface Analysis {
  fromOthers: Player[]; // sheets other people made about you
  self: Player | null; // the sheet you made about yourself
  avg: Ratings; // what the analysis is based on
  basis: 'others' | 'all';
  best: AttrScore[];
  worst: AttrScore[];
  gaps: Gap[]; // biggest differences between how you see yourself and how others see you
}

const round1 = (v: number) => Math.round(v * 10) / 10;

export function analyse(p: PersonStats, me: string): Analysis | null {
  if (!p.sheets.length) return null;
  const fromOthers = p.sheets.filter((s) => !sameName(s.creator, me));
  const self = p.sheets.find((s) => sameName(s.creator, me)) || null;
  const basis = fromOthers.length ? 'others' : 'all';
  const avg = averageRatings((fromOthers.length ? fromOthers : p.sheets).map((s) => s.ratings));
  const all: AttrScore[] = CATEGORIES.flatMap((cat) => cat.attributes.map((attr, i) => ({ cat, attr, value: avg[cat.key][i] })));
  const sorted = [...all].sort((a, b) => b.value - a.value);
  const gaps: Gap[] =
    self && fromOthers.length
      ? all
          .map((s) => ({ ...s, self: self.ratings[s.cat.key][s.cat.attributes.indexOf(s.attr)] }))
          .filter((g) => Math.abs(g.self - g.value) >= 2)
          .sort((a, b) => Math.abs(b.self - b.value) - Math.abs(a.self - a.value))
          .slice(0, 3)
      : [];
  return { fromOthers, self, avg, basis, best: sorted.slice(0, 5), worst: sorted.slice(-3).reverse(), gaps };
}

// ---------- who am I? ----------
const ME_KEY = 'po:me';
function savedMe(): string {
  try {
    return localStorage.getItem(ME_KEY) || '';
  } catch {
    return '';
  }
}
function setMe(id: string) {
  try {
    localStorage.setItem(ME_KEY, id);
  } catch {}
}
function whoAmI(world: World): PersonStats | undefined {
  const saved = savedMe();
  if (saved === '__none__') return undefined; // "pick someone else" was tapped
  return world.byId(saved) || world.byId(slug(getCreator()));
}

// ---------- rendering ----------
const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));

function body(world: World, p: PersonStats): string {
  const me = getCreator();
  const a = analyse(p, me);
  const rank = ranked(world).findIndex((x) => x.person.id === p.person.id) + 1;
  const e = p.elo;
  const facts = `<div class="facts">
      <div class="fact lime"><b>${rank ? `#${rank}` : '–'}</b><span>Ranking</span></div>
      <div class="fact orange"><b>${e ? e.elo : '–'}</b><span>1v1 Elo</span></div>
      <div class="fact purple"><b>${e ? `${e.wins}–${e.losses}` : '0–0'}</b><span>1v1 W–L</span></div>
    </div>`;
  if (!a) {
    return `${facts}<div class="empty"><b>Nobody has rated you yet.</b><span>Ask a friend to rate you, or rate yourself first.</span>
      <a class="btn btn-lime" href="${href(`create/?person=${encodeURIComponent(p.person.name)}`)}">Rate yourself</a></div>`;
  }
  const chip = (s: AttrScore) => `<li data-color="${s.cat.color}"><b>${fmt(s.value)}</b><span>${esc(s.attr)}<small>${esc(s.cat.name)}</small></span></li>`;
  const basisNote =
    a.basis === 'others'
      ? `Based on ${a.fromOthers.length} rating${a.fromOthers.length > 1 ? 's' : ''} by other people.`
      : 'Only you rated yourself so far, so this is based on your own rating.';
  const raters = p.sheets
    .map((s) => {
      const date = new Date(s.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
      const nick = !sameName(s.name, p.person.name) ? ` · called you “${esc(s.name)}”` : '';
      return `<li><a class="row" href="${href(`player/?id=${s.id}`)}">
        <span class="row-main"><b>${esc(s.creator)}${sameName(s.creator, me) ? ' (you)' : ''}</b><small>${date}${nick}</small></span>
        <span class="ovr-pill">${overall(s.ratings)}</span></a></li>`;
    })
    .join('');
  return `
    <div class="me-card">${cardHTML(avgCard({ ...p, avg: a.avg }), { large: true, meta: `OVR ${overall(a.avg)} · ${a.basis === 'others' ? 'how others see you' : 'your own rating'}` })}</div>
    ${facts}
    <p class="me-note">${basisNote}</p>

    <h3 class="me-h">Your <span class="tag">best</span> stats</h3>
    <ul class="attr-chips">${a.best.map(chip).join('')}</ul>

    <h3 class="me-h">Work <span class="tag tag-orange">on</span> this</h3>
    <ol class="tips">${a.worst
      .map(
        (s) => `<li><div class="tip-head"><b>${esc(s.attr)}</b><span class="tip-val">${fmt(s.value)}</span></div>
          <small>${esc(s.cat.name)}</small><p>${esc(TIPS[`${s.cat.key}:${s.attr}`] || 'Practise this a bit more.')}</p></li>`,
      )
      .join('')}</ol>

    ${
      a.gaps.length
        ? `<h3 class="me-h">You <span class="tag tag-purple">vs</span> them</h3>
           <p class="me-note">Where your own rating differs most from what others think.</p>
           <ul class="gaps">${a.gaps
             .map(
               (g) => `<li><b>${esc(g.attr)}</b><span>You say <i>${fmt(g.self)}</i>, they say <i>${fmt(g.value)}</i></span>
                 <em class="${g.self > g.value ? 'up' : 'down'}">${g.self > g.value ? 'You rate yourself higher' : 'You undersell yourself'}</em></li>`,
             )
             .join('')}</ul>`
        : ''
    }

    <h3 class="me-h">Rated <span class="tag">by</span></h3>
    <ul class="rows">${raters}</ul>
    <a class="btn btn-line full" href="${href(`person/?id=${encodeURIComponent(p.person.id)}`)}">Open my player page</a>`;
}

function picker(world: World): string {
  return `<div class="empty"><b>Which player are you?</b><span>Pick yourself once, so your profile can find your ratings.</span>
    <select id="me-pick"><option value="">Pick yourself</option>${world.roster
      .map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`)
      .join('')}</select></div>`;
}

export async function openProfile(): Promise<void> {
  const dialog = document.getElementById('me-sheet') as HTMLDialogElement | null;
  if (!dialog) return;
  const name = await askName();
  if (!name) return;
  const content = dialog.querySelector('.me-body') as HTMLElement;
  const title = dialog.querySelector('.me-title') as HTMLElement;
  title.innerHTML = `Hey <span class="tag">${esc(name)}</span>`;
  content.innerHTML = '<div class="skeleton tall"></div>';
  if (!dialog.open) dialog.showModal();
  try {
    const world = buildWorld(await fetchAll());
    const draw = () => {
      const p = whoAmI(world);
      content.innerHTML = p
        ? body(world, p) + `<p class="me-switch">Not ${esc(p.person.name)}? <button type="button" class="link" id="me-reset">Pick someone else</button></p>`
        : picker(world);
      content.querySelector('#me-pick')?.addEventListener('change', (e) => {
        setMe((e.target as HTMLSelectElement).value);
        draw();
      });
      content.querySelector('#me-reset')?.addEventListener('click', () => {
        setMe('__none__');
        content.innerHTML = picker(world);
        content.querySelector('#me-pick')!.addEventListener('change', (e) => {
          setMe((e.target as HTMLSelectElement).value);
          draw();
        });
      });
      content.scrollTop = 0;
    };
    draw();
  } catch (err) {
    content.innerHTML = `<div class="empty"><b class="error">${esc((err as Error).message)}</b></div>`;
  }
}
