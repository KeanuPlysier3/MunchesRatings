// 1v1 leaderboard with Elo (like chess): everyone starts at 1000.
// The expected result also looks at each player's app rating (OVR):
// a player rated higher in the app is expected to win more often, so beating
// them is worth more and losing to them costs less.
import type { Game } from './model.ts';
import { slug } from './roster.ts';

export const START = 1000;
const K = 32;
/** Every OVR point above/below the group average counts as this many Elo points in the odds. */
export const OVR_WEIGHT = 10;

export interface EloRow {
  id: string;
  name: string;
  elo: number;
  wins: number;
  losses: number;
  games: number;
  form: ('W' | 'L')[]; // last 5, newest first
}

/** How likely A is to beat B (0–1), from Elo plus app rating. */
export function winChance(eloA: number, eloB: number, ovrA: number | null = null, ovrB: number | null = null, avgOvr = 0): number {
  const strength = (elo: number, ovr: number | null) => elo + (ovr === null ? 0 : (ovr - avgOvr) * OVR_WEIGHT);
  return 1 / (1 + 10 ** ((strength(eloB, ovrB) - strength(eloA, ovrA)) / 400));
}

/**
 * @param ovrOf the player's app rating (OVR from their stat sheets), or null if nobody rated them.
 *              Unrated players count as average.
 */
export function leaderboard(
  games: Game[],
  nameOf: (id: string, fallback: string) => string = (_, f) => f,
  ovrOf: (id: string) => number | null = () => null,
): EloRow[] {
  const rows = new Map<string, EloRow>();
  const row = (name: string) => {
    const id = slug(name);
    if (!rows.has(id)) rows.set(id, { id, name: nameOf(id, name), elo: START, wins: 0, losses: 0, games: 0, form: [] });
    return rows.get(id)!;
  };
  const ordered = [...games].sort((x, y) => x.playedAt.localeCompare(y.playedAt) || x.id - y.id);
  // average OVR of everyone who played, so "average" means average for this group
  const rated = [...new Set(ordered.flatMap((g) => [slug(g.a), slug(g.b)]))].map(ovrOf).filter((v): v is number => v !== null);
  const avg = rated.length ? rated.reduce((s, v) => s + v, 0) / rated.length : 0;

  for (const g of ordered) {
    const a = row(g.a);
    const b = row(g.b);
    const aWon = slug(g.winner) === a.id;
    const expectedA = winChance(a.elo, b.elo, ovrOf(a.id), ovrOf(b.id), avg);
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

// ---------- losers penalty on the app rating ----------
/** OVR points taken off per 1v1 loss… */
export const LOSS_PENALTY = 0.5;
/** …counting only the last this-many 1v1 games, so winning again makes it go away. */
export const PENALTY_WINDOW = 10;
export const MAX_PENALTY = 5;

export function lossPenalty(games: Game[], id: string): { losses: number; penalty: number } {
  const mine = games
    .filter((g) => slug(g.a) === id || slug(g.b) === id)
    .sort((x, y) => y.playedAt.localeCompare(x.playedAt) || y.id - x.id)
    .slice(0, PENALTY_WINDOW);
  const losses = mine.filter((g) => slug(g.winner) !== id).length;
  return { losses, penalty: Math.min(MAX_PENALTY, losses * LOSS_PENALTY) };
}

/** "21-15" → [21, 15] (or null). */
export function parseScore(score: string): [number, number] | null {
  const m = score.match(/^\s*(\d{1,3})\s*[-–:]\s*(\d{1,3})\s*$/);
  return m ? [Number(m[1]), Number(m[2])] : null;
}
