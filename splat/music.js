(()=>{'use strict';
const $=id=>document.getElementById(id),audio=$('audio');
let mode='local',input='files',files=[],index=-1,url=null;
let ctx=null,analyser=null,frequency=null,timeData=null,levels=[0,0,0],peak=[.08,.03,.01],last=performance.now(),bassMean=0,onset=0;
let mediaElementSource=null,streamSource=null,inputStream=null,silentSink=null; let beatAt=-Infinity,beatMean=0,beatDev=.02,priorBass=0,fluxMean=.02,priorSpectrum=null,latest=[0,0,0,0],lastMeter=0,captureEpoch=0;
let rhythm=[0,0,0,0],transient=[0,0,0],bandPrior=[0,0,0],bandMean=[0,0,0],bandDev=[.02,.02,.02],bandAt=[-Infinity,-Infinity,-Infinity];
let track=null,token=null,refresh=null,expires=0,timer=null,epoch=0,inFlight=false;
const prefix='splat.spotify.';
const store={get:k=>{try{return sessionStorage.getItem(prefix+k)}catch{return null}},set:(k,v)=>{try{sessionStorage.setItem(prefix+k,v)}catch{}},del:k=>{try{sessionStorage.removeItem(prefix+k)}catch{}}};
const redirect=location.origin+location.pathname.replace(/index\.html$/,'').replace(/\/?$/,'/');
$('redirectUri').textContent=redirect;
let client=store.get('client')||window.SPLAT_CONFIG?.spotifyClientId||'';$('clientId').value=client;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const status=s=>$('spotifyStatus').textContent=s;
function emitTrack(){ $('trackStatus').textContent=track?(track.playing?'Playing · ':'Paused · ')+track.title:''; window.dispatchEvent(new Event('roomtrack')); }
window.roomMusic={get track(){return track},get mode(){return mode},get input(){return input},get rhythm(){return rhythm},sample};

async function ensureContext(){
  if(ctx) return ctx;
  const C=window.AudioContext||window.webkitAudioContext;
  if(!C) throw Error('Audio analysis is not supported in this browser.');
  ctx=new C();
  analyser=ctx.createAnalyser(); analyser.fftSize=2048; analyser.smoothingTimeConstant=.12; silentSink=ctx.createGain();silentSink.gain.value=0;analyser.connect(silentSink);silentSink.connect(ctx.destination);
  frequency=new Float32Array(analyser.frequencyBinCount); timeData=new Float32Array(analyser.fftSize);
  return ctx;
}
async function connectElement(){
  await ensureContext();
  if(!mediaElementSource){ mediaElementSource=ctx.createMediaElementSource(audio); mediaElementSource.connect(analyser); mediaElementSource.connect(ctx.destination); }
  if(ctx.state!=='running') await ctx.resume();
}
async function connectStream(stream, label){
  await ensureContext();
  stopStream(); audio.pause(); resetMeters();
  inputStream=stream; streamSource=ctx.createMediaStreamSource(stream); streamSource.connect(analyser); if(ctx.state!=='running') await ctx.resume();
  input=label; $('stopInput').disabled=false; $('audioStatus').textContent=label==='tab'?'Tab audio active.':'Microphone active.';
  track={title:label==='tab'?'Tab audio':'Microphone',artist:'Live input',playing:true,source:label,art:''}; emitTrack();
  stream.getTracks().forEach(t=>t.onended=()=>{if(inputStream===stream)stopStream();});
}
function stopStream(){ if(streamSource){try{streamSource.disconnect()}catch{} streamSource=null;} if(inputStream){inputStream.getTracks().forEach(t=>t.stop()); inputStream=null;} if(input!=='files'){ input='files'; $('stopInput').disabled=true; if(index<0){track=null; emitTrack();} else updateLocal(); $('audioStatus').textContent=index>=0?files[index].name:'No audio selected.'; }}
function resetMeters(){ peak=[.08,.03,.01]; levels=[0,0,0]; bassMean=0; onset=0;beatAt=-Infinity;beatMean=0;beatDev=.02;priorBass=0;fluxMean=.02;priorSpectrum=null;latest=[0,0,0,0];rhythm=[0,0,0,0];transient=[0,0,0];bandPrior=[0,0,0];bandMean=[0,0,0];bandDev=[.02,.02,.02];bandAt=[-Infinity,-Infinity,-Infinity]; }
function updateLocal(){ if(mode!=='local') return; const playing=input==='files'&&index>=0&&!audio.paused&&!audio.ended; track=input==='tab'||input==='mic'?track:index>=0?{title:files[index].name.replace(/\.[^.]+$/,''),artist:'Local audio',playing,source:'local',art:''}:null; emitTrack(); $('previous').disabled=index<=0; $('next').disabled=index<0||index>=files.length-1; $('clearAudio').disabled=index<0; [...$('queue').querySelectorAll('button')].forEach((b,i)=>b.setAttribute('aria-current',String(i===index))); }
function queue(){ const list=$('queue'); list.replaceChildren(); files.forEach((f,i)=>{const li=document.createElement('li'),b=document.createElement('button'); b.textContent=f.name; b.onclick=()=>load(i,true); li.append(b); list.append(li);}); updateLocal(); }
async function load(i,play){ if(i<0||i>=files.length) return; stopStream(); audio.pause(); if(url) URL.revokeObjectURL(url); index=i; url=URL.createObjectURL(files[i]); audio.src=url; resetMeters(); $('audioStatus').textContent=files[i].name; updateLocal(); if(play){ try{ await connectElement(); await audio.play(); }catch(e){ $('audioStatus').textContent='Press play to start. '+e.message; } } }

$('audioFile').onchange=()=>{const added=[...$('audioFile').files]; if(!added.length) return; setMode('local'); files=added; queue(); load(0,true); $('audioFile').value='';};
$('previous').onclick=()=>load(index-1,true); $('next').onclick=()=>load(index+1,true); $('clearAudio').onclick=()=>{audio.pause(); audio.removeAttribute('src'); audio.load(); if(url) URL.revokeObjectURL(url); url=null; files=[]; index=-1; stopStream(); queue(); $('audioStatus').textContent='No audio selected.';};
audio.addEventListener('play',()=>{if(input!=='files')stopStream();connectElement().catch(e=>$('audioStatus').textContent=e.message); updateLocal();});
audio.addEventListener('pause',updateLocal); audio.addEventListener('ended',()=>{ if(index+1<files.length) load(index+1,true); else updateLocal(); }); audio.addEventListener('error',()=>{$('audioStatus').textContent='Could not play this file. Try MP3, WAV, AAC, FLAC, or Ogg.'; updateLocal();});
$('tabAudio').onclick=async()=>{ try{ setMode('local');const ticket=++captureEpoch; const s=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true}); if(ticket!==captureEpoch||mode!=='local'){s.getTracks().forEach(t=>t.stop());return;} const hasAudio=s.getAudioTracks().length>0; if(!hasAudio){ s.getTracks().forEach(t=>t.stop()); throw Error('Share a tab and enable audio.'); } await connectStream(s,'tab'); }catch(e){ $('audioStatus').textContent=e.message||'Could not capture tab audio.'; } };
$('micAudio').onclick=async()=>{ try{ setMode('local');const ticket=++captureEpoch; const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}}); if(ticket!==captureEpoch||mode!=='local'){s.getTracks().forEach(t=>t.stop());return;}await connectStream(s,'mic'); }catch(e){ $('audioStatus').textContent=e.message||'Could not access the microphone.'; } };
$('stopInput').onclick=()=>{captureEpoch++;stopStream();resetMeters();};

