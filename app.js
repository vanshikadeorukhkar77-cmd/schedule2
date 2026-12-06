/* Setlist – your week as a record. No dependencies; data lives in your browser (localStorage). */
const $ = s => document.querySelector(s);
const DAYS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const GENRES = {
  focus:{n:'Focus',c:'#8a63ff'}, class:{n:'Class',c:'#2de2e6'}, move:{n:'Move',c:'#9dff6b'},
  social:{n:'Social',c:'#ff4fa3'}, chill:{n:'Chill',c:'#ffb020'}, life:{n:'Life',c:'#7aa2ff'}
};
const MOODS = ['😴','😐','🙂','😄','🔥'];
const KEY = 'setlist.v1';

let S = load() || {
  events:[
    {id:1,title:'Morning run',days:[0,2,4],start:'06:30',end:'07:15',genre:'move',place:'Riverside track',energy:4,notes:'',done:{}},
    {id:2,title:'Deep work block',days:[0,1,2,3,4],start:'09:00',end:'11:30',genre:'focus',place:'Library',energy:5,notes:'Phone in the bag.',done:{}},
    {id:3,title:'Lecture',days:[1,3],start:'12:00',end:'13:30',genre:'class',place:'Hall B',energy:3,notes:'',done:{}},
    {id:4,title:'Band practice',days:[2,5],start:'18:00',end:'20:00',genre:'social',place:'Garage',energy:5,notes:'Bring the cables.',done:{}},
    {id:5,title:'Wind-down playlist',days:[0,1,2,3,4,5,6],start:'22:00',end:'22:45',genre:'chill',place:'Home',energy:1,notes:'',done:{}}
  ],
  todos:[{t:'Try adding your own track ↗',d:false}], moods:{}, notes:{}, nid:6
};
let sel = (new Date().getDay()+6)%7;
let editing = null;

