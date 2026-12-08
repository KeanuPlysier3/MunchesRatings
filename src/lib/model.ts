// Pure data logic: ratings, overall score, card tier and the
// format a player is stored in (the body of a GitHub issue).
import { CATEGORIES, DEFAULT, MAX, MIN, POSITIONS, type CategoryKey } from './attributes.ts';

export type Ratings = Record<CategoryKey, number[]>;

export interface PlayerData {
  creator: string;
  name: string;
  position: string;
  number: string;
  team: string;
  ratings: Ratings;
}

export interface Player extends PlayerData {
  id: number; // GitHub issue number
  url: string; // GitHub issue url
  createdAt: string;
}

export const MARKER = '<!-- player-octagons:v1 -->';

export function clamp(v: unknown): number {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return DEFAULT;
  return Math.max(MIN, Math.min(MAX, n));
}

export function emptyRatings(): Ratings {
  const r = {} as Ratings;
  for (const c of CATEGORIES) r[c.key] = c.attributes.map(() => DEFAULT);
  return r;
}

export function average(values: number[]): number {
  if (!values.length) return 0;
  return values.reduce((s, v) => s + v, 0) / values.length;
}

/** 1–20 scale -> 1–99 scale (like 2K / FIFA). */
export function to99(v: number): number {
  return Math.max(1, Math.min(99, Math.round((v / MAX) * 99)));
}

export function categoryAverage(r: Ratings, key: CategoryKey): number {
  return average(r[key]);
}

export function categoryRating(r: Ratings, key: CategoryKey): number {
  return to99(categoryAverage(r, key));
}

export function overall(r: Ratings): number {
  return to99(average(CATEGORIES.flatMap((c) => r[c.key])));
}

export interface Tier {
  key: 'bronze' | 'silver' | 'gold' | 'amethyst' | 'diamond';
  label: string;
}

export function tier(ovr: number): Tier {
  if (ovr >= 90) return { key: 'diamond', label: 'Diamond' };
  if (ovr >= 82) return { key: 'amethyst', label: 'Amethyst' };
  if (ovr >= 72) return { key: 'gold', label: 'Gold' };
  if (ovr >= 60) return { key: 'silver', label: 'Silver' };
  return { key: 'bronze', label: 'Bronze' };
}

function cleanText(v: unknown, max: number): string {
  return String(v ?? '')
    .replace(/[\u0000-\u001f]/g, ' ')
    .trim()
    .slice(0, max);
}

/** Validate anything that came from the outside world. Returns null if unusable. */
export function sanitize(raw: any): PlayerData | null {
  if (!raw || typeof raw !== 'object') return null;
  const name = cleanText(raw.name, 40);
  const creator = cleanText(raw.creator, 30);
  if (!name || !creator) return null;
  const position = (POSITIONS as readonly string[]).includes(raw.position) ? raw.position : 'SF';
  const ratings = emptyRatings();
  const src = raw.ratings && typeof raw.ratings === 'object' ? raw.ratings : {};
  for (const c of CATEGORIES) {
    const arr = Array.isArray(src[c.key]) ? src[c.key] : [];
    ratings[c.key] = c.attributes.map((_, i) => clamp(arr[i]));
  }
  return {
    creator,
    name,
    position,
    number: cleanText(raw.number, 3).replace(/[^0-9]/g, ''),
    team: cleanText(raw.team, 30),
    ratings,
  };
}

export function buildIssue(data: PlayerData): { title: string; body: string } {
  const json = JSON.stringify({ v: 1, ...data });
  const lines = [
    MARKER,
    `**${data.name}** (${data.position}) rated by **${data.creator}** — OVR ${overall(data.ratings)}`,
    '',
    'Created with Player Octagons. Do not edit the block below.',
    '',
    '```json',
    json,
    '```',
  ];
  return { title: `🏀 ${data.name} — by ${data.creator}`, body: lines.join('\n') };
}

export function parseIssue(issue: any): Player | null {
  if (!issue || issue.pull_request || typeof issue.body !== 'string') return null;
  if (!issue.body.includes(MARKER)) return null;
  const m = issue.body.match(/```json\s*([\s\S]*?)```/);
  if (!m) return null;
  try {
    const data = sanitize(JSON.parse(m[1]));
    if (!data) return null;
    return { ...data, id: issue.number, url: issue.html_url, createdAt: issue.created_at };
  } catch {
    return null;
  }
}

export function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}
