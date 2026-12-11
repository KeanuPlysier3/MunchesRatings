// "How it works": one sheet with a fold-out section per topic.
// Every ⓘ button with data-explain="<topic>" opens this sheet at that topic.
// The examples are calculated with the same functions the site uses, so they're always correct.
import { MAX } from './attributes.ts';
import { K_NEW, K_NORMAL, LOSS_PENALTY, MAX_PENALTY, NEW_GAMES, OVR_WEIGHT, PENALTY_WINDOW, START, kFor, winChance } from './elo.ts';
import { to99 } from './model.ts';

export type Topic = 'ovr' | 'rankings' | 'elo' | 'odds' | 'form' | 'stats';

const INFO_SVG =
  '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>'; // Lucide "info"

/** Small ⓘ button that opens the explanation for a topic. */
export function why(topic: Topic, label = 'How is this calculated?'): string {
  return `<button type="button" class="why" data-explain="${topic}" aria-label="${label}">${INFO_SVG}</button>`;
}

const pct = (v: number) => `${Math.round(v * 100)}%`;
const signed = (v: number) => `${v > 0 ? '+' : ''}${v}`;
const gain = (k: number, chance: number, won: boolean) => Math.round(k * ((won ? 1 : 0) - chance));

function ovrSection(): string {
  const tiers = [
    { from: 1, to: 59, name: 'Bronze', cls: 't-bronze' },
    { from: 60, to: 71, name: 'Silver', cls: 't-silver' },
    { from: 72, to: 81, name: 'Gold', cls: 't-gold' },
    { from: 82, to: 89, name: 'Amethyst', cls: 't-amethyst' },
    { from: 90, to: 99, name: 'Diamond', cls: 't-diamond' },
  ];
  const bar = tiers
    .map((t) => `<span class="tier-seg ${t.cls}"><b>${t.name}</b><small>${t.from === 1 ? 'under 60' : t.to === 99 ? `${t.from}+` : `${t.from}–${t.to}`}</small></span>`)
    .join('');
  return `<p>Every stat sheet has <b>56 stats</b> (7 octagons × 8), each from 1 to ${MAX}. The OVR is the average of all 56, turned into a score out of 99, like NBA 2K and FIFA.</p>
    <div class="ex-formula"><span>average of 56 stats</span><i>÷ ${MAX} × 99</i><span>= OVR</span></div>
    <div class="ex-examples">
      <div><b>10</b> on everything <i>→</i> <b>${to99(10)}</b> OVR</div>
      <div><b>15</b> on everything <i>→</i> <b>${to99(15)}</b> OVR</div>
      <div><b>20</b> on everything <i>→</i> <b>${to99(20)}</b> OVR</div>
    </div>
    <p class="ex-label">The card colour shows the level</p>
    <div class="tier-bar">${bar}</div>`;
}

function rankingsSection(): string {
  return `<p><b>OVR ranking:</b> everyone who rated a player counts equally. All their stat sheets are averaged stat by stat, and that average becomes the player's OVR. Your own rating of yourself counts too.</p>
    <div class="ex-table">
      <div><span>Keanu rates Rashid</span><b>70</b></div>
      <div><span>Niels rates Rashid</span><b>64</b></div>
      <div class="sum"><span>Rashid's OVR</span><b>67</b></div>
    </div>
    <p>A player's OVR can drop a little after losing 1v1s (see <button type="button" class="link" data-explain="form">losers penalty</button>).</p>
    <p><b>Game stats ranking:</b> totals from the games each player logged, divided by how many games they logged. Players without logged games don't show up there.</p>`;
}

function eloSection(): string {
  const k = K_NEW;
  const rows = [
    { label: 'Beat an equal player', opp: START, won: true },
    { label: 'Beat someone 200 higher', opp: START + 200, won: true },
    { label: 'Beat someone 200 lower', opp: START - 200, won: true },
    { label: 'Lose to an equal player', opp: START, won: false },
    { label: 'Lose to someone 200 higher', opp: START + 200, won: false },
  ]
    .map((r) => {
      const c = winChance(START, r.opp);
      const g = gain(k, c, r.won);
      return `<div><span>${r.label}</span><small>chance ${pct(c)}</small><b class="${g >= 0 ? 'up' : 'down'}">${signed(g)}</b></div>`;
    })
    .join('');
  return `<p>The 1v1 ladder uses <b>Elo</b>, the system chess has used since the 1960s. Everyone starts at <b>${START}</b>. After a game the winner gains points and the loser drops points.</p>
    <div class="ex-formula"><span>points</span><i>= K × (result − chance to win)</i></div>
    <p>Result is 1 for a win and 0 for a loss. <b>An upset gives a lot, an expected win gives little.</b> Examples for a new player (K = ${k}):</p>
    <div class="ex-table elo-ex">${rows}</div>
    <p><b>K</b> is how fast your Elo moves: <b>${K_NEW}</b> for your first ${NEW_GAMES} 1v1s, then <b>${K_NORMAL}</b>. Chess (FIDE) does the same, so new players reach their real level sooner.</p>
    <p>Only who won counts, not by how much. The score is just for the record.</p>`;
}

