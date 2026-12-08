// Quick checks for the data logic (runs with plain Node 22+, no install needed).
import assert from 'node:assert/strict';
import { CATEGORIES } from '../src/lib/attributes.ts';
import { buildIssue, emptyRatings, overall, parseIssue, sanitize, tier, to99 } from '../src/lib/model.ts';
import { nearestAxis, radarSVG, valueOnAxis, CX, CY, R } from '../src/lib/radar.ts';
import { cardHTML } from '../src/lib/card.ts';

for (const c of CATEGORIES) assert.equal(c.attributes.length, 8, `${c.name} should have 8 attributes`);

assert.equal(to99(20), 99);
assert.equal(to99(10), 50);
assert.equal(overall(emptyRatings()), 50);
assert.equal(tier(95).key, 'diamond');
assert.equal(tier(40).key, 'bronze');

// round trip through an issue body
const ratings = emptyRatings();
ratings.shooting = [20, 18, 19, 17, 16, 15, 20, 14];
const data = sanitize({ creator: 'Keanu', name: 'Steph <b>Curry</b>', position: 'PG', number: '30', team: 'Warriors', ratings })!;
const { title, body } = buildIssue(data);
assert.ok(title.includes('Keanu'));
const parsed = parseIssue({ number: 7, html_url: 'https://x', created_at: '2026-01-01T00:00:00Z', body });
assert.ok(parsed);
assert.deepEqual(parsed!.ratings.shooting, ratings.shooting);
assert.equal(parsed!.id, 7);

// bad input is cleaned up
const dirty = sanitize({ creator: ' Bob ', name: 'X', position: 'QB', ratings: { shooting: [99, -4, 'a'] } })!;
assert.equal(dirty.creator, 'Bob');
assert.equal(dirty.position, 'SF');
assert.deepEqual(dirty.ratings.shooting.slice(0, 3), [20, 1, 10]);
assert.equal(sanitize({ name: 'no creator' }), null);
assert.equal(parseIssue({ body: 'random issue' }), null);
assert.equal(parseIssue({ body, pull_request: {} }), null);

// html is escaped
assert.ok(!cardHTML(data).includes('<b>Curry'));
assert.ok(!radarSVG({ labels: ['<x>'], a: [3] }).includes('<x>'));

// dragging maths
assert.equal(nearestAxis(CX, CY - 100, 8), 0); // top
assert.equal(nearestAxis(CX + 100, CY, 8), 2); // right
assert.equal(valueOnAxis(CX, CY - R, 0, 8), 20);
assert.equal(valueOnAxis(CX, CY - R / 2, 0, 8), 10);

console.log('All tests passed ✔');
