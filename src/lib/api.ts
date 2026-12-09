// Talks to the GitHub REST API. Everything is an issue in this repo:
//   🏀 stat sheets · 👤 added players · ⚔️ 1v1 games
import { OWNER, REPO, TOKEN } from './config.ts';
import {
  buildGameIssue,
  buildIssue,
  buildPersonIssue,
  buildStatLineIssue,
  parseGameIssue,
  parseStatLineIssue,
  parseIssue,
  parsePersonIssue,
  type Game,
  type PersonEntry,
  type Player,
  type PlayerData,
  type StatLine,
} from './model.ts';

const API = `https://api.github.com/repos/${OWNER}/${REPO}`;
const CACHE_KEY = 'po:all';
const CACHE_MS = 30_000;

export interface AllData {
  sheets: Player[];
  people: PersonEntry[];
  games: Game[];
  lines: StatLine[]; // game stats (points, minutes, …)
}

function headers(json = false): Record<string, string> {
  const h: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (TOKEN) h.Authorization = `Bearer ${TOKEN}`;
  if (json) h['Content-Type'] = 'application/json';
  return h;
}

async function explain(res: Response): Promise<Error> {
  if ((res.status === 403 || res.status === 429) && res.headers.get('x-ratelimit-remaining') === '0') {
    const reset = Number(res.headers.get('x-ratelimit-reset')) * 1000;
    const mins = Math.max(1, Math.ceil((reset - Date.now()) / 60000));
    return new Error(`GitHub's hourly limit was reached. Try again in about ${mins} min.`);
  }
  if (res.status === 404) return new Error(`Repository ${OWNER}/${REPO} was not found (or has issues turned off).`);
  if (res.status === 401) return new Error('The GitHub token is invalid or expired.');
  let msg = '';
  try {
    msg = (await res.json()).message;
  } catch {}
  return new Error(`GitHub error ${res.status}${msg ? `: ${msg}` : ''}`);
}

/** Everything in one go (one request per 100 issues). */
export async function fetchAll(force = false): Promise<AllData> {
  if (!force) {
    try {
      const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
      if (c && Date.now() - c.t < CACHE_MS && c.data.lines) return c.data;
    } catch {}
  }
  const data: AllData = { sheets: [], people: [], games: [], lines: [] };
  for (let page = 1; page <= 10; page++) {
    // no-cache: GitHub lets browsers reuse this list for 60 s, which hides brand-new entries
    const res = await fetch(`${API}/issues?state=open&per_page=100&page=${page}&sort=created&direction=desc`, {
      headers: headers(),
      cache: 'no-cache',
    });
    if (!res.ok) throw await explain(res);
    const issues: any[] = await res.json();
    for (const i of issues) {
      const sheet = parseIssue(i);
      if (sheet) {
        data.sheets.push(sheet);
        continue;
      }
      const person = parsePersonIssue(i);
      if (person) {
        data.people.push(person);
        continue;
      }
      const game = parseGameIssue(i);
      if (game) {
        data.games.push(game);
        continue;
      }
      const line = parseStatLineIssue(i);
      if (line) data.lines.push(line);
    }
    if (issues.length < 100) break;
  }
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), data }));
  } catch {}
  return data;
}

export async function fetchPlayers(force = false): Promise<Player[]> {
  return (await fetchAll(force)).sheets;
}

/** One stat sheet, straight from GitHub (always fresh). null = doesn't exist or was closed. */
export async function fetchPlayer(id: number): Promise<Player | null> {
  const res = await fetch(`${API}/issues/${id}`, { headers: headers(), cache: 'no-cache' });
  if (res.status === 404 || res.status === 410) return null;
  if (!res.ok) throw await explain(res);
  const issue = await res.json();
  if (issue.state !== 'open') return null;
  return parseIssue(issue);
}

export function clearCache(): void {
  try {
    sessionStorage.removeItem(CACHE_KEY);
  } catch {}
}

export type CreateResult = { mode: 'api'; id: number } | { mode: 'url'; url: string };

async function createIssue(issue: { title: string; body: string }, fallback?: { title: string; body: string }): Promise<CreateResult> {
  if (!TOKEN) {
    const f = fallback || issue;
    return {
      mode: 'url',
      url: `https://github.com/${OWNER}/${REPO}/issues/new?title=${encodeURIComponent(f.title)}&body=${encodeURIComponent(f.body)}`,
    };
  }
  const res = await fetch(`${API}/issues`, { method: 'POST', headers: headers(true), body: JSON.stringify(issue) });
  if (!res.ok) throw await explain(res);
  clearCache();
  return { mode: 'api', id: (await res.json()).number };
}

/** New stat sheet. Without a token a link can't hold a photo, so that version leaves it out. */
export function createPlayer(data: PlayerData): Promise<CreateResult> {
  return createIssue(buildIssue(data), buildIssue(data, { withPhoto: false }));
}

/** Save changes to an existing stat sheet (needs the token). */
export async function updatePlayer(id: number, data: PlayerData): Promise<void> {
  if (!TOKEN) throw new Error('Editing needs the site token. Ask the site owner to add it.');
  const res = await fetch(`${API}/issues/${id}`, { method: 'PATCH', headers: headers(true), body: JSON.stringify(buildIssue(data)) });
  if (!res.ok) throw await explain(res);
  clearCache();
}

export function createPerson(name: string, addedBy: string): Promise<CreateResult> {
  return createIssue(buildPersonIssue(name, addedBy));
}

export function createGame(g: Omit<Game, 'id' | 'playedAt'>): Promise<CreateResult> {
  return createIssue(buildGameIssue(g));
}

export function createStatLine(s: Omit<StatLine, 'id' | 'createdAt'>): Promise<CreateResult> {
  return createIssue(buildStatLineIssue(s));
}

/** Save changes to a game you logged. */
export async function updateStatLine(id: number, s: Omit<StatLine, 'id' | 'createdAt'>): Promise<void> {
  if (!TOKEN) throw new Error('Editing needs the site token.');
  const res = await fetch(`${API}/issues/${id}`, { method: 'PATCH', headers: headers(true), body: JSON.stringify(buildStatLineIssue(s)) });
  if (!res.ok) throw await explain(res);
  clearCache();
}

/** Remove something you logged (closes its issue, so it disappears from the site). */
export async function removeEntry(id: number): Promise<void> {
  if (!TOKEN) throw new Error('Removing needs the site token.');
  const res = await fetch(`${API}/issues/${id}`, { method: 'PATCH', headers: headers(true), body: JSON.stringify({ state: 'closed' }) });
  if (!res.ok) throw await explain(res);
  clearCache();
}

export const hasToken = (): boolean => Boolean(TOKEN);