function oddsSection(): string {
  const avg = 65;
  const a = { name: 'Player A', elo: START, ovr: 70 };
  const b = { name: 'Player B', elo: START, ovr: 60 };
  const c = winChance(a.elo, b.elo, a.ovr, b.ovr, avg);
  const sa = a.elo + (a.ovr - avg) * OVR_WEIGHT;
  const sb = b.elo + (b.ovr - avg) * OVR_WEIGHT;
  return `<p>The chance to win looks at two things: your <b>Elo</b> (how you did in 1v1s) and your <b>OVR</b> (how people rated you in the app).</p>
    <div class="ex-formula"><span>strength</span><i>= Elo + (OVR − group average) × ${OVR_WEIGHT}</i></div>
    <p>So every OVR point above the group average counts as ${OVR_WEIGHT} extra Elo. Sports models do this too: FiveThirtyEight's NBA Elo adds 100 points for playing at home.</p>
    <div class="ex-table">
      <div><span>${a.name}: Elo ${a.elo}, OVR ${a.ovr}</span><b>${Math.round(sa)}</b></div>
      <div><span>${b.name}: Elo ${b.elo}, OVR ${b.ovr}</span><b>${Math.round(sb)}</b></div>
    </div>
    <div class="odds ex-odds"><span class="odds-bar"><i style="width:${Math.round(c * 100)}%"></i></span>
      <span class="odds-names"><b>A ${pct(c)}</b><b>${pct(1 - c)} B</b></span></div>
    <p>Equal Elo, but A is rated 10 OVR higher, so A is the favourite. If B wins anyway, B gains more Elo.</p>
    <p>Not rated yet? Then you count as average.</p>`;
}

function formSection(): string {
  const example: ('W' | 'L')[] = ['L', 'L', 'W', 'L', 'W', 'L'];
  let net = 0;
  const steps = example
    .map((r) => {
      net += r === 'L' ? 1 : -1;
      const pen = Math.min(MAX_PENALTY, Math.max(0, net) * LOSS_PENALTY);
      return `<li><i class="f-${r}">${r}</i><span>${pen ? `−${pen}` : '0'}</span></li>`;
    })
    .join('');
  return `<p>Losing 1v1s puts you in a <b>cold streak</b>: your OVR drops a little, like NBA 2K lowers a player's rating after bad games.</p>
    <ul class="ex-list">
      <li>Only your <b>last ${PENALTY_WINDOW}</b> 1v1s count.</li>
      <li>Each loss: <b>−${LOSS_PENALTY}</b> OVR. Each win gives <b>+${LOSS_PENALTY}</b> back.</li>
      <li>Never more than <b>−${MAX_PENALTY}</b>, and never above your normal OVR.</li>
    </ul>
    <p class="ex-label">Example: 6 games, oldest first, and the OVR change after each</p>
    <ol class="streak">${steps}</ol>
    <p>4 losses − 2 wins = 2 × ${LOSS_PENALTY} = <b>−1 OVR</b>. Win a couple of games and it's gone. The stat sheets themselves never change; this only touches the OVR in Rankings and on player pages.</p>`;
}

function statsSection(): string {
  return `<p>These come from the games you log in your profile (tap your name, then <b>My games</b>).</p>
    <div class="ex-formula"><span>PTS</span><i>= 3 × threes + 2 × twos + 1 × free throws</i></div>
    <div class="ex-examples"><div>3 threes, 4 twos, 2 free throws <i>→</i> 9 + 8 + 2 = <b>19 PTS</b></div></div>
    <div class="ex-table defs">
      <div><span><b>Per game</b></span><small>total ÷ number of games</small></div>
      <div><span><b>MIN</b></span><small>minutes you played</small></div>
      <div><span><b>+/-</b></span><small>your team's points minus the other team's points while you were on the court</small></div>
      <div><span><b>Win %</b></span><small>games your team won ÷ games logged (from the final score)</small></div>
    </div>
    <p>Older games logged before made shots existed only count for total points, not for 3PT / 2PT / FT.</p>`;
}

const TOPICS: { key: Topic; title: string; render: () => string }[] = [
  { key: 'ovr', title: 'What is OVR?', render: ovrSection },
  { key: 'rankings', title: 'How are the rankings made?', render: rankingsSection },
  { key: 'elo', title: 'How does 1v1 Elo work?', render: eloSection },
  { key: 'odds', title: 'Where does the chance to win come from?', render: oddsSection },
  { key: 'form', title: 'Losers penalty (cold streak)', render: formSection },
  { key: 'stats', title: 'Game stats: PTS, MIN, +/-, Win %', render: statsSection },
];

export function openExplain(topic: Topic | '' = ''): void {
  const dialog = document.getElementById('help-sheet') as HTMLDialogElement | null;
  if (!dialog) return;
  const body = dialog.querySelector('.help-body') as HTMLElement;
  body.innerHTML =
    TOPICS.map(
      (t) => `<details class="exp" id="exp-${t.key}"${t.key === topic ? ' open' : ''}>
        <summary>${t.title}</summary><div class="exp-body">${t.render()}</div></details>`,
    ).join('') +
    `<p class="exp-src">Based on how chess (FIDE Elo), FiveThirtyEight's NBA Elo and NBA 2K / FIFA ratings work.</p>`;
  if (!dialog.open) dialog.showModal();
  const panel = dialog.querySelector('.me-panel') as HTMLElement;
  panel.scrollTop = 0;
  if (topic) requestAnimationFrame(() => document.getElementById(`exp-${topic}`)?.scrollIntoView({ block: 'start' }));
}

/** One listener for the whole site: any element with data-explain opens the sheet. */
export function initExplain(): void {
  document.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest('[data-explain]') as HTMLElement | null;
    if (!el) return;
    e.preventDefault();
    const topic = el.dataset.explain as Topic;
    const dialog = document.getElementById('help-sheet') as HTMLDialogElement | null;
    // a link inside the sheet: just open that section
    if (dialog?.open && dialog.contains(el)) {
      const d = document.getElementById(`exp-${topic}`) as HTMLDetailsElement | null;
      if (d) {
        d.open = true;
        d.scrollIntoView({ block: 'start', behavior: 'smooth' });
      }
      return;
    }
    openExplain(topic);
  });
}
