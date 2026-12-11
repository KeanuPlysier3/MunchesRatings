// "You" modal: your average, best stats, what to work on, self vs others, who rated you.
import { CATEGORIES, type Category } from './attributes.ts';
import { createStatLine, fetchAll, hasToken, removeEntry, updateStatLine } from './api.ts';
import { cardHTML, esc } from './card.ts';
import { askName, getCreator, href } from './config.ts';
import { averageRatings, overall, sameName, statLineError, type BoxAverages, type Player, type Ratings, type StatLine } from './model.ts';
import { avgCard, buildWorld, penaltyNote, ranked, type PersonStats, type World } from './people.ts';
import { slug } from './roster.ts';
import { TIPS } from './tips.ts';
import { why } from './explain.ts';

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

/** One section of the profile: heading, a short line of explanation, content. */
function section(id: string, title: string, sub: string, content: string): string {
  return `<section class="me-sec" id="${id}"><h3 class="me-h">${title}</h3>${sub ? `<p class="me-sub">${sub}</p>` : ''}${content}</section>`;
}

function body(world: World, p: PersonStats): string {
  const me = getCreator();
  const a = analyse(p, me);
  const rank = ranked(world).findIndex((x) => x.person.id === p.person.id) + 1;
  const e = p.elo;
  const facts = `<div class="facts">
      <div class="fact lime"><b>${rank ? `#${rank}` : '–'}</b><span>Ranking</span></div>
      <div class="fact orange"><b>${e ? e.elo : '–'}</b><span>1v1 Elo ${why('elo')}</span></div>
      <div class="fact purple"><b>${e ? `${e.wins}–${e.losses}` : '0–0'}</b><span>1v1 W–L</span></div>
    </div>`;

  if (!a) {
    return `<div class="me-hero">${facts}</div>
      <div class="empty"><b>Nobody has rated you yet.</b><span>Ask a friend to rate you, or rate yourself first.</span>
      <a class="btn btn-lime" href="${href(`create/?person=${encodeURIComponent(p.person.name)}`)}">Rate yourself</a></div>
      ${gamesSection(p)}`;
  }

  const basisNote =
    a.basis === 'others'
      ? `Based on ${a.fromOthers.length} rating${a.fromOthers.length > 1 ? 's' : ''} by other people`
      : 'Only you rated yourself so far';

  const best = `<ul class="best">${a.best
    .map(
      (s, i) => `<li data-color="${s.cat.color}">
        <span class="best-n">${i + 1}</span>
        <span class="best-name"><b>${esc(s.attr)}</b><small>${esc(s.cat.name)}</small></span>
        <span class="best-val">${fmt(s.value)}</span></li>`,
    )
    .join('')}</ul>`;

  const work = `<ol class="tips">${a.worst
    .map(
      (s) => `<li><div class="tip-head"><span><b>${esc(s.attr)}</b><small>${esc(s.cat.name)}</small></span><span class="tip-val">${fmt(s.value)}</span></div>
        <p>${esc(TIPS[`${s.cat.key}:${s.attr}`] || 'Practise this a bit more.')}</p></li>`,
    )
    .join('')}</ol>`;

  const gaps = a.gaps.length
    ? section(
        'me-gaps',
        'You <span class="tag tag-purple">vs</span> them',
        'Where your own rating differs most from what others think.',
        `<ul class="gaps">${a.gaps
          .map(
            (g) => `<li><b>${esc(g.attr)}</b><span>You say <i>${fmt(g.self)}</i>, they say <i>${fmt(g.value)}</i></span>
              <em class="${g.self > g.value ? 'up' : 'down'}">${g.self > g.value ? 'You rate yourself higher' : 'You undersell yourself'}</em></li>`,
          )
          .join('')}</ul>`,
      )
    : '';

  const raters = `<ul class="rows">${p.sheets
    .map((s) => {
      const date = new Date(s.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
      const nick = !sameName(s.name, p.person.name) ? ` · called you “${esc(s.name)}”` : '';
      return `<li><a class="row" href="${href(`player/?id=${s.id}`)}">
        <span class="row-main"><b>${esc(s.creator)}${sameName(s.creator, me) ? ' (you)' : ''}</b><small>${date}${nick}</small></span>
        <span class="ovr-pill">${overall(s.ratings)}</span></a></li>`;
    })
    .join('')}</ul>`;

  return `
    <div class="me-hero">
      <div class="me-card">${cardHTML(avgCard({ ...p, avg: a.avg }), { large: true, ovr: a.basis === 'others' ? undefined : p.ovr ?? undefined, meta: a.basis === 'others' ? 'How others see you' : 'Your own rating' })}</div>
      <p class="me-sub center">${basisNote} ${why('ovr')}</p>
      ${penaltyNote(p) ? `<p class="penalty-note">Your ranking OVR is ${p.ovr}: ${esc(penaltyNote(p))}. Win 1v1s to get it back. ${why('form')}</p>` : ''}
      ${facts}
    </div>
    ${gamesSection(p)}
    ${section('me-best', 'Your <span class="tag">best</span> stats', 'Your 5 highest attributes.', best)}
    ${section('me-work', 'Work <span class="tag tag-orange">on</span> this', 'Your 3 lowest attributes, with something to practise.', work)}
    ${gaps}
    ${section('me-raters', 'Rated <span class="tag">by</span>', `${p.sheets.length} stat sheet${p.sheets.length > 1 ? 's' : ''} about you.`, raters)}
    <a class="btn btn-line full" href="${href(`person/?id=${encodeURIComponent(p.person.id)}`)}">Open my player page</a>
    <button type="button" class="btn btn-line full" data-explain="">How is everything calculated?</button>`;
}

// ---------- my games (points, minutes, +/-, final score) ----------

const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const signed = (v: number) => `${v > 0 ? '+' : ''}${v}`;

export function gameItem(l: StatLine, mine: boolean): string {
  const won = l.us > l.them;
  const date = new Date(l.date + 'T12:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const shots = l.threes !== null ? `<span class="gl-shots"><i>${l.threes}</i> 3PT · <i>${l.twos}</i> 2PT · <i>${l.fts}</i> FT</span>` : '';
  return `<li>
    <div class="gl-top"><b>${l.points} <small>PTS</small></b><span class="res ${won ? 'w' : 'l'}">${won ? 'W' : 'L'} ${l.us}–${l.them}</span></div>
    <span class="gl-sub">${date}${l.opponent ? ` · vs ${esc(l.opponent)}` : ''}</span>
    ${shots}
    <div class="gl-chips"><i>${l.minutes} MIN</i><i>${signed(l.plusMinus)} +/-</i>${
      mine
        ? `<span class="gl-actions"><button type="button" class="link gl-edit" data-id="${l.id}">Edit</button><button type="button" class="link gl-remove" data-id="${l.id}">Remove</button></span>`
        : ''
    }</div>
  </li>`;
}

/** Per-game averages: PTS, 3PT, 2PT, FT, MIN, +/- and the record. Used in the profile and on player pages. */
export function perGameHTML(b: BoxAverages): string {
  const cell = (v: string, label: string, hl = false) => `<div${hl ? ' class="hl"' : ''}><b>${v}</b><span>${label}</span></div>`;
  const shots = b.tpg !== null;
  return `<div class="per-game">
      <div class="pg-grid">
        ${cell(String(b.ppg), 'PTS', true)}
        ${cell(shots ? String(b.tpg) : '–', '3PT')}
        ${cell(shots ? String(b.twopg) : '–', '2PT')}
        ${cell(shots ? String(b.ftpg) : '–', 'FT')}
        ${cell(String(b.mpg), 'MIN')}
        ${cell(signed(b.pm), '+/-')}
      </div>
      <p class="pg-record"><b>${b.wins}–${b.losses}</b> record · ${b.winPct}% wins · ${b.games} game${b.games > 1 ? 's' : ''}</p>
    </div>`;
}

const stepper = (id: string, label: string, worth: string) => `<div class="stepper-row">
    <span class="st-label"><b>${label}</b><small>${worth}</small></span>
    <div class="stepper" data-for="${id}">
      <button type="button" data-d="-1" aria-label="${label}: one less">−</button>
      <input id="${id}" type="number" inputmode="numeric" min="0" max="60" value="0" aria-label="${label} made" />
      <button type="button" data-d="1" aria-label="${label}: one more">+</button>
    </div>
  </div>`;

function gamesSection(p: PersonStats): string {
  const b = p.box;
  const me = getCreator();
  const avgs = b ? perGameHTML(b) : '';
  const form = `<form class="panel g-form" id="g-form" hidden autocomplete="off">
      <h4 class="g-title" id="g-title">New game</h4>
      <label class="field">Date<input type="date" id="g-date" value="${today()}" max="${today()}" /></label>
      <label class="field"><span class="lbl">Opponent <span class="opt">(optional)</span></span><input id="g-opp" maxlength="30" placeholder="e.g. Lions" /></label>

      <div class="field">Made shots
        <div class="shots">
          ${stepper('g-3', '3-pointers', '3 points each')}
          ${stepper('g-2', '2-pointers', '2 points each')}
          ${stepper('g-1', 'Free throws', '1 point each')}
          <div class="shots-total"><span>Points</span><b id="g-pts">0</b></div>
        </div>
      </div>

      <div class="g-two">
        <label class="field">Minutes<input id="g-min" type="number" inputmode="numeric" min="0" max="60" placeholder="0" /></label>
        <div class="field">Plus-minus
          <div class="pm"><button type="button" id="g-sign" data-sign="+" aria-label="Switch between plus and minus">+</button><input id="g-pm" type="number" inputmode="numeric" min="0" max="150" placeholder="0" aria-label="Plus-minus" /></div>
        </div>
      </div>

      <div class="field">Final score
        <div class="fs">
          <label><span>Your team</span><input id="g-us" type="number" inputmode="numeric" min="0" placeholder="0" /></label>
          <span class="fs-dash">–</span>
          <label><span>Them</span><input id="g-them" type="number" inputmode="numeric" min="0" placeholder="0" /></label>
        </div>
      </div>
      <button class="btn btn-lime full" type="submit" id="g-save">Save game</button>
      <p class="form-msg" id="g-msg" hidden></p>
    </form>`;
  return section(
    'my-games',
    'My <span class="tag tag-purple">games</span>',
    b ? `Your averages per game. ${why('stats')}` : `Log the games you played: made shots, minutes, plus-minus and the final score. ${why('stats')}`,
    `${avgs}<button type="button" class="btn btn-ink full" id="g-open">+ Add a game</button>${form}
     ${p.lines.length ? `<ul class="glog">${p.lines.map((l) => gameItem(l, sameName(l.loggedBy, me))).join('')}</ul>` : ''}`,
  );
}

/** Hooks up the add/edit game form and the edit/remove links. `refresh` reloads everything. */
function wireGames(root: HTMLElement, p: PersonStats, refresh: () => Promise<void>) {
  const form = root.querySelector('#g-form') as HTMLFormElement | null;
  if (!form) return;
  const $ = <T extends HTMLElement>(sel: string) => root.querySelector(sel) as T;
  const input = (sel: string) => $<HTMLInputElement>(sel);
  const openBtn = $<HTMLButtonElement>('#g-open');
  const sign = $<HTMLButtonElement>('#g-sign');
  let editing: number | null = null;

  const shotCount = (sel: string) => Math.max(0, Math.min(60, Math.round(Number(input(sel).value) || 0)));
  const updatePoints = () => ($('#g-pts').textContent = String(3 * shotCount('#g-3') + 2 * shotCount('#g-2') + shotCount('#g-1')));
  const setSign = (neg: boolean) => {
    sign.dataset.sign = neg ? '-' : '+';
    sign.textContent = neg ? '−' : '+';
    sign.classList.toggle('neg', neg);
  };

  function fill(l: StatLine | null) {
    editing = l ? l.id : null;
    $('#g-title').textContent = l ? 'Edit game' : 'New game';
    $('#g-save').textContent = l ? 'Save changes' : 'Save game';
    input('#g-date').value = l ? l.date : today();
    input('#g-opp').value = l?.opponent ?? '';
    input('#g-3').value = String(l?.threes ?? 0);
    input('#g-2').value = String(l?.twos ?? 0);
    input('#g-1').value = String(l?.fts ?? 0);
    input('#g-min').value = l ? String(l.minutes) : '';
    input('#g-pm').value = l ? String(Math.abs(l.plusMinus)) : '';
    setSign(!!l && l.plusMinus < 0);
    input('#g-us').value = l ? String(l.us) : '';
    input('#g-them').value = l ? String(l.them) : '';
    $('#g-msg').hidden = true;
    updatePoints();
  }
  function open(l: StatLine | null) {
    fill(l);
    form!.hidden = false;
    openBtn.textContent = 'Cancel';
    form!.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  function close() {
    form!.hidden = true;
    openBtn.textContent = '+ Add a game';
  }

  openBtn.addEventListener('click', () => (form.hidden ? open(null) : close()));
  sign.addEventListener('click', () => setSign(sign.dataset.sign === '+'));
  form.querySelectorAll<HTMLElement>('.stepper').forEach((st) => {
    const field = st.querySelector('input')!;
    st.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (!b) return;
      field.value = String(Math.max(0, Math.min(60, (Number(field.value) || 0) + Number(b.dataset.d))));
      updatePoints();
    });
    field.addEventListener('input', updatePoints);
    field.addEventListener('focus', () => field.select());
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('#g-msg');
    msg.hidden = false;
    const num = (sel: string) => (input(sel).value === '' ? NaN : Number(input(sel).value));
    const pm = num('#g-pm');
    const line = {
      person: p.person.name,
      loggedBy: getCreator(),
      date: input('#g-date').value,
      opponent: input('#g-opp').value.trim(),
      threes: shotCount('#g-3'),
      twos: shotCount('#g-2'),
      fts: shotCount('#g-1'),
      points: 0, // worked out from the made shots
      minutes: num('#g-min'),
      plusMinus: Number.isNaN(pm) ? 0 : (sign.dataset.sign === '-' ? -1 : 1) * pm,
      us: num('#g-us'),
      them: num('#g-them'),
    };
    line.points = 3 * line.threes + 2 * line.twos + line.fts;
    const err = statLineError(line);
    if (err) return void (msg.innerHTML = `<span class="error">${esc(err)}</span>`);
    if (!hasToken()) return void (msg.innerHTML = '<span class="error">Saving games needs the site token.</span>');
    const btn = $<HTMLButtonElement>('#g-save');
    btn.disabled = true;
    msg.textContent = 'Saving…';
    try {
      if (editing) await updateStatLine(editing, line);
      else await createStatLine(line);
      await refresh();
      root.querySelector('#my-games')?.scrollIntoView({ block: 'start' });
    } catch (ex) {
      msg.innerHTML = `<span class="error">${esc((ex as Error).message)}</span>`;
      btn.disabled = false;
    }
  });

  root.querySelectorAll<HTMLButtonElement>('.gl-edit').forEach((b) =>
    b.addEventListener('click', () => {
      const l = p.lines.find((x) => x.id === Number(b.dataset.id));
      if (l) open(l);
    }),
  );
  root.querySelectorAll<HTMLButtonElement>('.gl-remove').forEach((b) =>
    b.addEventListener('click', async () => {
      if (!confirm('Remove this game?')) return;
      b.textContent = 'Removing…';
      try {
        await removeEntry(Number(b.dataset.id));
        await refresh();
        root.querySelector('#my-games')?.scrollIntoView({ block: 'start' });
      } catch (ex) {
        b.textContent = (ex as Error).message;
      }
    }),
  );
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
  if (!dialog.open) {
    dialog.showModal();
    (dialog.querySelector('.me-panel') as HTMLElement).scrollTop = 0;
  }
  try {
    let world = buildWorld(await fetchAll());
    const refresh = async () => {
      world = buildWorld(await fetchAll(true));
      draw();
    };
    const draw = () => {
      const p = whoAmI(world);
      content.innerHTML = p
        ? body(world, p) + `<p class="me-switch">Not ${esc(p.person.name)}? <button type="button" class="link" id="me-reset">Pick someone else</button></p>`
        : picker(world);
      if (p) wireGames(content, p, refresh);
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
    };
    draw();
  } catch (err) {
    content.innerHTML = `<div class="empty"><b class="error">${esc((err as Error).message)}</b></div>`;
  }
}
