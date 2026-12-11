// Quick checks for the data logic (runs with plain Node 22+, no install needed).
import assert from 'node:assert/strict';
import { CATEGORIES } from '../src/lib/attributes.ts';
import { buildIssue, emptyRatings, overall, parseIssue, sanitize, tier, to99 } from '../src/lib/model.ts';
import { nearestAxis, radarSVG, valueOnAxis, wrap, CX, CY, R } from '../src/lib/radar.ts';
import { cardHTML } from '../src/lib/card.ts';
import { averageRatings, buildGameIssue, buildPersonIssue, parseGameIssue, parsePersonIssue } from '../src/lib/model.ts';
import { buildRoster, personIdOf, slug } from '../src/lib/roster.ts';
import { leaderboard, START } from '../src/lib/elo.ts';

for (const c of CATEGORIES) assert.equal(c.attributes.length, 8, `${c.name} should have 8 attributes`);

assert.equal(to99(20), 99);
assert.equal(to99(10), 50);
assert.equal(overall(emptyRatings()), 50);
assert.equal(tier(95).key, 'diamond');
assert.equal(tier(40).key, 'bronze');

// round trip through an issue body
const ratings = emptyRatings();
ratings.shooting = [20, 18, 19, 17, 16, 15, 20, 14];
const data = sanitize({ creator: 'Keanu', name: 'Steph <b>Curry</b>', position: 'PG', number: '30', team: 'Warriors', photo: '', ratings })!;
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

// photos
const photo = 'data:image/jpeg;base64,' + 'A'.repeat(400);
const withPhoto = sanitize({ ...data, photo })!;
assert.equal(withPhoto.photo, photo);
assert.equal(sanitize({ ...data, photo: 'javascript:alert(1)' })!.photo, '');
assert.equal(sanitize({ ...data, photo: 'data:image/jpeg;base64,' + 'A'.repeat(60000) })!.photo, '');
const viaApi = parseIssue({ number: 1, body: buildIssue(withPhoto).body })!;
assert.equal(viaApi.photo, photo);
const linkBody = buildIssue(withPhoto, { withPhoto: false }).body;
assert.ok(!linkBody.includes('base64'));
const dropped = parseIssue({ number: 2, body: linkBody + '\n![img](https://github.com/user-attachments/assets/abc-123)' })!;
assert.equal(dropped.photo, 'https://github.com/user-attachments/assets/abc-123');

// label wrapping
assert.deepEqual(wrap('Layup'), ['Layup']);
assert.deepEqual(wrap('Lateral Quickness'), ['Lateral', 'Quickness']);
for (const c of CATEGORIES) for (const a of c.attributes) assert.ok(wrap(a).length <= 2 && wrap(a).every((l) => l.length <= 12), a);

// person tag
const tagged = sanitize({ ...data, name: 'Rasmiel', person: 'Rashid' })!;
assert.equal(parseIssue({ number: 9, body: buildIssue(tagged).body })!.person, 'Rashid');
assert.ok(buildIssue(tagged).title.includes('Rasmiel (Rashid)'));

// roster
assert.equal(slug('Noah VNH'), 'noah-vnh');
const roster = buildRoster([{ ...tagged, id: 1, url: '', createdAt: '', updatedAt: '', person: 'Zeno' } as any], [{ id: 2, name: 'Wout', addedBy: 'Keanu' }]);
assert.equal(roster.length, 22);
assert.ok(roster.some((p) => p.id === 'zeno') && roster.some((p) => p.id === 'wout'));
assert.equal(buildRoster([], [{ id: 3, name: 'rashid', addedBy: 'x' }]).length, 20); // no duplicates
assert.equal(personIdOf({ person: 'Rashid', name: 'Rasmiel' }, roster), 'rashid');
assert.equal(personIdOf({ person: '', name: 'Keanu' }, roster), 'keanu');
assert.equal(personIdOf({ person: '', name: 'Nigy' }, roster), null);

// averages
const r1 = emptyRatings(); const r2 = emptyRatings();
r1.shooting[0] = 20; r2.shooting[0] = 15;
assert.equal(averageRatings([r1, r2]).shooting[0], 17.5);

// people + games issues
assert.equal(parsePersonIssue({ number: 4, body: buildPersonIssue('Wout', 'Keanu').body })!.name, 'Wout');
const gi = buildGameIssue({ a: 'Keanu', b: 'Rashid', winner: 'Rashid', score: '21-15', loggedBy: 'Keanu' });
const g = parseGameIssue({ number: 5, body: gi.body, created_at: '2026-12-09T10:00:00Z' })!;
assert.equal(g.winner, 'Rashid');
assert.equal(parseGameIssue({ number: 6, body: buildGameIssue({ a: 'X', b: 'Y', winner: 'Z', score: '', loggedBy: 'k' }).body }), null);
assert.equal(parseIssue({ body: gi.body }), null); // a game is not a stat sheet

