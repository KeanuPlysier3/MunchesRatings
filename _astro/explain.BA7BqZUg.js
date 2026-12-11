import{r as p,F as i}from"./card.DUn7cFnI.js";import{S as n,w as m,K as c,N as u,a as v,O as l,P as y,L as r,M as h}from"./elo.dpWLAljd.js";const g='<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>';function B(o,e="How is this calculated?"){return`<button type="button" class="why" data-explain="${o}" aria-label="${e}">${g}</button>`}const d=o=>`${Math.round(o*100)}%`,f=o=>`${o>0?"+":""}${o}`,w=(o,e,s)=>Math.round(o*((s?1:0)-e));function $(){const e=[{from:1,to:59,name:"Bronze",cls:"t-bronze"},{from:60,to:71,name:"Silver",cls:"t-silver"},{from:72,to:81,name:"Gold",cls:"t-gold"},{from:82,to:89,name:"Amethyst",cls:"t-amethyst"},{from:90,to:99,name:"Diamond",cls:"t-diamond"}].map(s=>`<span class="tier-seg ${s.cls}"><b>${s.name}</b><small>${s.from===1?"under 60":s.to===99?`${s.from}+`:`${s.from}–${s.to}`}</small></span>`).join("");return`<p>Every stat sheet has <b>56 stats</b> (7 octagons × 8), each from 1 to ${p}. The OVR is the average of all 56, turned into a score out of 99, like NBA 2K and FIFA.</p>
    <div class="ex-formula"><span>average of 56 stats</span><i>÷ ${p} × 99</i><span>= OVR</span></div>
    <div class="ex-examples">
      <div><b>10</b> on everything <i>→</i> <b>${i(10)}</b> OVR</div>
      <div><b>15</b> on everything <i>→</i> <b>${i(15)}</b> OVR</div>
      <div><b>20</b> on everything <i>→</i> <b>${i(20)}</b> OVR</div>
    </div>
    <p class="ex-label">The card colour shows the level</p>
    <div class="tier-bar">${e}</div>`}function x(){return`<p><b>OVR ranking:</b> everyone who rated a player counts equally. All their stat sheets are averaged stat by stat, and that average becomes the player's OVR. Your own rating of yourself counts too.</p>
    <div class="ex-table">
      <div><span>Keanu rates Rashid</span><b>70</b></div>
      <div><span>Niels rates Rashid</span><b>64</b></div>
      <div class="sum"><span>Rashid's OVR</span><b>67</b></div>
    </div>
    <p>A player's OVR can drop a little after losing 1v1s (see <button type="button" class="link" data-explain="form">losers penalty</button>).</p>
    <p><b>Game stats ranking:</b> totals from the games each player logged, divided by how many games they logged. Players without logged games don't show up there.</p>`}function E(){const o=c,e=[{label:"Beat an equal player",opp:n,won:!0},{label:"Beat someone 200 higher",opp:n+200,won:!0},{label:"Beat someone 200 lower",opp:n-200,won:!0},{label:"Lose to an equal player",opp:n,won:!1},{label:"Lose to someone 200 higher",opp:n+200,won:!1}].map(s=>{const t=m(n,s.opp),a=w(o,t,s.won);return`<div><span>${s.label}</span><small>chance ${d(t)}</small><b class="${a>=0?"up":"down"}">${f(a)}</b></div>`}).join("");return`<p>The 1v1 ladder uses <b>Elo</b>, the system chess has used since the 1960s. Everyone starts at <b>${n}</b>. After a game the winner gains points and the loser drops points.</p>
    <div class="ex-formula"><span>points</span><i>= K × (result − chance to win)</i></div>
    <p>Result is 1 for a win and 0 for a loss. <b>An upset gives a lot, an expected win gives little.</b> Examples for a new player (K = ${o}):</p>
    <div class="ex-table elo-ex">${e}</div>
    <p><b>K</b> is how fast your Elo moves: <b>${c}</b> for your first ${u} 1v1s, then <b>${v}</b>. Chess (FIDE) does the same, so new players reach their real level sooner.</p>
    <p>Only who won counts, not by how much. The score is just for the record.</p>`}function k(){const e={name:"Player A",elo:n,ovr:70},s={name:"Player B",elo:n,ovr:60},t=m(e.elo,s.elo,e.ovr,s.ovr,65),a=e.elo+(e.ovr-65)*l,b=s.elo+(s.ovr-65)*l;return`<p>The chance to win looks at two things: your <b>Elo</b> (how you did in 1v1s) and your <b>OVR</b> (how people rated you in the app).</p>
    <div class="ex-formula"><span>strength</span><i>= Elo + (OVR − group average) × ${l}</i></div>
    <p>So every OVR point above the group average counts as ${l} extra Elo. Sports models do this too: FiveThirtyEight's NBA Elo adds 100 points for playing at home.</p>
    <div class="ex-table">
      <div><span>${e.name}: Elo ${e.elo}, OVR ${e.ovr}</span><b>${Math.round(a)}</b></div>
      <div><span>${s.name}: Elo ${s.elo}, OVR ${s.ovr}</span><b>${Math.round(b)}</b></div>
    </div>
    <div class="odds ex-odds"><span class="odds-bar"><i style="width:${Math.round(t*100)}%"></i></span>
      <span class="odds-names"><b>A ${d(t)}</b><b>${d(1-t)} B</b></span></div>
    <p>Equal Elo, but A is rated 10 OVR higher, so A is the favourite. If B wins anyway, B gains more Elo.</p>
    <p>Not rated yet? Then you count as average.</p>`}function O(){const o=["L","L","W","L","W","L"];let e=0;const s=o.map(t=>{e+=t==="L"?1:-1;const a=Math.min(h,Math.max(0,e)*r);return`<li><i class="f-${t}">${t}</i><span>${a?`−${a}`:"0"}</span></li>`}).join("");return`<p>Losing 1v1s puts you in a <b>cold streak</b>: your OVR drops a little, like NBA 2K lowers a player's rating after bad games.</p>
    <ul class="ex-list">
      <li>Only your <b>last ${y}</b> 1v1s count.</li>
      <li>Each loss: <b>−${r}</b> OVR. Each win gives <b>+${r}</b> back.</li>
      <li>Never more than <b>−${h}</b>, and never above your normal OVR.</li>
    </ul>
    <p class="ex-label">Example: 6 games, oldest first, and the OVR change after each</p>
    <ol class="streak">${s}</ol>
    <p>4 losses − 2 wins = 2 × ${r} = <b>−1 OVR</b>. Win a couple of games and it's gone. The stat sheets themselves never change; this only touches the OVR in Rankings and on player pages.</p>`}function R(){return`<p>These come from the games you log in your profile (tap your name, then <b>My games</b>).</p>
    <div class="ex-formula"><span>PTS</span><i>= 3 × threes + 2 × twos + 1 × free throws</i></div>
    <div class="ex-examples"><div>3 threes, 4 twos, 2 free throws <i>→</i> 9 + 8 + 2 = <b>19 PTS</b></div></div>
    <div class="ex-table defs">
      <div><span><b>Per game</b></span><small>total ÷ number of games</small></div>
      <div><span><b>MIN</b></span><small>minutes you played</small></div>
      <div><span><b>+/-</b></span><small>your team's points minus the other team's points while you were on the court</small></div>
      <div><span><b>Win %</b></span><small>games your team won ÷ games logged (from the final score)</small></div>
    </div>
    <p>Older games logged before made shots existed only count for total points, not for 3PT / 2PT / FT.</p>`}const V=[{key:"ovr",title:"What is OVR?",render:$},{key:"rankings",title:"How are the rankings made?",render:x},{key:"elo",title:"How does 1v1 Elo work?",render:E},{key:"odds",title:"Where does the chance to win come from?",render:k},{key:"form",title:"Losers penalty (cold streak)",render:O},{key:"stats",title:"Game stats: PTS, MIN, +/-, Win %",render:R}];function A(o=""){const e=document.getElementById("help-sheet");if(!e)return;const s=e.querySelector(".help-body");s.innerHTML=V.map(a=>`<details class="exp" id="exp-${a.key}"${a.key===o?" open":""}>
        <summary>${a.title}</summary><div class="exp-body">${a.render()}</div></details>`).join("")+`<p class="exp-src">Based on how chess (FIDE Elo), FiveThirtyEight's NBA Elo and NBA 2K / FIFA ratings work.</p>`,e.open||e.showModal();const t=e.querySelector(".me-panel");t.scrollTop=0,o&&requestAnimationFrame(()=>document.getElementById(`exp-${o}`)?.scrollIntoView({block:"start"}))}function M(){document.addEventListener("click",o=>{const e=o.target.closest("[data-explain]");if(!e)return;o.preventDefault();const s=e.dataset.explain,t=document.getElementById("help-sheet");if(t?.open&&t.contains(e)){const a=document.getElementById(`exp-${s}`);a&&(a.open=!0,a.scrollIntoView({block:"start",behavior:"smooth"}));return}A(s)})}export{M as i,B as w};