function analyze(){
  const now=performance.now(),dt=clamp((now-last)/1000,.001,.25); last=now;
  let target=[0,0,0];
  transient=transient.map((v,i)=>v*Math.exp(-dt/[.26,.21,.15][i]));
  const running = analyser && ctx && ctx.state==='running' && ((input==='files'&& !audio.paused && !audio.ended && audio.currentSrc) || input==='tab' || input==='mic');
  if(running){
    analyser.getFloatFrequencyData(frequency); analyser.getFloatTimeDomainData(timeData);
    let energy=0; for(const v of timeData) energy+=v*v; const gate=clamp(Math.sqrt(energy/timeData.length)/.018);
    const bin=ctx.sampleRate/analyser.fftSize;
    target=[[28,170],[170,2200],[2200,12000]].map(([lo,hi],i)=>{
      let sum=0; const start=Math.max(1,Math.ceil(lo/bin)), end=Math.min(frequency.length,Math.ceil(hi/bin));
      for(let j=start;j<end;j++) sum+=10**(frequency[j]/10);
      const v=Math.sqrt(sum/Math.max(1,end-start)); peak[i]=Math.max(v, peak[i]*Math.exp(-dt/4.5), [.014,.007,.0025][i]); return clamp(v/peak[i])**.88*gate;
    });
    // Adaptive kick/transient detector: spectral flux plus low-frequency energy, with refractory period.
    const end=Math.min(frequency.length,Math.ceil(220/bin));if(!priorSpectrum)priorSpectrum=new Float32Array(end);
    let flux=0;for(let j=1;j<end;j++){const v=10**(frequency[j]/20);flux+=Math.max(0,v-priorSpectrum[j]);priorSpectrum[j]=v;}flux/=Math.max(1,end-1);
    const b=target[0], rise=Math.max(0,b-priorBass), dev=Math.abs(b-beatMean);
    beatMean+=(b-beatMean)*(1-Math.exp(-dt/1.15));beatDev+=(dev-beatDev)*(1-Math.exp(-dt/1.45));fluxMean+=(flux-fluxMean)*(1-Math.exp(-dt/1.3));
    const kick=gate>.12&&b>.18&&((b>beatMean+Math.max(.055,beatDev*.82)&&rise>.025)||(flux>Math.max(.0012,fluxMean*1.8)&&b>.24));
    onset*=Math.exp(-dt/.18); if(kick&&now-beatAt>210){beatAt=now;onset=clamp(.48+rise*2.8+(b-beatMean)*.85,.45,1);}
    priorBass=b;
    // Live frequency-band onset proxies, not stem separation. Mid and high transients are independent of the kick.
    for(let i=0;i<3;i++){const v=target[i],delta=Math.max(0,v-bandPrior[i]),dev=Math.abs(v-bandMean[i]);bandMean[i]+=(v-bandMean[i])*(1-Math.exp(-dt/1.2));bandDev[i]+=(dev-bandDev[i])*(1-Math.exp(-dt/1.5));if(i>0&&gate>.12&&v>.16&&v>bandMean[i]+Math.max(.045,bandDev[i]*.85)&&delta>.025&&now-bandAt[i]>[220,220,180][i]){bandAt[i]=now;transient[i]=clamp(.32+delta*2.2+(v-bandMean[i])*.65);}bandPrior[i]=v;}
    transient[0]=Math.max(transient[0],onset);target[0]=clamp(b*.84+onset*.2);
  } else onset*=Math.exp(-dt/.14);
  levels=levels.map((v,i)=>v+(target[i]-v)*(1-Math.exp(-dt/(target[i]>v?.03:.16))));
  if(now-lastMeter>90){lastMeter=now;['bass','mid','treble'].forEach((k,i)=>$(k).style.setProperty('--level',Math.round(levels[i]*100)+'%'));}
  const gain=$('react').checked&&mode==='local'?Number($('response').value)/100:0;
  latest=[...levels.map(v=>v*gain),onset*gain];rhythm=[...transient.map(v=>v*gain),levels[1]*gain];
}

