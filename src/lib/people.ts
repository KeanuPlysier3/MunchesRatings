// Combines all stat sheets + 1v1s per real person.
import type { AllData } from './api.ts';
import { esc, initials } from './card.ts';
import { leaderboard, lossPenalty, type EloRow } from './elo.ts';
import { CATEGORIES, MAX } from './attributes.ts';
import { averageRatings, boxAverages, overall, tier, type BoxAverages, type Player, type PlayerData, type Ratings, type StatLine } from './model.ts';
import { buildRoster, personIdOf, slug, type Person } from './roster.ts';

export interface PersonStats {
  person: Person;
  sheets: Player[]; // every sheet about this person, newest first
  avg: Ratings | null; // average of all sheets (null = nobody rated them yet)
  ovr: number | null; // app rating used everywhere: base rating minus the 1v1 losers penalty
  baseOvr: number | null; // straight average of the stat sheets
  penalty: number; // OVR points taken off for recent 1v1 losses
  recentLosses: number; // 1v1 losses in the last 10 games
  recentWins: number; // 1v1 wins in the last 10 games
  photo: string; // newest photo anyone uploaded
  position: string; // most used position
  raters: string[];
  elo: EloRow | null;
  lines: StatLine[]; // games played, newest first
  box: BoxAverages | null;
}

export interface World {
  roster: Person[];
  people: PersonStats[];
  board: EloRow[];
  unlinked: Player[];
  byId: (id: string) => PersonStats | undefined;
}

export function buildWorld(data: AllData): World {
  const lines = data.lines || [];
  const roster = buildRoster(data.sheets, data.people, data.games, lines.map((l) => l.person));
  const nameOf = (id: string, fallback: string) => roster.find((p) => p.id === id)?.name ?? fallback;
  const groups = new Map<string, Player[]>();
  const unlinked: Player[] = [];
  for (const s of data.sheets) {
    const id = personIdOf(s, roster);
    if (!id) {
      unlinked.push(s);
      continue;
    }
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id)!.push(s);
  }
  // app rating before any penalty, on the 1–99 scale (not rounded yet)
  const exactOvr = new Map<string, number>();
  for (const [id, list] of groups) {
    const avg = averageRatings(list.map((s) => s.ratings));
    const all = CATEGORIES.flatMap((c) => avg[c.key]);
    exactOvr.set(id, (all.reduce((a, b) => a + b, 0) / all.length / MAX) * 99);
  }
  // the 1v1 odds use the base app rating (so a loss doesn't make your next loss cheaper)
  const board = leaderboard(data.games, nameOf, (id) => exactOvr.get(id) ?? null);
  const people = roster.map((person): PersonStats => {
    const sheets = (groups.get(person.id) || []).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const avg = sheets.length ? averageRatings(sheets.map((s) => s.ratings)) : null;
    const counts = new Map<string, number>();
    sheets.forEach((s) => counts.set(s.position, (counts.get(s.position) || 0) + 1));
    const position = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
    return {
      person,
      sheets,
      avg,
      ...(() => {
        const exact = exactOvr.get(person.id);
        const { losses, wins, penalty } = lossPenalty(data.games, person.id);
        if (exact === undefined || !avg) return { ovr: null, baseOvr: null, penalty: 0, recentLosses: losses, recentWins: wins };
        const base = overall(avg);
        return { ovr: Math.max(1, Math.min(99, Math.round(exact - penalty))), baseOvr: base, penalty, recentLosses: losses, recentWins: wins };
      })(),
      photo: sheets.find((s) => s.photo)?.photo || '',
      position,
      raters: [...new Set(sheets.map((s) => s.creator))],
      elo: board.find((r) => r.id === person.id) || null,
      ...(() => {
        const mine = lines
          .filter((l) => slug(l.person) === person.id)
          .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
        return { lines: mine, box: boxAverages(mine) };
      })(),
    };
  });
  return { roster, people, board, unlinked, byId: (id) => people.find((p) => p.person.id === id) };
}

/** Rated people, best first. */
export function ranked(world: World): PersonStats[] {
  return world.people.filter((p) => p.ovr !== null).sort((a, b) => b.ovr! - a.ovr! || b.sheets.length - a.sheets.length);
}

export type StatMetric = 'ppg' | '3pm' | '2pm' | 'ftm' | 'pm' | 'mpg' | 'win';
export const METRICS: { key: StatMetric; label: string; short: string; group?: 'pts' }[] = [
  { key: 'ppg', label: 'Points per game', short: 'Total', group: 'pts' },
  { key: '3pm', label: 'Made 3-pointers per game', short: '3PT', group: 'pts' },
  { key: '2pm', label: 'Made 2-pointers per game', short: '2PT', group: 'pts' },
  { key: 'ftm', label: 'Made free throws per game', short: 'FT', group: 'pts' },
  { key: 'pm', label: 'Plus-minus per game', short: '+/-' },
  { key: 'mpg', label: 'Minutes per game', short: 'MIN' },
  { key: 'win', label: 'Win %', short: 'WIN%' },
];

/** null = no data for this stat (older games without made shots). */
export function metricValue(b: BoxAverages, m: StatMetric): number | null {
  switch (m) {
    case 'ppg':
      return b.ppg;
    case '3pm':
      return b.tpg;
    case '2pm':
      return b.twopg;
    case 'ftm':
      return b.ftpg;
    case 'pm':
      return b.pm;
    case 'mpg':
      return b.mpg;
    default:
      return b.winPct;
  }
}

export function formatMetric(b: BoxAverages, m: StatMetric): string {
  const v = metricValue(b, m) ?? 0;
  if (m === 'win') return `${v}%`;
  if (m === 'pm') return `${v > 0 ? '+' : ''}${v}`;
  return String(v);
}

/** People with at least one game, best first for the chosen stat. */
export function statLeaders(world: World, m: StatMetric): PersonStats[] {
  return world.people
    .filter((p) => p.box && metricValue(p.box, m) !== null)
    .sort((a, b) => metricValue(b.box!, m)! - metricValue(a.box!, m)! || b.box!.games - a.box!.games);
}

/** A PlayerData for the average card of a person. */
export function avgCard(p: PersonStats): PlayerData {
  return {
    creator: '',
    name: p.person.name,
    person: '',
    position: p.position || '–',
    number: '',
    team: '',
    photo: p.photo,
    ratings: p.avg!,
  };
}

/** "−1 OVR for 2 recent 1v1 losses" (or '' when there is no penalty). */
export function penaltyNote(p: PersonStats): string {
  if (!p.penalty || p.baseOvr === null || p.ovr === null || p.ovr === p.baseOvr) return '';
  const l = `${p.recentLosses} loss${p.recentLosses === 1 ? '' : 'es'}`;
  const w = `${p.recentWins} win${p.recentWins === 1 ? '' : 's'}`;
  return `−${p.baseOvr - p.ovr} OVR cold streak (${l}, ${w} in the last 10 1v1s)`;
}

/** Small round photo (or initials) in the person's tier colour. */
export function avatar(p: PersonStats, size = 52): string {
  const t = p.ovr !== null ? tier(p.ovr).key : 'none';
  const inner = p.photo
    ? `<img src="${esc(p.photo)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" />`
    : `<span>${esc(initials(p.person.name))}</span>`;
  return `<span class="avatar t-${t}" style="--s:${size}px">${inner}</span>`;
}

export function personHref(href: (p: string) => string, id: string): string {
  return href(`person/?id=${encodeURIComponent(id)}`);
}
