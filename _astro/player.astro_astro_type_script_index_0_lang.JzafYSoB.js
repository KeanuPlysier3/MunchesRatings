import{l as $,f as r,o as k,C as b,b as T,i as g,a as S,d as B}from"./card.BRBxFVDC.js";import{h as L}from"./config.BrHab7_3.js";import{r as H}from"./radar.CB9NGxb5.js";const p=document.getElementById("root"),u=new URLSearchParams(location.search),h=Number(u.get("id"));document.getElementById("back").href=L("");let n,i=[],c=null,v="overview";const f=t=>b.map(s=>Math.round(B(t.ratings,s.key)*10)/10);function w(){const t=v==="overview",s=b.find(d=>d.key===v),m=t?b.map(d=>d.name):s.attributes,e=t?f(n):n.ratings[s.key],a=c?t?f(c):c.ratings[s.key]:null,o=m.map((d,l)=>{const I=e[l]/g*100,M=a?a[l]/g*100:0;return`<li><span class="sl-name">${r(d)}</span>
          <span class="sl-bars"><i style="width:${I}%"></i>${a?`<i class="b" style="width:${M}%"></i>`:""}</span>
          <b>${Number.isInteger(e[l])?e[l]:e[l].toFixed(1)}</b>${a?`<b class="b">${Number.isInteger(a[l])?a[l]:a[l].toFixed(1)}</b>`:""}</li>`}).join(""),y=t?k(n.ratings):S(n.ratings,s.key);return`<div class="chart-card">
        <div class="chart-head"><h2>${t?"Overview":r(s.name)}</h2><span class="score-pill">${y}</span></div>
        ${H({labels:m,a:e,b:a})}
      </div>
      <ul class="statlist${a?" cmp":""}">${o}</ul>`}function E(){document.title=`${n.name} · Munches Ratings`;const t=new Date(n.createdAt).toLocaleDateString(void 0,{day:"numeric",month:"short",year:"numeric"}),s=i.filter(e=>e.id!==n.id).sort((e,a)=>e.name.localeCompare(a.name)).map(e=>`<option value="${e.id}" ${c?.id===e.id?"selected":""}>${r(e.name)} · ${k(e.ratings)} (by ${r(e.creator)})</option>`).join(""),m=[{key:"overview",name:"Overview",color:"ink"},...b].map(e=>`<button type="button" class="tab${v===e.key?" on":""}" data-tab="${e.key}" data-color="${e.color}">${r(e.name)}</button>`).join("");p.innerHTML=`
      ${u.get("new")?'<p class="toast">Player saved!</p>':""}
      <section class="player-top">
        <div class="player-card">${T(n,{large:!0})}</div>
        <div class="player-info">
          <p class="byline">Rated by <a href="${L(`?by=${encodeURIComponent(n.creator)}`)}">${r(n.creator)}</a> · ${t}</p>
          <label class="compare">
            <span>Compare with</span>
            <select id="cmp"><option value="">Nobody</option>${s}</select>
          </label>
          ${c?`<div class="legend"><span class="l-a">${r(n.name)}</span><span class="l-b">${r(c.name)}</span></div>`:""}
        </div>
      </section>
      <h2 class="sec-title">The <span class="tag">octagons</span></h2>
      <nav class="tabs" id="tabs">${m}</nav>
      <section id="chart-area">${w()}</section>
      <p class="source">Saved as <a href="${r(n.url)}" target="_blank" rel="noopener">GitHub issue #${n.id}</a></p>`,document.getElementById("cmp").addEventListener("change",e=>{const a=Number(e.target.value);c=i.find(y=>y.id===a)||null;const o=new URL(location.href);c?o.searchParams.set("vs",String(a)):o.searchParams.delete("vs"),o.searchParams.delete("new"),u.delete("new"),history.replaceState(null,"",o),E()}),document.getElementById("tabs").addEventListener("click",e=>{const a=e.target.closest("button.tab");a&&(v=a.dataset.tab,document.querySelectorAll(".tab").forEach(o=>o.classList.toggle("on",o===a)),a.scrollIntoView({inline:"center",block:"nearest",behavior:"smooth"}),document.getElementById("chart-area").innerHTML=w())})}async function N(){if(!h){p.innerHTML='<div class="empty"><b>No player selected.</b></div>';return}try{i=await $();let t=i.find(s=>s.id===h);if(t||(i=await $(!0),t=i.find(s=>s.id===h)),!t){p.innerHTML='<div class="empty"><b>This player does not exist (anymore).</b></div>';return}n=t,c=i.find(s=>s.id===Number(u.get("vs")))||null,E()}catch(t){p.innerHTML=`<div class="empty"><b class="error">${r(t.message)}</b></div>`}}N();
