// 1v1 leaderboard with Elo (like chess): everyone starts at 1000,
// beating someone rated higher than you gives more points.
import type { Game } from './model.ts';
import { slug } from './roster.ts';

export const START = 1000;
const K = 32;

export interface EloRow {
  id: string;
  name: string;
  elo: number;
  wins: number;
  losses: number;
  games: number;
  form: ('W' | 'L')[]; // last 5, newest first
}

export function leaderboard(games: Game[], nameOf: (id: string, fallback: string) => string = (_, f) => f): EloRow[] {
  const rows = new Map<string, EloRow>();
  const row = (name: string) => {
    const id = slug(name);
    if (!rows.has(id)) rows.set(id, { id, name: nameOf(id, name), elo: START, wins: 0, losses: 0, games: 0, form: [] });
    return rows.get(id)!;
  };
  const ordered = [...games].sort((x, y) => x.playedAt.localeCompare(y.playedAt) || x.id - y.id);
  for (const g of ordered) {
    const a = row(g.a);
    const b = row(g.b);
    const aWon = slug(g.winner) === a.id;
    const expectedA = 1 / (1 + 10 ** ((b.elo - a.elo) / 400));
    const delta = K * ((aWon ? 1 : 0) - expectedA);
    a.elo += delta;
    b.elo -= delta;
    a.games++;
    b.games++;
    (aWon ? a : b).wins++;
    (aWon ? b : a).losses++;
    a.form.unshift(aWon ? 'W' : 'L');
    b.form.unshift(aWon ? 'L' : 'W');
  }
  return [...rows.values()]
    .map((r) => ({ ...r, elo: Math.round(r.elo), form: r.form.slice(0, 5) }))
    .sort((x, y) => y.elo - x.elo || y.wins - x.wins || x.name.localeCompare(y.name));
}
