/* Week navigation + month grid. Works with app.js (weekOffset, sel, renderAll). */
let mY = new Date().getFullYear(), mM = new Date().getMonth(), monthOn = false;
const monday = d => { const x = new Date(d); x.setHours(12,0,0,0); x.setDate(x.getDate() - ((x.getDay()+6)%7)); return x; };

function goTo(d){                       // jump to the week (and day) containing date d
  weekOffset = Math.round((monday(d) - monday(new Date())) / 6048e5);
  sel = (d.getDay()+6)%7; monthOn = false; renderAll();
}
function renderNav(){
  const a = new Date(dateKey(0)+'T12:00'), b = new Date(dateKey(6)+'T12:00'), o = {month:'short', day:'numeric'};
  $('#weekLabel').textContent = a.toLocaleDateString(undefined,o)+' – '+b.toLocaleDateString(undefined,o)+(weekOffset===0?' · this week':'');
  $('#month').hidden = !monthOn; $('#weekView').hidden = monthOn;
  $('#monthB').textContent = monthOn ? 'Week view' : 'Month view';
  if(monthOn) drawMonth();
}
function drawMonth(){
  const first = new Date(mY,mM,1,12), start = monday(first), todayK = iso(new Date());
  let h = `<div class="m-head"><button class="icon" id="mPrev" aria-label="Previous month">‹</button><h3>${first.toLocaleDateString(undefined,{month:'long',year:'numeric'})}</h3><button class="icon" id="mNext" aria-label="Next month">›</button></div><div class="m-grid">`
        + DAYS.map(d=>`<b class="m-dow">${d}</b>`).join('');
  for(let i=0;i<42;i++){
    const d = new Date(start); d.setDate(start.getDate()+i);
    const k = iso(d), ev = evOn(k,(d.getDay()+6)%7);
    h += `<button class="m-cell ${d.getMonth()!==mM?'out':''} ${k===todayK?'now':''}" data-k="${k}" aria-label="${k}"><span>${d.getDate()}</span>
      <i class="m-dots">${[...new Set(ev.map(e=>e.genre))].slice(0,4).map(g=>`<u style="background:${GENRES[g].c}"></u>`).join('')}</i>${ev.length?`<small>${ev.length}</small>`:''}</button>`;
  }
  $('#month').innerHTML = h + '</div>';
}
$('#prevW').onclick  = () => { weekOffset--; renderAll(); };
$('#nextW').onclick  = () => { weekOffset++; renderAll(); };
$('#todayB').onclick = () => goTo(new Date());
$('#monthB').onclick = () => { monthOn = !monthOn; if(monthOn){ const d = new Date(dateKey(sel)+'T12:00'); mY = d.getFullYear(); mM = d.getMonth(); } renderAll(); };
$('#month').onclick = e => {
  if(e.target.closest('#mPrev')){ if(--mM<0){ mM=11; mY--; } drawMonth(); }
  else if(e.target.closest('#mNext')){ if(++mM>11){ mM=0; mY++; } drawMonth(); }
  else { const c = e.target.closest('[data-k]'); if(c) goTo(new Date(c.dataset.k+'T12:00')); }
};
window.afterRender = renderNav; renderNav();
