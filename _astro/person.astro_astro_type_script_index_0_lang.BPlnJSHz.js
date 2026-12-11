import{h as r,f as u,e as s,j as w,g as I,n as h}from"./card.DUn7cFnI.js";import{b as L,r as g,a as k,p as $}from"./people.DhgQyvmw.js";import{r as E}from"./octagons.CoXppH_f.js";import{p as R,g as C}from"./profile.DODzDA1q.js";import{w as d}from"./explain.BA7BqZUg.js";import"./elo.dpWLAljd.js";import"./roster.Cr6UKp3w.js";import"./radar.CeyFM6Fk.js";const m=document.getElementById("root"),b=new URLSearchParams(location.search),B=b.get("id")||"";document.getElementById("back").href=r("players/");let o,e,t=null;function v(){document.title=`${e.person.name} · Munches Ratings`;const n=g(o).findIndex(a=>a.person.id===e.person.id)+1,l=r(`create/?person=${encodeURIComponent(e.person.name)}`),i=e.sheets.find(a=>w(a.creator,I())),f=i?`<a class="btn btn-ink rate-btn" href="${r(`create/?edit=${i.id}`)}"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/></svg>Edit my stats</a>`:`<a class="btn btn-ink rate-btn" href="${l}">Rate ${s(e.person.name)} yourself</a>`,c=e.elo,y=g(o).filter(a=>a.person.id!==e.person.id).map(a=>`<option value="${s(a.person.id)}" ${t?.person.id===a.person.id?"selected":""}>${s(a.person.name)} · ${a.ovr}</option>`).join("");m.innerHTML=`
      <section class="player-top">
        <div class="player-card">${e.avg?h(k(e),{large:!0,ovr:e.ovr??void 0,meta:`Average of ${e.sheets.length} rating${e.sheets.length>1?"s":""}`})+($(e)?`<p class="penalty-note">Base ${e.baseOvr} · ${s($(e))} ${d("form")}</p>`:""):`<div class="empty"><b>${s(e.person.name)} hasn't been rated yet.</b><a class="btn btn-lime" href="${l}">Rate ${s(e.person.name)}</a></div>`}</div>
        <div class="player-info">
          <div class="facts">
            ${n?`<div class="fact lime"><b>#${n}</b><span>Ranking</span></div>`:""}
            <div class="fact orange"><b>${c?c.elo:"–"}</b><span>1v1 Elo ${d("elo")}</span></div>
            <div class="fact purple"><b>${c?`${c.wins}–${c.losses}`:"0–0"}</b><span>1v1 W–L</span></div>
          </div>
          ${e.raters.length?`<p class="byline">Rated by ${e.raters.map(a=>`<a href="${r(`?by=${encodeURIComponent(a)}`)}">${s(a)}</a>`).join(", ")}</p>`:""}
          ${e.avg?`<label class="compare"><span>Compare with</span><select id="cmp"><option value="">Nobody</option>${y}</select></label>
                 ${t?`<div class="legend"><span class="l-a">${s(e.person.name)}</span><span class="l-b">${s(t.person.name)}</span></div>`:""}
                 ${f}`:""}
        </div>
      </section>
      ${e.box?`<h2 class="sec-title with-why">Per <span class="tag tag-purple">game</span> ${d("stats")}</h2>
             ${R(e.box)}
             <details class="recent-games"><summary>Recent games (${e.lines.length})</summary>
               <ul class="glog">${e.lines.slice(0,10).map(a=>C(a,!1)).join("")}</ul>
             </details>`:""}
      ${e.avg?`<h2 class="sec-title with-why">Average <span class="tag">octagons</span> ${d("ovr")}</h2><div id="oct"></div>`:""}

      ${e.sheets.length?`<h2 class="sec-title">Stat <span class="tag tag-orange">sheets</span></h2>
             <div class="grid">${e.sheets.map(a=>h(a,{href:r(`player/?id=${a.id}`),meta:`by ${a.creator}`})).join("")}</div>`:""}`,e.avg&&E(document.getElementById("oct"),e.avg,t?.avg??null),document.getElementById("cmp")?.addEventListener("change",a=>{t=o.byId(a.target.value)||null;const p=new URL(location.href);t?p.searchParams.set("vs",t.person.id):p.searchParams.delete("vs"),history.replaceState(null,"",p),v()})}u().then(n=>{o=L(n);const l=o.byId(B);if(!l){m.innerHTML=`<div class="empty"><b>This player isn't on the list.</b><a class="btn btn-lime" href="${r("players/")}">See all players</a></div>`;return}e=l,window.addEventListener("creator-change",()=>v());const i=o.byId(b.get("vs")||"");t=i?.avg?i:null,v()}).catch(n=>{m.innerHTML=`<div class="empty"><b class="error">${s(n.message)}</b></div>`});
