// Settings that come from the build (see .github/workflows/deploy.yml).
const repo: string = import.meta.env.PUBLIC_GH_REPO || 'KeanuPlysier3/MunchesRatings';
const [owner, name] = repo.split('/');

export const OWNER = owner;
export const REPO = name;

/** Fine-grained token with ONLY "Issues: read & write" on this one repo. Optional. */
export const TOKEN: string = (import.meta.env.PUBLIC_GH_TOKEN || '').trim();

export function href(path = ''): string {
  const base = import.meta.env.BASE_URL || '/';
  const b = base.endsWith('/') ? base : base + '/';
  return b + path.replace(/^\//, '');
}

const KEY = 'po:creator';
export function getCreator(): string {
  try {
    return localStorage.getItem(KEY) || '';
  } catch {
    return '';
  }
}
export function setCreator(name: string): void {
  try {
    localStorage.setItem(KEY, name.trim().slice(0, 30));
  } catch {}
  window.dispatchEvent(new CustomEvent('creator-change', { detail: name.trim() }));
}
