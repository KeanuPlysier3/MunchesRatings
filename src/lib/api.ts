// Talks to the GitHub REST API. Every player is one issue in this repo.
import { OWNER, REPO, TOKEN } from './config.ts';
import { buildIssue, parseIssue, type Player, type PlayerData } from './model.ts';

const API = `https://api.github.com/repos/${OWNER}/${REPO}`;
const CACHE_KEY = 'po:players';
const CACHE_MS = 30_000;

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
    return new Error(`GitHub's hourly limit for reading data was reached. Try again in about ${mins} min.`);
  }
  if (res.status === 404) return new Error(`Repository ${OWNER}/${REPO} was not found (or has issues turned off).`);
  if (res.status === 401) return new Error('The GitHub token is invalid or expired.');
  let msg = '';
  try {
    msg = (await res.json()).message;
  } catch {}
  return new Error(`GitHub error ${res.status}${msg ? `: ${msg}` : ''}`);
}

export async function fetchPlayers(force = false): Promise<Player[]> {
  if (!force) {
    try {
      const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
      if (c && Date.now() - c.t < CACHE_MS) return c.players;
    } catch {}
  }
  const players: Player[] = [];
  for (let page = 1; page <= 10; page++) {
    // no-cache: GitHub lets browsers reuse this list for 60 s, which hides brand-new players
    const res = await fetch(`${API}/issues?state=open&per_page=100&page=${page}&sort=created&direction=desc`, {
      headers: headers(),
      cache: 'no-cache',
    });
    if (!res.ok) throw await explain(res);
    const issues: any[] = await res.json();
    for (const i of issues) {
      const p = parseIssue(i);
      if (p) players.push(p);
    }
    if (issues.length < 100) break;
  }
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), players }));
  } catch {}
  return players;
}

/** One player, straight from GitHub (always fresh). null = doesn't exist or was closed. */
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

/**
 * With a token: creates the issue directly.
 * Without one: returns a pre-filled "new issue" link (the visitor submits it with their own GitHub account).
 */
export async function createPlayer(data: PlayerData): Promise<CreateResult> {
  if (!TOKEN) {
    // a link can't hold a photo, so the visitor drops it into GitHub's form instead
    const { title, body } = buildIssue(data, { withPhoto: false });
    const url = `https://github.com/${OWNER}/${REPO}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
    return { mode: 'url', url };
  }
  const { title, body } = buildIssue(data);
  const res = await fetch(`${API}/issues`, {
    method: 'POST',
    headers: headers(true),
    body: JSON.stringify({ title, body }),
  });
  if (!res.ok) throw await explain(res);
  const issue = await res.json();
  clearCache();
  return { mode: 'api', id: issue.number };
}

export const hasToken = (): boolean => Boolean(TOKEN);