// elo
const games = [
  { id: 1, a: 'Keanu', b: 'Rashid', winner: 'Rashid', score: '', loggedBy: 'k', playedAt: '2026-12-01' },
  { id: 2, a: 'Keanu', b: 'Rashid', winner: 'Rashid', score: '', loggedBy: 'k', playedAt: '2026-12-02' },
  { id: 3, a: 'Keanu', b: 'Niels', winner: 'Keanu', score: '', loggedBy: 'k', playedAt: '2026-12-03' },
];
const lb = leaderboard(games);
assert.equal(lb[0].id, 'rashid');
assert.equal(lb[0].wins, 2);
assert.equal(lb.find((r) => r.id === 'keanu')!.form.join(''), 'WLL');
assert.equal(lb.find((r) => r.id === 'rashid')!.elo, 1038); // K=40 newcomer: +20 for an even win, then +18 as the favourite

// profile analysis
{
  const { analyse } = await import('../src/lib/profile.ts');
  const { buildWorld } = await import('../src/lib/people.ts');
  const { TIPS } = await import('../src/lib/tips.ts');
  for (const c of CATEGORIES) for (const a of c.attributes) assert.ok(TIPS[`${c.key}:${a}`], `tip for ${c.key}:${a}`);
  const { INFO } = await import('../src/lib/info.ts');
  for (const c of CATEGORIES) for (const a of c.attributes) assert.ok(INFO[`${c.key}:${a}`], `explanation for ${c.key}:${a}`);
  const mk = (id: number, creator: string, fill: number, shoot3: number) => {
    const r = emptyRatings();
    for (const c of CATEGORIES) r[c.key] = c.attributes.map(() => fill);
    r.shooting[2] = shoot3;
    return { creator, name: 'Keanu', person: 'Keanu', position: 'SG', number: '', team: '', photo: '', ratings: r, id, url: '', createdAt: '2026-12-0' + id, updatedAt: '' };
  };
  const world = buildWorld({ sheets: [mk(1, 'Rashid', 12, 6), mk(2, 'Niels', 14, 8), mk(3, 'Keanu', 15, 19)], people: [], games: [] } as any);
  const res = analyse(world.byId('keanu')!, 'Keanu')!;
  assert.equal(res.basis, 'others');
  assert.equal(res.fromOthers.length, 2);
  assert.equal(res.worst[0].attr, 'Three-Point'); // others gave 6 and 8
  assert.equal(res.gaps[0].attr, 'Three-Point'); // you say 19, they say 7
}

// game stat lines
{
  const { buildStatLineIssue, parseStatLineIssue, statLineError, boxAverages } = await import('../src/lib/model.ts');
  const { buildWorld, statLeaders, formatMetric } = await import('../src/lib/people.ts');
  const line = { person: 'Keanu', loggedBy: 'Keanu', date: '2026-12-08', opponent: 'Lions', minutes: 24, points: 12, plusMinus: 6, us: 54, them: 48 };
  assert.equal(statLineError(line), null);
  assert.ok(statLineError({ ...line, us: 50, them: 50 }));
  assert.ok(statLineError({ ...line, minutes: 99 }));
  const issue = buildStatLineIssue(line);
  assert.ok(issue.title.includes('W 54-48'));
  const parsed = parseStatLineIssue({ number: 20, body: issue.body, created_at: 'x' })!;
  assert.equal(parsed.points, 12);
  assert.equal(parseIssue({ body: issue.body }), null); // not a stat sheet
  assert.equal(parseStatLineIssue({ number: 21, body: buildStatLineIssue({ ...line, points: -3 }).body }), null);
  const two = [parsed, { ...parsed, id: 22, points: 20, minutes: 30, plusMinus: -4, us: 40, them: 50 }];
  const box = boxAverages(two)!;
  assert.deepEqual([box.games, box.ppg, box.mpg, box.pm, box.wins, box.losses, box.winPct], [2, 16, 27, 1, 1, 1, 50]);
  const w = buildWorld({ sheets: [], people: [], games: [], lines: [...two, { ...parsed, id: 23, person: 'Zeno', points: 30 }] } as any);
  assert.equal(statLeaders(w, 'ppg')[0].person.name, 'Zeno'); // new names show up too
  assert.equal(formatMetric(w.byId('keanu')!.box!, 'pm'), '+1');

  // made shots: points are worked out from them
  const shots = { ...line, points: 0, threes: 3, twos: 4, fts: 2 };
  const ps = parseStatLineIssue({ number: 30, body: buildStatLineIssue(shots).body, created_at: 'x' })!;
  assert.equal(ps.points, 3 * 3 + 4 * 2 + 2);
  assert.ok(buildStatLineIssue(shots).title.includes('19 pts'));
  assert.ok(statLineError({ ...shots, threes: 99 }));
  const mixed = boxAverages([ps, parsed])!; // one game with made shots, one older game without
  assert.deepEqual([mixed.tpg, mixed.twopg, mixed.ftpg], [3, 4, 2]);
  const w2 = buildWorld({ sheets: [], people: [], games: [], lines: [parsed, { ...ps, id: 31, person: 'Rashid', threes: 5, twos: 1, fts: 0, points: 17 }] } as any);
  const { statLeaders: sl } = await import('../src/lib/people.ts');
  assert.deepEqual(sl(w2, '3pm').map((p) => p.person.name), ['Rashid']); // Keanu's game has no made shots, so he's not in this list
}

