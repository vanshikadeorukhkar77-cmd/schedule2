/* Spotify: login (PKCE, no server), currently playing, theme colours from album art. */
(() => {
const CID='setlist.sp.cid', TOK='setlist.sp.tok', VER='setlist.sp.ver';
const REDIRECT = location.origin + location.pathname.replace(/index\.html$/,'');   // must match the Spotify dashboard exactly
const SCOPE = 'user-read-currently-playing user-read-playback-state user-modify-playback-state';
const get = k => { try{ return JSON.parse(localStorage.getItem(k)); }catch{ return null; } };
const put = (k,v) => { try{ localStorage.setItem(k, JSON.stringify(v)); }catch{} };
const TERMS = {focus:'deep focus',class:'study beats',move:'workout',social:'party hits',chill:'chill lofi',life:'daily mix'};
let np = null, lastId = null;

/* ----- panel ----- */
const side = document.querySelector('.side');
side.insertAdjacentHTML('afterbegin','<section class="panel sp"><h3>On the speakers</h3><div id="spBody"></div></section>');
document.querySelector('.np').insertAdjacentHTML('beforeend','<a id="npSound" class="sound" target="_blank" rel="noopener" hidden></a>');
const body = document.getElementById('spBody');

function view(){
  const t = get(TOK), cid = get(CID) || '';
  if(!t){
    body.innerHTML = `<p class="sp-help">Connect Spotify and the whole page takes on the colours of your album art.</p>
      <ol class="sp-steps"><li>Open <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noopener">developer.spotify.com/dashboard</a> and create an app (choose Web API).</li>
      <li>Add this Redirect URI: <code id="spUri">${REDIRECT}</code></li>
      <li>Paste the app's Client ID below.</li></ol>
      <div class="todo-add"><input id="spCid" placeholder="Client ID" value="${cid}" autocomplete="off"><button class="btn primary" id="spGo">Connect</button></div>`;
    document.getElementById('spGo').onclick = login;
  } else if(!np){
    body.innerHTML = `<p class="sp-help">Nothing playing. Start a song in Spotify on any device.</p><button class="btn ghost sm" id="spOut">Disconnect</button>`;
    document.getElementById('spOut').onclick = logout;
  } else {
    body.innerHTML = `<div class="sp-now"><img class="sp-art" id="spArt" alt="" crossorigin="anonymous" src="${np.art||''}">
      <div><a class="sp-title" id="spTitle" target="_blank" rel="noopener"></a><div class="sp-artist" id="spArtist"></div><div class="sp-state" id="spState"></div></div></div>
      <div class="bar"><i id="spBar"></i></div>
      <div class="sp-ctl"><button class="icon" data-c="prev" aria-label="Previous track">⏮</button><button class="icon big" data-c="toggle" aria-label="Play or pause">${np.playing?'⏸':'▶'}</button><button class="icon" data-c="next" aria-label="Next track">⏭</button></div>
      <button class="btn ghost sm" id="spOut">Disconnect</button>`;
    document.getElementById('spTitle').textContent = np.name; document.getElementById('spTitle').href = np.url;
    document.getElementById('spArtist').textContent = np.artist;
    body.querySelectorAll('[data-c]').forEach(b => b.onclick = () => control(b.dataset.c));
    document.getElementById('spOut').onclick = logout;
  }
}
function logout(){ localStorage.removeItem(TOK); np=null; lastId=null; reset(); view(); apply(); }

/* ----- login ----- */
const rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b=>'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'[b%62]).join('');
async function challenge(v){ const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)); return btoa(String.fromCharCode(...new Uint8Array(h))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
async function login(){
  const cid = document.getElementById('spCid').value.trim(); if(!cid) return toast('Paste your Client ID first');
  put(CID,cid); const v = rnd(64); localStorage.setItem(VER,v);
  location.href = 'https://accounts.spotify.com/authorize?' + new URLSearchParams({client_id:cid,response_type:'code',redirect_uri:REDIRECT,scope:SCOPE,code_challenge_method:'S256',code_challenge:await challenge(v)});
}
async function tokenReq(p){
  const r = await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:get(CID),...p})});
  if(!r.ok) throw new Error('token'); const j = await r.json(), old = get(TOK)||{};
  put(TOK,{access:j.access_token,refresh:j.refresh_token||old.refresh,exp:Date.now()+j.expires_in*1000-60000});
}
async function access(){
  let t = get(TOK); if(!t) return null;
  if(Date.now()>t.exp){ try{ await tokenReq({grant_type:'refresh_token',refresh_token:t.refresh}); t=get(TOK); }catch{ localStorage.removeItem(TOK); return null; } }
  return t.access;
}

