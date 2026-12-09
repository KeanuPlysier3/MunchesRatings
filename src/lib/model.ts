// Pure data logic: ratings, overall score, card tier and the
// format a player is stored in (the body of a GitHub issue).
import { CATEGORIES, DEFAULT, MAX, MIN, POSITIONS, type CategoryKey } from './attributes.ts';

export type Ratings = Record<CategoryKey, number[]>;

export interface PlayerData {
  creator: string;
  name: string; // card name / nickname, e.g. "Rasmiel"
  person: string; // the real person this sheet is about, e.g. "Rashid" ('' = not linked yet)
  position: string;
  number: string;
  team: string;
  photo: string; // data:image/jpeg;base64,… or a GitHub attachment url, '' = placeholder
  ratings: Ratings;
}

export interface Player extends PlayerData {
  id: number; // GitHub issue number
  url: string; // GitHub issue url
  createdAt: string;
  updatedAt: string;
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
const DATA_URL = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const ATTACHMENT = /^https:\/\/(github\.com\/user-attachments\/assets\/[\w-]+|user-images\.githubusercontent\.com\/[\w./-]+)$/;
export const MAX_PHOTO = 48000;

export function cleanPhoto(v: unknown): string {
  const s = String(v ?? '').trim();
  if (s.length <= MAX_PHOTO && DATA_URL.test(s)) return s;
  if (ATTACHMENT.test(s)) return s;
  return '';
}

/** Photo dropped into the GitHub issue form by hand (no-token mode). */
function photoFromBody(body: string): string {
  const m = body.match(/https:\/\/(?:github\.com\/user-attachments\/assets\/[\w-]+|user-images\.githubusercontent\.com\/[\w./-]+)/);
  return m ? cleanPhoto(m[0]) : '';
}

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
    person: cleanText(raw.person, 30),
    position,
    number: cleanText(raw.number, 3).replace(/[^0-9]/g, ''),
    team: cleanText(raw.team, 30),
    photo: cleanPhoto(raw.photo),
    ratings,
  };
}

export function buildIssue(data: PlayerData, opts: { withPhoto?: boolean } = {}): { title: string; body: string } {
  const withPhoto = opts.withPhoto ?? true;
  const json = JSON.stringify({ v: 1, ...data, photo: withPhoto ? data.photo : '' });
  const lines = [
    MARKER,
    `**${data.name}**${data.person && !sameName(data.person, data.name) ? ` (${data.person})` : ''} · ${data.position} · rated by **${data.creator}** · OVR ${overall(data.ratings)}`,
    '',
    'Created with Player Octagons. Do not edit the block below.',
    '',
    '```json',
    json,
    '```',
  ];
  if (!withPhoto) lines.push('', '📷 Optional: drag a photo of the player into this box.');
  const who = data.person && !sameName(data.person, data.name) ? `${data.name} (${data.person})` : data.name;
  return { title: `🏀 ${who} — by ${data.creator}`, body: lines.join('\n') };
}

export function parseIssue(issue: any): Player | null {
  if (!issue || issue.pull_request || typeof issue.body !== 'string') return null;
  if (!issue.body.includes(MARKER)) return null;
  const m = issue.body.match(/```json\s*([\s\S]*?)```/);
  if (!m) return null;
  try {
    const data = sanitize(JSON.parse(m[1]));
    if (!data) return null;
    if (!data.photo) data.photo = photoFromBody(issue.body.slice(m.index! + m[0].length));
    return { ...data, id: issue.number, url: issue.html_url, createdAt: issue.created_at, updatedAt: issue.updated_at || issue.created_at };
  } catch {
    return null;
  }
}

export function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/** Average of several rating sheets (values keep one decimal). */
export function averageRatings(list: Ratings[]): Ratings {
  const r = emptyRatings();
  if (!list.length) return r;
  for (const c of CATEGORIES) {
    r[c.key] = c.attributes.map((_, i) => Math.round(average(list.map((x) => x[c.key][i])) * 10) / 10);
  }
  return r;
}

// ---------- other things stored as issues ----------

export const PERSON_MARKER = '<!-- munches:person:v1 -->';
export const GAME_MARKER = '<!-- munches:game:v1 -->';

