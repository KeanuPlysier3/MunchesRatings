// The real people. Stat sheets and 1v1s point to these by name.
import type { Game, PersonEntry, Player } from './model.ts';

export const DEFAULT_PEOPLE = [
  'Keanu', 'Rashid', 'Niels', 'Brenden', 'Korneel', 'Lukas', 'Chesney', 'Toon', 'Mathijs', 'Victor',
  'Noah', 'Noah VNH', 'Mateo', 'Jasper', 'Iano', 'Xander', 'Auderic', 'Senne', 'Tiemen', 'Michiel',
];

export interface Person {
  id: string; // slug, used in urls: /person/?id=noah-vnh
  name: string;
}

export function slug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Default list + everyone added in the Players tab + anyone mentioned in a sheet, 1v1 or game stat. */
export function buildRoster(sheets: Player[] = [], added: PersonEntry[] = [], games: Game[] = [], extra: string[] = []): Person[] {
  const map = new Map<string, Person>();
  const add = (name: string) => {
    const id = slug(name);
    if (id && !map.has(id)) map.set(id, { id, name: name.trim() });
  };
  DEFAULT_PEOPLE.forEach(add);
  added.forEach((p) => add(p.name));
  sheets.forEach((s) => s.person && add(s.person));
  games.forEach((g) => [g.a, g.b].forEach(add));
  extra.forEach(add);
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Who is this sheet about? Uses the tag, or else a sheet whose card name is exactly a roster name. */
export function personIdOf(sheet: Pick<Player, 'person' | 'name'>, roster: Person[]): string | null {
  if (sheet.person) return slug(sheet.person);
  const id = slug(sheet.name);
  return roster.some((p) => p.id === id) ? id : null;
}