/* ----- now playing ----- */
async function poll(){
  const a = await access();
  if(a){
    try{
      const r = await fetch('https://api.spotify.com/v1/me/player/currently-playing',{headers:{Authorization:'Bearer '+a}});
      if(r.status===200){ const j = await r.json(), it = j.item;
        np = it && j.currently_playing_type==='track' ? {id:it.id,name:it.name,artist:it.artists.map(x=>x.name).join(', '),art:(it.album.images[1]||it.album.images[0]||{}).url,dur:it.duration_ms,prog:j.progress_ms,at:Date.now(),playing:j.is_playing,url:it.external_urls.spotify} : null; }
      else if(r.status===204) np = null;
      else if(r.status===401) localStorage.removeItem(TOK);
    }catch{}
  } else np = null;
  apply();
}
function apply(){
  const id = np ? np.id : null;
  window.spotifyPlaying = !!(np && np.playing);
  if(id !== lastId || (!np) !== (!lastId)){ lastId = id; view(); if(np) colourise(np.art); else reset(); }
  document.title = np&&np.playing ? '♪ '+np.name+' · Setlist' : 'Setlist – my week, as a record';
  const v = document.getElementById('vinyl');
  v.style.setProperty('--art', np&&np.art ? `url(${np.art})` : 'none'); v.style.setProperty('--art-on', np ? 1 : 0);
  paint();
}
function paint(){
  const bar = document.getElementById('spBar'); if(bar && np){
    const pos = Math.min(np.dur, np.prog + (np.playing ? Date.now()-np.at : 0));
    bar.style.width = (pos/np.dur*100)+'%';
    const s = document.getElementById('spState'); if(s) s.textContent = np.playing ? 'Playing' : 'Paused';
    const tg = document.querySelector('[data-c=toggle]'); if(tg) tg.textContent = np.playing ? '⏸' : '▶';
  }
  const a = document.getElementById('npSound'), g = window.blockGenre;
  if(g){ a.hidden=false; a.href='https://open.spotify.com/search/'+encodeURIComponent(TERMS[g]); a.textContent='Find a '+TERMS[g]+' playlist for this block'; } else a.hidden = true;
}

/* ----- controls (Premium) ----- */
async function control(act){
  const a = await access(); if(!a) return;
  const m = {prev:['previous','POST'], next:['next','POST'], toggle:[np&&np.playing?'pause':'play','PUT']}[act];
  try{
    const r = await fetch('https://api.spotify.com/v1/me/player/'+m[0],{method:m[1],headers:{Authorization:'Bearer '+a}});
    if(r.status===403) toast('Disconnect and connect Spotify again to allow controls');
    else if(r.status===404) toast('Open Spotify on a device first');
  }catch{}
  setTimeout(poll,500);
}

/* ----- album-art theming ----- */
function colourise(url){
  if(!url) return;
  const img = new Image(); img.crossOrigin = 'anonymous';
  img.onload = () => {
    try{
      const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.drawImage(img,0,0,32,32);
      const d = x.getImageData(0,0,32,32).data, bins = Array.from({length:12},()=>({w:0,hs:0,s:0}));
      for(let i=0;i<d.length;i+=4){
        const r=d[i]/255, g=d[i+1]/255, b=d[i+2]/255, mx=Math.max(r,g,b), mn=Math.min(r,g,b), l=(mx+mn)/2, dl=mx-mn;
        if(!dl) continue; const s = dl/(1-Math.abs(2*l-1)||1);
        let h = mx===r ? ((g-b)/dl)%6 : mx===g ? (b-r)/dl+2 : (r-g)/dl+4; h = (h*60+360)%360;
        const w = s*(1-Math.abs(2*l-1)), k = bins[Math.floor(h/30)]; k.w+=w; k.hs+=h*w; k.s+=s*w;
      }
      const best = bins.reduce((a,b)=>b.w>a.w?b:a);
      if(best.w<1) return setTheme(250,.18);                       // grey/black-and-white cover
      setTheme(best.hs/best.w, Math.min(.95, Math.max(.55, best.s/best.w)));
    }catch{}
  };
  img.src = url;
}
function setTheme(h,s){
  const col = (hh,l) => `hsl(${Math.round((hh+360)%360)} ${Math.round(s*100)}% ${l}%)`;
  const cols = [col(h+45,64), col(h,62), col(h-45,60)];                  // pink, violet, cyan slots
  const st = document.documentElement.style;
  st.setProperty('--pink',cols[0]); st.setProperty('--violet',cols[1]); st.setProperty('--cyan',cols[2]);
  window.themeCols = cols.map((c,i)=>[col(h+45,64),col(h,62),col(h-45,60)][i]); window.themeShift = h-270;
}
function reset(){ const st = document.documentElement.style; ['--pink','--violet','--cyan'].forEach(p=>st.removeProperty(p)); window.themeCols = null; window.themeShift = 0; }

/* ----- start ----- */
(async () => {
  const q = new URLSearchParams(location.search);
  if(q.get('code')){
    try{ await tokenReq({grant_type:'authorization_code',code:q.get('code'),redirect_uri:REDIRECT,code_verifier:localStorage.getItem(VER)}); toast('Spotify connected'); }
    catch{ toast('Spotify login failed. Check the Redirect URI.'); }
    history.replaceState({},'',REDIRECT);
  } else if(q.get('error')) history.replaceState({},'',REDIRECT);
  view(); poll();
  setInterval(()=>{ if(!document.hidden) poll(); }, 5000);
  setInterval(paint, 1000);
})();
})();
