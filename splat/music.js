(()=>{
'use strict';
const $=id=>document.getElementById(id),audio=$('audio'),store=sessionStorage;
const key='splat.spotify.',redirect=location.origin+location.pathname.replace(/index\.html$/,'').replace(/\/?$/,'/');
$('redirectUri').textContent=redirect;
let mode='spotify',token=null,refresh=null,expires=0,timer=null,epoch=0;
let ctx=null,analyser=null,frequency=null,audioSource=null,streamSource=null,captureStream=null,objectURL=null;
let levels=[0,0,0],lastFrame=performance.now(),previousBass=0,transient=0,inputType='none';
let client=store.getItem(key+'client')||window.SPLAT_CONFIG?.spotifyClientId||'';
$('clientId').value=client;
const status=t=>{$('spotifyStatus').textContent=t;};
const localStatus=t=>{$('audioStatus').textContent=t;};
const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('');
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function showPanel(){const p=$('panel');p.hidden=false;$('panelToggle').setAttribute('aria-expanded','true');}
function setModeText(text){$('modeStatus').textContent=text;}
async function ensureAudio(){
  if(ctx)return;
  ctx=new(window.AudioContext||window.webkitAudioContext)();
  analyser=ctx.createAnalyser();
  analyser.fftSize=2048;
  analyser.smoothingTimeConstant=.12;
  frequency=new Uint8Array(analyser.frequencyBinCount);
}
async function resumeAudio(){ if(ctx&&ctx.state!=='running') await ctx.resume(); }
function clearMeters(){ levels=[0,0,0]; ['bass','mid','treble'].forEach(id=>$(id).style.setProperty('--level','0%')); previousBass=0; transient=0; }
function disconnectSources({keepAudioElement=false}={}){
  try{audioSource?.disconnect();}catch{}
  try{streamSource?.disconnect();}catch{}
  streamSource=null;
  audio.pause();
  if(captureStream){ for(const track of captureStream.getTracks()) track.stop(); captureStream=null; }
  if(!keepAudioElement){ audio.pause(); if(objectURL){ URL.revokeObjectURL(objectURL); objectURL=null; } audio.removeAttribute('src'); }
  inputType='none'; clearMeters();
}
async function useAudioElement(){
  await ensureAudio();
  if(!audioSource) audioSource=ctx.createMediaElementSource(audio);
  if(inputType!=='file'){
    if(captureStream){ try{streamSource?.disconnect();}catch{} streamSource=null; for(const track of captureStream.getTracks()) track.stop(); captureStream=null; }
    audioSource.disconnect(); audioSource.connect(analyser); audioSource.connect(ctx.destination);
  }
  await resumeAudio();
  inputType='file';
}
async function useMic(){
  disconnectSources({keepAudioElement:true});
  await ensureAudio();
  captureStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  streamSource=ctx.createMediaStreamSource(captureStream);
  streamSource.connect(analyser);
  await resumeAudio();
  inputType='mic';
  changeMode('local');
  localStatus('Microphone active.');
  setModeText('microphone reactive');
}
async function useTab(){
  disconnectSources({keepAudioElement:true});
  await ensureAudio();
  captureStream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true});
  const hasAudio=captureStream.getAudioTracks().length>0;
  if(!hasAudio){ for(const track of captureStream.getTracks()) track.stop(); captureStream=null; throw new Error('No tab or screen audio was shared. Try again and enable audio.'); }
  streamSource=ctx.createMediaStreamSource(captureStream);
  streamSource.connect(analyser);
  await resumeAudio();
  inputType='tab';
  changeMode('local');
  localStatus('Tab audio active.');
  setModeText('tab audio reactive');
  captureStream.getVideoTracks().forEach(track=>track.addEventListener('ended',()=>{ if(inputType==='tab'){ disconnectSources({keepAudioElement:true}); localStatus('Tab audio stopped.'); setModeText('local input stopped'); } }));
}
function showTrack(item,playing){
  if(!item||!item.external_urls?.spotify){ clearTrack(); return; }
  const artist=item.artists?.map(a=>a.name).join(', ')||item.show?.name||'';
  const album=item.album?.name||item.show?.name||'';
  const art=item.album?.images?.[0]?.url||item.images?.[0]?.url;
  for(const prefix of ['tv','now']){
    const el=$(prefix+'Art');
    if(art){ if(el.getAttribute('src')!==art) el.src=art; el.hidden=false; } else { el.hidden=true; el.removeAttribute('src'); }
    if(prefix==='now'){ $('nowTitle').textContent=item.name||''; $('nowArtist').textContent=artist; $('nowAlbum').textContent=album; $('nowLink').href=item.external_urls.spotify; }
    if(prefix==='tv'){ $('tvLink').href=item.external_urls.spotify; }
  }
  $('nowState').textContent=playing?'Playing on Spotify':'Paused on Spotify';
  $('nowPlaying').hidden=false;
  $('spotifyCredit').href=item.external_urls.spotify;
  $('spotifyCredit').hidden=false;
  window.splatTrack=true;
  window.splatTrackPlaying=!!playing;
  status('Spotify connected.');
  if(inputType==='none') setModeText(playing?'Spotify connected':'Spotify paused');
}
function clearTrack(){
  for(const prefix of ['tv','now']){
    const el=$(prefix+'Art'); el.hidden=true; el.removeAttribute('src');
  }
  $('nowTitle').textContent=''; $('nowArtist').textContent=''; $('nowAlbum').textContent=''; $('nowState').textContent=''; $('nowLink').removeAttribute('href'); $('tvLink').href='https://open.spotify.com/';
  $('nowPlaying').hidden=true; $('spotifyCredit').hidden=true; window.splatTrack=false; window.splatTrackPlaying=false; $('tv').hidden=true;
}
function schedule(delay=15000){ clearTimeout(timer); if(token) timer=setTimeout(poll,delay); }
async function connect(){
  client=$('clientId').value.trim();
  if(!/^[a-f0-9]{32}$/i.test(client)){ status('Enter the 32-character public Spotify client ID.'); return; }
  if(!crypto.subtle){ status('Open the page over HTTPS or on a loopback address.'); return; }
  const verifier=random(48),state=random(24);
  store.setItem(key+'client',client); store.setItem(key+'verifier',verifier); store.setItem(key+'state',state); store.setItem(key+'redirect',redirect);
  const challenge=b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));
  const q=new URLSearchParams({client_id:client,response_type:'code',redirect_uri:redirect,state,scope:'user-read-currently-playing',code_challenge_method:'S256',code_challenge:challenge});
  location.assign('https://accounts.spotify.com/authorize?'+q);
}
async function exchange(params){ const r=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({...params,client_id:client})}); const j=await r.json(); if(!r.ok) throw Error(j.error_description||j.error||'Authorization failed'); token=j.access_token; refresh=j.refresh_token||refresh; expires=Date.now()+j.expires_in*1000; }
async function poll(){
  if(!token) return;
  const run=epoch; let delay=15000;
  try{
    if(expires<Date.now()+30000){ if(!refresh) throw Error('Session expired. Reconnect Spotify.'); await exchange({grant_type:'refresh_token',refresh_token:refresh}); }
    if(run!==epoch) return;
    const r=await fetch('https://api.spotify.com/v1/me/player/currently-playing',{headers:{Authorization:'Bearer '+token},cache:'no-store'});
    if(run!==epoch) return;
    if(r.status===204){ clearTrack(); status('Connected. Play a track in Spotify.'); if(inputType==='none') setModeText('Spotify connected'); }
    else if(r.status===429){ delay=Math.max(15000,(Number(r.headers.get('Retry-After'))||30)*1000); status('Spotify rate limit; retrying.'); }
    else if(r.status===401){ expires=0; delay=3000; if(!refresh) throw Error('Reconnect Spotify.'); }
    else if(r.status===403){ status('Spotify denied access. Check your account and app settings.'); clearTrack(); return; }
    else if(!r.ok) throw Error('Spotify returned '+r.status);
    else{ const j=await r.json(); if(run!==epoch) return; showTrack(j.item,j.is_playing); }
  }catch(e){ if(run!==epoch) return; status(e.message); delay=30000; }
  if(run===epoch) schedule(document.hidden?Math.max(delay,60000):delay);
}
function disconnectSpotify(){ epoch++; clearTimeout(timer); token=refresh=null; expires=0; for(const x of ['verifier','state','redirect']) store.removeItem(key+x); clearTrack(); $('disconnect').hidden=true; $('quickConnect').textContent='connect Spotify'; status('Disconnected.'); if(mode==='spotify') setModeText('room ready'); }
function changeMode(next){
  if(next===mode) return;
  mode=next;
  $('spotify').hidden=next!=='spotify'; $('local').hidden=next!=='local';
  $('spotifyMode').setAttribute('aria-pressed',String(next==='spotify')); $('localMode').setAttribute('aria-pressed',String(next==='local'));
  if(next==='spotify'){ setModeText(inputType==='none'?(token?'Spotify connected':'room ready'):inputType+' reactive'); }
  else { setModeText(inputType==='mic'?'microphone reactive':inputType==='tab'?'tab audio reactive':inputType==='file'?'local audio reactive':'local audio'); }
}
$('disconnect').onclick=disconnectSpotify;
$('connectForm').onsubmit=e=>{ e.preventDefault(); connect().catch(e=>status(e.message)); };
$('quickConnect').onclick=()=>{ showPanel(); changeMode('spotify'); if(!token&&$('clientId').value.trim()) connect().catch(e=>status(e.message)); else if(!token) $('clientId').focus(); };
$('spotifyMode').onclick=()=>changeMode('spotify');
$('localMode').onclick=()=>changeMode('local');
$('useMic').onclick=()=>useMic().catch(e=>localStatus(e.message));
$('useTab').onclick=()=>useTab().catch(e=>localStatus(e.message));
$('stopInput').onclick=()=>{ disconnectSources({keepAudioElement:false}); localStatus('Local input stopped.'); setModeText(mode==='local'?'local audio':'room ready'); };
$('spotifyForm').onsubmit=e=>{ e.preventDefault(); const raw=$('spotifyUrl').value.trim(); let m=raw.match(/^spotify:(track|album|playlist|artist):([A-Za-z0-9]{22})$/); if(!m){ try{ const u=new URL(raw),p=u.pathname.split('/').filter(x=>x&&x!=='embed'&&!x.startsWith('intl-')); if(u.origin==='https://open.spotify.com'&&p.length===2&&/^(track|album|playlist|artist)$/.test(p[0])&&/^[A-Za-z0-9]{22}$/.test(p[1])) m=[raw,...p]; }catch{} } if(!m){ $('spotifyError').textContent='Paste a Spotify link or URI.'; return; } $('spotifyError').textContent=''; const f=document.createElement('iframe'); f.title='Spotify player'; f.src=`https://open.spotify.com/embed/${m[1]}/${m[2]}`; f.height=m[1]==='track'?'152':'352'; f.allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture'; $('spotifyPlayer').replaceChildren(f); };
$('audioFile').onchange=async()=>{
  const f=$('audioFile').files[0]; if(!f) return;
  disconnectSources({keepAudioElement:true});
  if(objectURL) URL.revokeObjectURL(objectURL);
  objectURL=URL.createObjectURL(f);
  audio.src=objectURL;
  changeMode('local');
  localStatus(f.name+' · press play');
  setModeText('local audio');
};
audio.addEventListener('play',async()=>{ try{ await useAudioElement(); changeMode('local'); localStatus('Playing local audio.'); setModeText('local audio reactive'); }catch(e){ localStatus(e.message); } });
audio.addEventListener('pause',()=>{ if(inputType==='file') setModeText('local audio paused'); });
async function callback(){
  const q=new URLSearchParams(location.search); if(!q.has('code')&&!q.has('error')) return;
  history.replaceState(null,'',location.pathname+location.hash); showPanel();
  const verifier=store.getItem(key+'verifier'),state=store.getItem(key+'state'),uri=store.getItem(key+'redirect');
  for(const x of ['verifier','state','redirect']) store.removeItem(key+x);
  if(q.has('error')){ status('Spotify authorization cancelled: '+q.get('error')); return; }
  if(!verifier||!state||q.get('state')!==state||uri!==redirect){ status('Authorization state mismatch. Connect again.'); return; }
  try{ await exchange({grant_type:'authorization_code',code:q.get('code'),redirect_uri:uri,code_verifier:verifier}); $('disconnect').hidden=false; $('quickConnect').textContent='Spotify'; poll(); }catch(e){ status(e.message); }
}
window.roomAudio=()=>{
  const now=performance.now(),dt=Math.max(.001,Math.min(.1,(now-lastFrame)/1000)); lastFrame=now;
  let target=[0,0,0];
  const active=!!(analyser&&(inputType==='mic'||inputType==='tab'||(inputType==='file'&&!audio.paused&&!audio.ended)));
  if(active){
    analyser.getByteFrequencyData(frequency);
    const bin=ctx.sampleRate/analyser.fftSize;
    target=[[35,160],[160,1600],[1800,9500]].map(([a,b])=>{ let start=Math.max(1,Math.ceil(a/bin)),end=Math.min(frequency.length,Math.ceil(b/bin)),sum=0; for(let i=start;i<end;i++) sum+=frequency[i]*frequency[i]; return end>start?Math.sqrt(sum/(end-start))/255:0; });
    const bass=Math.max(0,(target[0]-.15)*1.6);
    transient=Math.max(transient*Math.exp(-dt*14),Math.max(0,bass-previousBass)*4.4);
    previousBass=bass;
    target=[Math.min(1,bass*.72+transient),Math.min(1,Math.max(0,target[1]-.13)*1.45),Math.min(1,Math.max(0,target[2]-.06)*1.75)];
  }else{ clearMeters(); }
  levels=levels.map((v,i)=>v+(target[i]-v)*(1-Math.exp(-dt*(target[i]>v?46:14))));
  ['bass','mid','treble'].forEach((id,i)=>$(id).style.setProperty('--level',Math.round(levels[i]*100)+'%'));
  return levels.map(v=>v*Number($('response').value)/100);
};
callback();
})();
