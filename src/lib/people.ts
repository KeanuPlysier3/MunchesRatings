// Combines all stat sheets + 1v1s per real person.
import type { AllData } from './api.ts';
import { esc, initials } from './card.ts';
import { leaderboard, type EloRow } from './elo.ts';
import { averageRatings, overall, tier, type Player, type PlayerData, type Ratings } from './model.ts';
import { buildRoster, personIdOf, type Person } from './roster.ts';

export interface PersonStats {
  person: Person;
  sheets: Player[]; // every sheet about this person, newest first
  avg: Ratings | null; // average of all sheets (null = nobody rated them yet)
  ovr: number | null;
  photo: string; // newest photo anyone uploaded
  position: string; // most used position
  raters: string[];
  elo: EloRow | null;
}

export interface World {
  roster: Person[];
  people: PersonStats[];
  board: EloRow[];
  unlinked: Player[];
  byId: (id: string) => PersonStats | undefined;
}

export function buildWorld(data: AllData): World {
  const roster = buildRoster(data.sheets, data.people, data.games);
  const nameOf = (id: string, fallback: string) => roster.find((p) => p.id === id)?.name ?? fallback;
  const board = leaderboard(data.games, nameOf);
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
      ovr: avg ? overall(avg) : null,
      photo: sheets.find((s) => s.photo)?.photo || '',
      position,
      raters: [...new Set(sheets.map((s) => s.creator))],
      elo: board.find((r) => r.id === person.id) || null,
    };
  });
  return { roster, people, board, unlinked, byId: (id) => people.find((p) => p.person.id === id) };
}

/** Rated people, best first. */
export function ranked(world: World): PersonStats[] {
  return world.people.filter((p) => p.ovr !== null).sort((a, b) => b.ovr! - a.ovr! || b.sheets.length - a.sheets.length);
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