// app rating in the odds + losers penalty
{
  const { leaderboard: lb2, winChance, lossPenalty, parseScore } = await import('../src/lib/elo.ts');
  assert.equal(winChance(1000, 1000), 0.5);
  assert.ok(winChance(1000, 1000, 70, 60, 65) > 0.6); // 10 OVR better → favourite
  const g1 = [{ id: 1, a: 'Keanu', b: 'Rashid', winner: 'Keanu', score: '', loggedBy: 'k', playedAt: '2026-12-01' }];
  const even = lb2(g1);
  const underdog = lb2(g1, undefined, (id) => (id === 'keanu' ? 55 : 75)); // Keanu much lower rated in the app, still wins
  const fav = lb2(g1, undefined, (id) => (id === 'keanu' ? 75 : 55)); // Keanu was the favourite
  const eloOf = (rows: any[], id: string) => rows.find((r) => r.id === id).elo;
  assert.ok(eloOf(underdog, 'keanu') > eloOf(even, 'keanu') && eloOf(even, 'keanu') > eloOf(fav, 'keanu'));
  const losses = Array.from({ length: 14 }, (_, i) => ({ id: i + 1, a: 'Keanu', b: 'Rashid', winner: 'Rashid', score: '', loggedBy: 'k', playedAt: `2026-11-${String(i + 1).padStart(2, '0')}` }));
  assert.equal(lossPenalty(losses.slice(0, 2), 'keanu').penalty, 1);
  assert.equal(lossPenalty(losses, 'keanu').penalty, 5); // capped, and only the last 10 count
  assert.equal(lossPenalty(losses, 'rashid').penalty, 0);
  const comeback = [...losses.slice(0, 3), ...Array.from({ length: 10 }, (_, i) => ({ id: 50 + i, a: 'Keanu', b: 'Rashid', winner: 'Keanu', score: '', loggedBy: 'k', playedAt: `2026-12-${String(i + 1).padStart(2, '0')}` }))];
  assert.equal(lossPenalty(comeback, 'keanu').penalty, 0); // 10 wins in a row push the old losses out
  const mixedForm = [losses[0], losses[1], losses[2], { ...losses[3], winner: 'Keanu' }];
  assert.equal(lossPenalty(mixedForm, 'keanu').penalty, 1); // 3 losses − 1 win = 2 × 0.5
  const { kFor } = await import('../src/lib/elo.ts');
  assert.equal(kFor(0), 40);
  assert.equal(kFor(10), 20);
  assert.deepEqual(parseScore('21-15'), [21, 15]);
  assert.equal(parseScore('abc'), null);

  // penalty shows up in the world
  const { buildWorld: bw } = await import('../src/lib/people.ts');
  const r = emptyRatings();
  const sheet = { creator: 'Niels', name: 'Keanu', person: 'Keanu', position: 'SG', number: '', team: '', photo: '', ratings: r, id: 1, url: '', createdAt: '2026-12-01', updatedAt: '' };
  const w = bw({ sheets: [sheet], people: [], games: losses.slice(0, 4), lines: [] } as any);
  const k = w.byId('keanu')!;
  assert.equal(k.baseOvr, 50);
  assert.equal(k.ovr, 48); // 4 losses × 0.5
}

console.log('All tests passed ✔');