function load(){ try{ return JSON.parse(localStorage.getItem(KEY)); }catch{ return null; } }
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch{} }
const toMin = t => { const [h,m]=t.split(':').map(Number); return h*60+m; };
const fmt = t => { let [h,m]=t.split(':').map(Number); const ap=h>=12?'pm':'am'; h=h%12||12; return `${h}:${String(m).padStart(2,'0')} ${ap}`; };
const todayIdx = () => (new Date().getDay()+6)%7;
let weekOffset = 0;  // 0 = this week, 1 = next week, -1 = last week …
const iso = d => { const z=new Date(d.getTime()-d.getTimezoneOffset()*6e4); return z.toISOString().slice(0,10); };
function dateKey(idx, off=weekOffset){ const d=new Date(); d.setDate(d.getDate()-todayIdx()+idx+off*7); return iso(d); }
const evOn = (k,i) => S.events.filter(e=>e.date?e.date===k:e.days.includes(i)).sort((a,b)=>toMin(a.start)-toMin(b.start));
const dayEvents = (i, off=weekOffset) => evOn(dateKey(i,off), i);
function toast(m){ const t=$('#toast'); t.textContent=m; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),1800); }
const esc = s => String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- render ---------- */
function renderDays(){
  $('#days').innerHTML = DAYS.map((d,i)=>{
    const ev = dayEvents(i);
    const dots = [...new Set(ev.map(e=>e.genre))].slice(0,5).map(g=>`<i style="background:${GENRES[g].c}"></i>`).join('');
    const dt = new Date(dateKey(i)+'T12:00').getDate();
    return `<button class="day ${i===sel?'sel':''} ${i===todayIdx()&&weekOffset===0?'today':''}" data-i="${i}"><b>${d}</b><small>${dt}</small><span class="dots">${dots}</span></button>`;
  }).join('');
}
function renderList(){
  const ev = dayEvents(sel), k = dateKey(sel), now = new Date(), nm = now.getHours()*60+now.getMinutes();
  $('#dayTitle').textContent = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][sel] + ' · '+new Date(k+'T12:00').toLocaleDateString(undefined,{month:'short',day:'numeric'})+(sel===todayIdx()&&weekOffset===0?' · today':'');
  const mins = ev.reduce((a,e)=>a+toMin(e.end)-toMin(e.start),0);
  $('#dayStats').textContent = ev.length ? `${ev.length} tracks · ${(mins/60).toFixed(1)} h` : 'Free day';
  $('#list').innerHTML = ev.length ? ev.map(e=>{
    const g=GENRES[e.genre], done=!!e.done[k], live = sel===todayIdx() && weekOffset===0 && toMin(e.start)<=nm && nm<toMin(e.end);
    const bars=[1,2,3,4,5].map(n=>`<i class="${n<=e.energy?'on':''}" style="height:${4+n*2}px"></i>`).join('');
    return `<li class="track ${done?'done':''} ${live?'live':''}" style="--c:${g.c}">
      <div class="t-time">${fmt(e.start)}<small>${fmt(e.end)}</small></div>
      <div><div class="t-title">${esc(e.title)}</div>
        <div class="t-meta"><span class="tag">${g.n}</span>${e.place?`<span>📍 ${esc(e.place)}</span>`:''}<span class="en" title="Energy ${e.energy}/5">${bars}</span></div>
        ${e.notes?`<div class="t-notes">${esc(e.notes)}</div>`:''}</div>
      <div class="t-act"><button class="icon chk ${done?'on':''}" data-a="done" data-id="${e.id}" aria-label="Mark done">✓</button>
      <button class="icon" data-a="edit" data-id="${e.id}" aria-label="Edit">✎</button></div></li>`;
  }).join('') : `<li class="empty">Nothing booked. Hit “New track” to add something.</li>`;
  renderCurve(ev);
}
function renderCurve(ev){
  const W=600,H=60,s=6*60,e=24*60;
  if(!ev.length){ $('#curve').innerHTML=''; return; }
  const pts=[[0,H]]; ev.forEach(x=>{ const a=(toMin(x.start)-s)/(e-s)*W, b=(toMin(x.end)-s)/(e-s)*W, y=H-4-(x.energy/5)*(H-12);
    pts.push([Math.max(a-8,0),H-2],[a,y],[b,y],[Math.min(b+8,W),H-2]); }); pts.push([W,H]);
  const d = pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join('');
  $('#curve').innerHTML = `<defs><linearGradient id="cg" x1="0" x2="1"><stop offset="0" style="stop-color:var(--cyan)"/><stop offset=".5" style="stop-color:var(--violet)"/><stop offset="1" style="stop-color:var(--pink)"/></linearGradient></defs>
    <path d="${d}Z" fill="url(#cg)" opacity=".25"/><path d="${d}" fill="none" stroke="url(#cg)" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
}
function renderMix(){
  const tot={}; for(let i=0;i<7;i++) dayEvents(i).forEach(e=>{ tot[e.genre]=(tot[e.genre]||0)+(toMin(e.end)-toMin(e.start))/60; });
  const max=Math.max(1,...Object.values(tot));
  $('#mix').innerHTML = Object.entries(GENRES).map(([k,g])=>`<div class="mix-row" style="--c:${g.c}"><span>${g.n}</span><div class="b"><i style="width:${(tot[k]||0)/max*100}%"></i></div><span>${(tot[k]||0).toFixed(1)}h</span></div>`).join('');
}
function renderSide(){
  $('#todos').innerHTML = S.todos.map((t,i)=>`<li class="${t.d?'d':''}"><input type="checkbox" data-i="${i}" ${t.d?'checked':''} aria-label="Done"><span>${esc(t.t)}</span><button data-x="${i}" aria-label="Remove">×</button></li>`).join('');
  const k=dateKey(todayIdx(),0);
  $('#moods').innerHTML = MOODS.map((m,i)=>`<button class="mood ${S.moods[k]===i?'on':''}" data-m="${i}">${m}</button>`).join('');
  $('#note').value = S.notes[k]||'';
}
function renderAll(){ renderDays(); renderList(); renderMix(); renderSide(); window.afterRender&&afterRender(); }

/* ---------- now playing ---------- */
let playing=false;
function tick(){
  const now=new Date(), nm=now.getHours()*60+now.getMinutes()+now.getSeconds()/60, ev=dayEvents(todayIdx(),0);
  const cur=ev.find(e=>toMin(e.start)<=nm&&nm<toMin(e.end)), next=ev.find(e=>toMin(e.start)>nm);
  $('#dateline').textContent = now.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})+' · '+now.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'});
  playing=!!cur||!!window.spotifyPlaying;
  $('#vinyl').classList.toggle('on',playing);
  const show=cur||next; window.blockGenre=show?show.genre:null;
  if(show){
    const g=GENRES[show.genre]; $('#vinylLabel').style.background=g.c;
    $('#npTitle').textContent=show.title;
    $('#npMeta').textContent=`${g.n}${show.place?' · '+show.place:''} · ${fmt(show.start)} – ${fmt(show.end)}`;
    if(cur){ const s=toMin(cur.start),e=toMin(cur.end);
      $('#npState').textContent='Now playing'; $('#npBar').style.width=((nm-s)/(e-s)*100)+'%';
      $('#npElapsed').textContent=Math.floor(nm-s)+' min in'; $('#npLeft').textContent=Math.ceil(e-nm)+' min left';
    } else { const w=Math.ceil(toMin(next.start)-nm);
      $('#npState').textContent='Up next'; $('#npBar').style.width='0%';
      $('#npElapsed').textContent=''; $('#npLeft').textContent='starts in '+(w>=60?Math.floor(w/60)+' h ':'')+(w%60)+' min'; }
  } else {
    $('#vinylLabel').style.background='#555'; $('#npState').textContent='Intermission';
    $('#npTitle').textContent='Nothing left today'; $('#npMeta').textContent='Rest up, or add a track.';
    $('#npBar').style.width='0%'; $('#npElapsed').textContent=''; $('#npLeft').textContent='';
  }
}

/* ---------- visuals ---------- */
const eq=$('#eq'), ex=eq.getContext('2d'), bg=$('#bg'), bx=bg.getContext('2d');
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
let t0=0, parts=[];
function resize(){ bg.width=innerWidth; bg.height=innerHeight; parts=Array.from({length:Math.floor(innerWidth/36)},(_,i)=>({x:Math.random()*bg.width,y:Math.random()*bg.height,r:1+Math.random()*2,s:.2+Math.random()*.6,h:[270,330,185][i%3]})); }
addEventListener('resize',resize); resize();
function frame(t){
  t0=t/1000;
  const w=eq.width,h=eq.height,n=34,bw=w/n; ex.clearRect(0,0,w,h);
  const amp = playing?1:.12;
  for(let i=0;i<n;i++){
    const v=(Math.sin(t0*3+i*.55)+Math.sin(t0*5.3+i*1.3)*.7+Math.sin(t0*1.7+i*.2)*.5+2.2)/4.4*amp;
    const bh=Math.max(4,v*h*.95), g=ex.createLinearGradient(0,h-bh,0,h);
    const tc=window.themeCols||['#ff4fa3','#8a63ff','#2de2e6']; g.addColorStop(0,tc[0]); g.addColorStop(.6,tc[1]); g.addColorStop(1,tc[2]);
    ex.fillStyle=g; ex.beginPath(); ex.roundRect(i*bw+2,h-bh,bw-4,bh,4); ex.fill();
  }
  bx.clearRect(0,0,bg.width,bg.height);
  parts.forEach(p=>{ p.y-=p.s*(playing?2:1); if(p.y<-5){p.y=bg.height+5;p.x=Math.random()*bg.width}
    bx.fillStyle=`hsla(${p.h+(window.themeShift||0)},90%,65%,.5)`; bx.beginPath(); bx.arc(p.x+Math.sin(t0+p.y/80)*10,p.y,p.r,0,7); bx.fill(); });
  if(!still) requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ---------- metronome ---------- */
let mMode=0, mLeft=25*60, mTotal=25*60, mTimer=null, beat=0;
const MODES=[['Focus 25',25],['Break 5',5],['Long 15',15]];
function drawMetro(){ $('#metroTime').textContent=`${Math.floor(mLeft/60)}:${String(mLeft%60).padStart(2,'0')}`; $('#ring').style.setProperty('--p',(1-mLeft/mTotal)*100); }
$('#metroGo').onclick=()=>{
  if(mTimer){ clearInterval(mTimer); mTimer=null; $('#metroGo').textContent='Start'; return; }
  $('#metroGo').textContent='Pause';
  mTimer=setInterval(()=>{
    mLeft--; beat=(beat+1)%4; document.querySelectorAll('#ticks i').forEach((el,i)=>el.classList.toggle('hit',i===beat)); drawMetro();
    if(mLeft<=0){ clearInterval(mTimer); mTimer=null; $('#metroGo').textContent='Start'; mLeft=mTotal; drawMetro(); toast('Time! Take a breath.'); }
  },1000);
};
$('#metroMode').onclick=()=>{ mMode=(mMode+1)%3; const [n,m]=MODES[mMode]; $('#metroMode').textContent=n; mTotal=mLeft=m*60; drawMetro(); };

/* ---------- dialog ---------- */
let fDays=new Set(), fGenre='focus';
function drawChips(){
  $('#fDays').innerHTML = DAYS.map((d,i)=>`<button type="button" class="chip ${fDays.has(i)?'on':''}" data-d="${i}">${d}</button>`).join('');
  $('#fGenres').innerHTML = Object.entries(GENRES).map(([k,g])=>`<button type="button" class="chip ${fGenre===k?'on':''}" style="--c:${g.c}" data-g="${k}">${g.n}</button>`).join('');
}
function openDlg(e){
  editing=e||null; $('#dlgTitle').textContent=e?'Edit track':'New track';
  $('#fTitle').value=e?.title||''; $('#fStart').value=e?.start||'09:00'; $('#fEnd').value=e?.end||'10:00';
  $('#fPlace').value=e?.place||''; $('#fEnergy').value=e?.energy||3; $('#fEnOut').textContent=e?.energy||3; $('#fNotes').value=e?.notes||''; $('#fDate').value=e?(e.date||''):(weekOffset?dateKey(sel):'');
  fDays=new Set(e?e.days:[sel]); fGenre=e?.genre||'focus'; $('#fDelete').hidden=!e; drawChips(); $('#dlg').showModal(); $('#fTitle').focus();
}
$('#fDays').onclick=e=>{ const b=e.target.closest('[data-d]'); if(!b)return; const i=+b.dataset.d; fDays.has(i)?fDays.delete(i):fDays.add(i); drawChips(); };
$('#fGenres').onclick=e=>{ const b=e.target.closest('[data-g]'); if(!b)return; fGenre=b.dataset.g; drawChips(); };
$('#fEnergy').oninput=e=>$('#fEnOut').textContent=e.target.value;
$('#fCancel').onclick=()=>$('#dlg').close();
$('#addBtn').onclick=()=>openDlg();
$('#form').onsubmit=ev=>{
  ev.preventDefault();
  if(!$('#fDate').value&&!fDays.size) return toast('Pick a repeat day or a date');
  if(toMin($('#fEnd').value)<=toMin($('#fStart').value)) return toast('End time must be after start');
  const o={title:$('#fTitle').value.trim(),days:$('#fDate').value?[]:[...fDays].sort(),date:$('#fDate').value||undefined,start:$('#fStart').value,end:$('#fEnd').value,genre:fGenre,place:$('#fPlace').value.trim(),energy:+$('#fEnergy').value,notes:$('#fNotes').value.trim()};
  if(editing) Object.assign(editing,o); else S.events.push({id:S.nid++,done:{},...o});
  save(); $('#dlg').close(); renderAll(); tick(); toast('Track saved');
};
$('#fDelete').onclick=()=>{ S.events=S.events.filter(e=>e!==editing); save(); $('#dlg').close(); renderAll(); tick(); toast('Track deleted'); };

/* ---------- events ---------- */
$('#days').onclick=e=>{ const b=e.target.closest('.day'); if(b){ sel=+b.dataset.i; renderDays(); renderList(); } };
$('#list').onclick=e=>{
  const b=e.target.closest('[data-a]'); if(!b)return; const ev=S.events.find(x=>x.id==b.dataset.id), k=dateKey(sel);
  if(b.dataset.a==='edit') openDlg(ev); else { ev.done[k]?delete ev.done[k]:ev.done[k]=true; save(); renderList(); }
};
$('#todoForm').onsubmit=e=>{ e.preventDefault(); const v=$('#todoIn').value.trim(); if(!v)return; S.todos.unshift({t:v,d:false}); $('#todoIn').value=''; save(); renderSide(); };
$('#todos').onclick=e=>{ if(e.target.dataset.x!==undefined){ S.todos.splice(+e.target.dataset.x,1); } else if(e.target.dataset.i!==undefined){ S.todos[+e.target.dataset.i].d=e.target.checked; } else return; save(); renderSide(); };
$('#moods').onclick=e=>{ const b=e.target.closest('[data-m]'); if(!b)return; S.moods[dateKey(todayIdx(),0)]=+b.dataset.m; save(); renderSide(); };
$('#note').oninput=e=>{ S.notes[dateKey(todayIdx(),0)]=e.target.value; save(); };
addEventListener('keydown',e=>{ if(e.key==='n'&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)&&!$('#dlg').open){ e.preventDefault(); openDlg(); } });

$('#exportBtn').onclick=()=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,2)],{type:'application/json'})); a.download='setlist-backup.json'; a.click(); toast('Backup downloaded'); };
$('#importFile').onchange=async e=>{ try{ const d=JSON.parse(await e.target.files[0].text()); if(!Array.isArray(d.events)) throw 0; S=d; save(); renderAll(); tick(); toast('Setlist imported'); }catch{ toast('That file isn’t a Setlist backup'); } e.target.value=''; };

renderAll(); drawMetro(); tick(); setInterval(()=>{ tick(); if(sel===todayIdx()&&weekOffset===0) renderList(); },15000); setInterval(tick,1000);
