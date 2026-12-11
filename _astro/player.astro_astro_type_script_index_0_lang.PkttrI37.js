import{h as p,i as b,w as f,e as s,j as w,g as L,v as E,n as I}from"./card.DUn7cFnI.js";import{r as C}from"./octagons.CoXppH_f.js";import{w as N}from"./explain.BA7BqZUg.js";import{p as k,b as M}from"./roster.Cr6UKp3w.js";import"./radar.CeyFM6Fk.js";import"./elo.dpWLAljd.js";const m=document.getElementById("root"),i=new URLSearchParams(location.search),v=Number(i.get("id"));document.getElementById("back").href=p("");let e,n=[],r=null;const P='<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/></svg>';function h(){document.title=`${e.name} · Munches Ratings`;const t=new Date(e.createdAt).toLocaleDateString(void 0,{day:"numeric",month:"short",year:"numeric"}),o=k(e,M(n)),g=e.person||e.name,y=w(e.creator,L()),$=n.filter(a=>a.id!==e.id).sort((a,c)=>a.name.localeCompare(c.name)).map(a=>`<option value="${a.id}" ${r?.id===a.id?"selected":""}>${s(a.name)} · ${E(a.ratings)} (by ${s(a.creator)})</option>`).join(""),u=i.get("new")?"Stats saved!":i.get("saved")?"Changes saved!":"";m.innerHTML=`
      ${u?`<p class="toast">${u}</p>`:""}
      <section class="player-top">
        <div class="player-card">${I(e,{large:!0})}</div>
        <div class="player-info">
          <p class="byline">Stats by <a href="${p(`?by=${encodeURIComponent(e.creator)}`)}">${s(e.creator)}</a> · ${t}</p>
          ${o?`<a class="person-link" href="${p(`person/?id=${encodeURIComponent(o)}`)}"><span>Real player</span><b>${s(g)}</b><i>→</i></a>`:""}
          ${y?`<a class="btn btn-ink edit-btn" href="${p(`create/?edit=${e.id}`)}">${P}Edit my stats</a>`:""}
          <label class="compare">
            <span>Compare with</span>
            <select id="cmp"><option value="">Nobody</option>${$}</select>
          </label>
          ${r?`<div class="legend"><span class="l-a">${s(e.name)}</span><span class="l-b">${s(r.name)}</span></div>`:""}
        </div>
      </section>
      <h2 class="sec-title with-why">The <span class="tag">octagons</span> ${N("ovr")}</h2>
      <div id="oct"></div>
      <p class="source">Saved as <a href="${s(e.url)}" target="_blank" rel="noopener">GitHub issue #${e.id}</a></p>`,C(document.getElementById("oct"),e.ratings,r?.ratings??null),document.getElementById("cmp").addEventListener("change",a=>{const c=Number(a.target.value);r=n.find(d=>d.id===c)||null;const l=new URL(location.href);r?l.searchParams.set("vs",String(c)):l.searchParams.delete("vs"),["new","saved"].forEach(d=>(l.searchParams.delete(d),i.delete(d))),history.replaceState(null,"",l),h()})}async function R(){if(!v){m.innerHTML='<div class="empty"><b>No stat sheet selected.</b></div>';return}try{const t=await b(v);if(!t){m.innerHTML='<div class="empty"><b>This stat sheet does not exist (anymore).</b></div>';return}e=t,h(),window.addEventListener("creator-change",h);try{n=await f(!0),n.some(o=>o.id===t.id)||(n=[t,...n]),r=n.find(o=>o.id===Number(i.get("vs")))||null,h()}catch{}}catch(t){m.innerHTML=`<div class="empty"><b class="error">${s(t.message)}</b></div>`}}R();