function jsonBlock(body: string): any {
  const m = body.match(/```json\s*([\s\S]*?)```/);
  if (!m) return null;
  try {
    return JSON.parse(m[1]);
  } catch {
    return null;
  }
}

function block(marker: string, summary: string, data: object): string {
  return [marker, summary, '', 'Created with Munches Ratings. Do not edit the block below.', '', '```json', JSON.stringify({ v: 1, ...data }), '```'].join('\n');
}

/** A player added to the roster from the Players tab. */
export interface PersonEntry {
  id: number;
  name: string;
  addedBy: string;
}

export function buildPersonIssue(name: string, addedBy: string): { title: string; body: string } {
  return { title: `👤 ${name}`, body: block(PERSON_MARKER, `New player **${name}**, added by **${addedBy}**`, { name, addedBy }) };
}

export function parsePersonIssue(issue: any): PersonEntry | null {
  if (!issue || issue.pull_request || typeof issue.body !== 'string' || !issue.body.includes(PERSON_MARKER)) return null;
  const d = jsonBlock(issue.body);
  const name = cleanText(d?.name, 30);
  if (!name) return null;
  return { id: issue.number, name, addedBy: cleanText(d.addedBy, 30) };
}

/** A logged 1v1. a/b/winner are player names. */
export interface Game {
  id: number;
  a: string;
  b: string;
  winner: string;
  score: string;
  loggedBy: string;
  playedAt: string;
}

export function buildGameIssue(g: Omit<Game, 'id' | 'playedAt'>): { title: string; body: string } {
  const loser = sameName(g.winner, g.a) ? g.b : g.a;
  return {
    title: `⚔️ ${g.a} vs ${g.b} — ${g.winner} won${g.score ? ` (${g.score})` : ''}`,
    body: block(GAME_MARKER, `**${g.winner}** beat **${loser}**${g.score ? ` ${g.score}` : ''} · logged by **${g.loggedBy}**`, g),
  };
}

export function parseGameIssue(issue: any): Game | null {
  if (!issue || issue.pull_request || typeof issue.body !== 'string' || !issue.body.includes(GAME_MARKER)) return null;
  const d = jsonBlock(issue.body);
  if (!d) return null;
  const a = cleanText(d.a, 30);
  const b = cleanText(d.b, 30);
  const winner = cleanText(d.winner, 30);
  if (!a || !b || sameName(a, b) || !(sameName(winner, a) || sameName(winner, b))) return null;
  return { id: issue.number, a, b, winner, score: cleanText(d.score, 12), loggedBy: cleanText(d.loggedBy, 30), playedAt: issue.created_at };
}

// ---------- game stats (box score of a real game you played) ----------

export const STATLINE_MARKER = '<!-- munches:statline:v1 -->';

export interface StatLine {
  id: number;
  person: string; // who played
  loggedBy: string;
  date: string; // yyyy-mm-dd
  opponent: string;
  minutes: number;
  points: number; // = 3×threes + 2×twos + fts when those are filled in
  threes: number | null; // made 3-pointers (null on older entries)
  twos: number | null; // made 2-pointers
  fts: number | null; // made free throws
  plusMinus: number;
  us: number; // final score: your team
  them: number; // final score: the other team
  createdAt: string;
}

const int = (v: unknown, min: number, max: number): number | null => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};

/** Checks a stat line; returns an error message or null when it's fine. */
export function statLineError(s: Partial<StatLine>): string | null {
  if (!s.person) return 'Pick who played.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date || '')) return 'Pick the date of the game.';
  if (int(s.minutes, 0, 60) === null) return 'Minutes must be between 0 and 60.';
  for (const [k, label] of [['threes', '3-pointers'], ['twos', '2-pointers'], ['fts', 'Free throws']] as const) {
    const v = s[k];
    if (v !== null && v !== undefined && int(v, 0, 60) === null) return `${label} must be between 0 and 60.`;
  }
  if (int(s.points, 0, 200) === null) return 'Points must be between 0 and 200.';
  if (int(s.plusMinus, -150, 150) === null) return 'Plus-minus must be a whole number, like 6 or -4.';
  if (int(s.us, 0, 300) === null || int(s.them, 0, 300) === null) return 'Fill in the final score of both teams.';
  if (s.us === s.them) return 'The final score can\'t be a draw in basketball.';
  return null;
}