function sample(){return latest;}
setInterval(analyze,20);
function setMode(next){ if(next===mode) return; mode=next; epoch++; inFlight=false; clearTimeout(timer); $('local').hidden=next!=='local'; $('spotify').hidden=next!=='spotify'; $('localMode').setAttribute('aria-pressed',String(next==='local')); $('spotifyMode').setAttribute('aria-pressed',String(next==='spotify')); if(next==='spotify'){ captureEpoch++;audio.pause(); stopStream(); resetMeters(); track=null; emitTrack(); if(token) poll(); } else { updateLocal(); } }
$('localMode').onclick=()=>setMode('local'); $('spotifyMode').onclick=()=>setMode('spotify'); $('response').oninput=()=>$('responseOut').value=$('response').value;

const rand=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>v.toString(16).padStart(2,'0')).join('');
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
$('connectForm').onsubmit=async e=>{e.preventDefault();try{client=$('clientId').value.trim();if(!/^[a-f0-9]{32}$/i.test(client))throw Error('Enter the 32-character public client ID.');if(!crypto.subtle)throw Error('Spotify connection requires HTTPS or localhost.');const verifier=rand(48),state=rand(24);for(const [k,v] of Object.entries({client,verifier,state,redirect}))store.set(k,v);const challenge=b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));location.assign('https://accounts.spotify.com/authorize?'+new URLSearchParams({client_id:client,response_type:'code',redirect_uri:redirect,state,scope:'user-read-currently-playing',code_challenge_method:'S256',code_challenge:challenge}));}catch(e){status(e.message);}};
async function exchange(params,run){ const r=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({...params,client_id:client})}); const j=await r.json(); if(!r.ok||!j.access_token) throw Error(j.error_description||j.error||'Authorization failed'); if(run!==epoch) return false; token=j.access_token; refresh=j.refresh_token||refresh; expires=Date.now()+Number(j.expires_in)*1000; return true; }
function disconnect(msg='Disconnected.'){ epoch++; inFlight=false; clearTimeout(timer); token=refresh=null; expires=0; for(const k of ['verifier','state','redirect'])store.del(k); $('disconnect').hidden=true; $('nowPlaying').hidden=true; if(mode==='spotify'){ track=null; emitTrack(); } status(msg); }
$('disconnect').onclick=()=>disconnect();
function showSpotify(j){ const item=j?.item; if(!item?.external_urls?.spotify){ track=null; $('nowPlaying').hidden=true; status('Connected. Play something in Spotify.'); emitTrack(); return; } track={title:item.name||'Unknown track',artist:item.artists?.map(x=>x.name).join(', ')||item.show?.name||'',playing:!!j.is_playing,source:'spotify',art:item.album?.images?.[0]?.url||item.images?.[0]?.url||'',url:item.external_urls.spotify}; $('nowArt').hidden=!track.art; if(track.art) $('nowArt').src=track.art; else $('nowArt').removeAttribute('src'); $('nowLink').href=track.url; $('nowTitle').textContent=track.title; $('nowArtist').textContent=track.artist; $('nowState').textContent=track.playing?'Playing on Spotify':'Paused on Spotify'; $('nowPlaying').hidden=false; $('disconnect').hidden=false; status('Spotify connected.'); emitTrack(); }
async function poll(){ if(mode!=='spotify'||!token||inFlight) return; const run=epoch; inFlight=true; let delay=9000; try{ if(Date.now()+30000>expires){ if(!refresh) throw Error('Reconnect Spotify.'); if(!await exchange({grant_type:'refresh_token',refresh_token:refresh},run)) return; } const r=await fetch('https://api.spotify.com/v1/me/player/currently-playing',{headers:{Authorization:'Bearer '+token},cache:'no-store'}); if(run!==epoch) return; if(r.status===204) showSpotify(null); else if(r.status===429){ delay=Math.max(15000,(Number(r.headers.get('Retry-After'))||30)*1000); status('Spotify rate limit. Retrying.'); } else if(r.status===401){ expires=0; delay=3000; } else if(r.status===403){ disconnect('Spotify denied access. Check the app allowlist and account requirements.'); return; } else if(!r.ok) throw Error('Spotify HTTP '+r.status); else showSpotify(await r.json()); } catch(e){ if(run!==epoch) return; if(/invalid.grant|Reconnect/i.test(e.message)){ disconnect(e.message); return; } status(e.message); delay=30000; } finally { if(run===epoch){ inFlight=false; clearTimeout(timer); if(token&&mode==='spotify') timer=setTimeout(poll, document.hidden?Math.max(delay,60000):delay); } } }
async function callback(){ const q=new URLSearchParams(location.search); if(!q.has('code')&&!q.has('error')) return; history.replaceState(null,'',location.pathname+location.hash); setMode('spotify'); window.dispatchEvent(new Event('openmusic')); const verifier=store.get('verifier'),state=store.get('state'),uri=store.get('redirect'); for(const k of ['verifier','state','redirect']) store.del(k); if(q.has('error')){ status('Authorization cancelled: '+q.get('error')); return; } if(!verifier || state!==q.get('state') || uri!==redirect){ status('Authorization state mismatch. Connect again.'); return; } try{ const run=epoch; if(await exchange({grant_type:'authorization_code',code:q.get('code'),redirect_uri:uri,code_verifier:verifier},run)){ $('disconnect').hidden=false; poll(); } } catch(e){ status(e.message); } }
document.addEventListener('visibilitychange',()=>{ if(!document.hidden && token && mode==='spotify' && !inFlight){ clearTimeout(timer); poll(); } });
setTimeout(callback,0);
})();
