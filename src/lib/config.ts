// Settings that come from the build (see .github/workflows/deploy.yml).
// import.meta.env only exists in the Astro build; the plain-Node tests get an empty object
const env: Partial<ImportMetaEnv> & { BASE_URL?: string } = import.meta.env || {};
const repo: string = env.PUBLIC_GH_REPO || 'KeanuPlysier3/MunchesRatings';
const [owner, name] = repo.split('/');

export const OWNER = owner;
export const REPO = name;

/** Fine-grained token with ONLY "Issues: read & write" on this one repo. Optional.
 *  Comes in scrambled from astro.config.mjs; PUBLIC_GH_TOKEN in a local .env also works. */
declare const __GH_TOKEN__: string;
function unscramble(s: string): string {
  try {
    return s ? atob(s).split('').reverse().join('') : '';
  } catch {
    return '';
  }
}
export const TOKEN: string = (typeof __GH_TOKEN__ !== 'undefined' ? unscramble(__GH_TOKEN__) : '') || (env.PUBLIC_GH_TOKEN || '').trim();

export function href(path = ''): string {
  const base = env.BASE_URL || '/';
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

/** Opens the "What's your name?" sheet. Resolves with the name ('' if skipped). */
export function askName(force = false): Promise<string> {
  const current = getCreator();
  if (current && !force) return Promise.resolve(current);
  const dialog = document.getElementById('name-sheet') as HTMLDialogElement | null;
  const input = document.getElementById('name-input') as HTMLInputElement | null;
  if (!dialog || !input) return Promise.resolve(current);
  input.value = current;
  dialog.showModal();
  setTimeout(() => input.focus(), 50);
  return new Promise((resolve) => {
    dialog.addEventListener(
      'close',
      () => {
        if (dialog.returnValue === 'ok' && input.value.trim()) setCreator(input.value);
        resolve(getCreator());
      },
      { once: true },
    );
  });
}