/** Points from made shots (or the stored points for older entries without them). */
export function pointsOf(s: Pick<StatLine, 'threes' | 'twos' | 'fts' | 'points'>): number {
  return s.threes != null && s.twos != null && s.fts != null ? 3 * s.threes + 2 * s.twos + s.fts : s.points;
}

export function buildStatLineIssue(s: Omit<StatLine, 'id' | 'createdAt'>): { title: string; body: string } {
  s = { ...s, threes: s.threes ?? null, twos: s.twos ?? null, fts: s.fts ?? null };
  s.points = pointsOf(s);
  const result = s.us > s.them ? 'W' : 'L';
  const vs = s.opponent ? ` vs ${s.opponent}` : '';
  return {
    title: `📊 ${s.person}${vs} — ${s.points} pts (${result} ${s.us}-${s.them})`,
    body: block(
      STATLINE_MARKER,
      `**${s.person}**${vs} on ${s.date}: ${s.points} pts${s.threes !== null ? ` (${s.threes}× 3PT, ${s.twos}× 2PT, ${s.fts}× FT)` : ''}, ${s.minutes} min, ${s.plusMinus > 0 ? '+' : ''}${s.plusMinus} · ${result} ${s.us}-${s.them} · logged by **${s.loggedBy}**`,
      s,
    ),
  };
}

export function parseStatLineIssue(issue: any): StatLine | null {
  if (!issue || issue.pull_request || typeof issue.body !== 'string' || !issue.body.includes(STATLINE_MARKER)) return null;
  const d = jsonBlock(issue.body);
  if (!d) return null;
  const s: StatLine = {
    id: issue.number,
    person: cleanText(d.person, 30),
    loggedBy: cleanText(d.loggedBy, 30),
    date: cleanText(d.date, 10),
    opponent: cleanText(d.opponent, 30),
    minutes: int(d.minutes, 0, 60) ?? -1,
    points: int(d.points, 0, 200) ?? -1,
    threes: d.threes === null || d.threes === undefined ? null : int(d.threes, 0, 60) ?? -1,
    twos: d.twos === null || d.twos === undefined ? null : int(d.twos, 0, 60) ?? -1,
    fts: d.fts === null || d.fts === undefined ? null : int(d.fts, 0, 60) ?? -1,
    plusMinus: int(d.plusMinus, -150, 150) ?? 999,
    us: int(d.us, 0, 300) ?? -1,
    them: int(d.them, 0, 300) ?? -1,
    createdAt: issue.created_at,
  };
  if (s.threes === null || s.twos === null || s.fts === null) s.threes = s.twos = s.fts = null; // all or nothing
  s.points = pointsOf(s);
  return statLineError(s) ? null : s;
}

export interface BoxAverages {
  games: number;
  ppg: number;
  mpg: number;
  pm: number; // average plus-minus
  wins: number;
  losses: number;
  winPct: number; // 0–100
  tpg: number | null; // made 3-pointers per game (only games where they were filled in)
  twopg: number | null; // made 2-pointers per game
  ftpg: number | null; // made free throws per game
}

export function boxAverages(lines: StatLine[]): BoxAverages | null {
  if (!lines.length) return null;
  const n = lines.length;
  const r1 = (v: number) => Math.round(v * 10) / 10;
  const wins = lines.filter((l) => l.us > l.them).length;
  return {
    games: n,
    ppg: r1(average(lines.map((l) => l.points))),
    mpg: r1(average(lines.map((l) => l.minutes))),
    pm: r1(average(lines.map((l) => l.plusMinus))),
    wins,
    losses: n - wins,
    winPct: Math.round((wins / n) * 100),
    ...(() => {
      const shots = lines.filter((l) => l.threes !== null);
      if (!shots.length) return { tpg: null, twopg: null, ftpg: null };
      return {
        tpg: r1(average(shots.map((l) => l.threes!))),
        twopg: r1(average(shots.map((l) => l.twos!))),
        ftpg: r1(average(shots.map((l) => l.fts!))),
      };
    })(),
  };
}
