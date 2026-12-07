(()=>{'use strict';
const $=id=>document.getElementById(id),audio=$('audio');
let mode='local',input='files',files=[],index=-1,url=null;
let ctx=null,analyser=null,frequency=null,timeData=null,levels=[0,0,0],peak=[.08,.03,.01],last=performance.now(),bassMean=0,onset=0;
let worklet=null,workletPacket=null,workletTime=0,contextInit=null;
let mediaElementSource=null,streamSource=null,inputStream=null,silentSink=null; let beatAt=-Infinity,beatMean=0,beatDev=.02,priorBass=0,fluxMean=.02,priorSpectrum=null,latest=[0,0,0,0],lastMeter=0,captureEpoch=0;
let beatSpectrum=null,analysisFrames=0,fluxAverage=[0,0,0],fluxDeviation=[.0002,.0002,.0002];let rhythm=[0,0,0,0],transient=[0,0,0],bandPrior=[0,0,0],bandMean=[0,0,0],bandDev=[.02,.02,.02],bandAt=[-Infinity,-Infinity,-Infinity];
let groove={bpm:0,confidence:0,phrase:0,beat:0};let track=null,token=null,refresh=null,expires=0,timer=null,epoch=0,inFlight=false;
let artPalette=null,paletteTicket=0,artURL=null,spotifyTrack=null;
const prefix='splat.spotify.';
const store={get:k=>{try{return sessionStorage.getItem(prefix+k)}catch{return null}},set:(k,v)=>{try{sessionStorage.setItem(prefix+k,v)}catch{}},del:k=>{try{sessionStorage.removeItem(prefix+k)}catch{}}};
const redirect=location.origin+location.pathname.replace(/index\.html$/,'').replace(/\/?$/,'/');
$('redirectUri').textContent=redirect;
let client=store.get('client')||window.SPLAT_CONFIG?.spotifyClientId||'';$('clientId').value=client;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const status=s=>$('spotifyStatus').textContent=s;
function luminance(c){return .2126*c[0]+.7152*c[1]+.0722*c[2];}
function saturation(c){const max=Math.max(c[0],c[1],c[2]),min=Math.min(c[0],c[1],c[2]);return max? (max-min)/max : 0;}
function mixColor(a,b,t){return a.map((v,i)=>Math.round(v+(b[i]-v)*t));}
function samePalette(a,b){return JSON.stringify(a)===JSON.stringify(b);}
function setArtPalette(next){
  if(next && (!next.colors || next.colors.length<3)) next=null;
  if((!next && !artPalette) || (next && artPalette && samePalette(next,artPalette))) return;
  artPalette=next;
  window.dispatchEvent(new CustomEvent('roompalette',{detail:artPalette}));
}
async function derivePalette(url){
  if(url&&url===artURL)return;artURL=url;const ticket=++paletteTicket;
  if(!url){setArtPalette(null);return;}
  const img=new Image();
  img.crossOrigin='anonymous';
  img.decoding='async';
  const loaded=new Promise((res,rej)=>{img.onload=()=>res();img.onerror=()=>rej(Error('palette image failed'));});
  img.src=url;
  try{await loaded;}catch{if(ticket===paletteTicket)setArtPalette(null);return;}
  if(ticket!==paletteTicket) return;
  const w=48,h=48;
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const cx=canvas.getContext('2d',{willReadFrequently:true});
  let data;try{cx.drawImage(img,0,0,w,h);data=cx.getImageData(0,0,w,h).data;}catch(e){if(ticket===paletteTicket)setArtPalette(null);return;}
  const pts=[];
  for(let i=0;i<data.length;i+=16){
    const a=data[i+3]/255;if(a<.95) continue;
    const c=[data[i],data[i+1],data[i+2]];
    const lum=luminance(c), sat=saturation(c);
    if(lum<6 || lum>248) continue;
    pts.push({c,lum,sat,w:.2+sat*1.6+(1-Math.abs(lum/255-.5)*2)*.7});
  }
  if(pts.length<12){setArtPalette(null);return;}
  const seeds=[pts.reduce((a,b)=>a.w>b.w?a:b).c, pts.reduce((a,b)=>a.lum<b.lum?a:b).c, pts.reduce((a,b)=>a.lum>b.lum?a:b).c, pts[Math.floor(pts.length*.37)].c, pts[Math.floor(pts.length*.71)].c].map(c=>c.slice());
  let centers=seeds.slice(0,5);
  for(let iter=0;iter<8;iter++){
    const bins=centers.map(()=>({sum:[0,0,0],w:0}));
    for(const p of pts){
      let bi=0,bd=1e9;
      for(let i=0;i<centers.length;i++){
        const d=(p.c[0]-centers[i][0])**2+(p.c[1]-centers[i][1])**2+(p.c[2]-centers[i][2])**2;
        if(d<bd){bd=d;bi=i;}
      }
      bins[bi].sum[0]+=p.c[0]*p.w;bins[bi].sum[1]+=p.c[1]*p.w;bins[bi].sum[2]+=p.c[2]*p.w;bins[bi].w+=p.w;
    }
    centers=centers.map((c,i)=>bins[i].w?bins[i].sum.map(v=>Math.round(v/bins[i].w)):c);
  }
  const clusters=centers.map((c,i)=>{let wsum=0,sat=0,lum=0;for(const p of pts){let bi=0,bd=1e9;for(let j=0;j<centers.length;j++){const d=(p.c[0]-centers[j][0])**2+(p.c[1]-centers[j][1])**2+(p.c[2]-centers[j][2])**2;if(d<bd){bd=d;bi=j;}}if(bi===i){wsum+=p.w;sat+=p.sat*p.w;lum+=p.lum*p.w;}}return {c,w:wsum,sat:wsum?sat/wsum:0,lum:wsum?lum/wsum:0};}).filter(x=>x.w>.8);
  if(!clusters.length){setArtPalette(null);return;}
  const dominant=clusters.slice().sort((a,b)=>b.w-a.w)[0].c;
  const accent=clusters.slice().sort((a,b)=>(b.sat*0.9+b.w*0.1)-(a.sat*0.9+a.w*0.1))[0].c;
  const highlight=clusters.slice().sort((a,b)=>(b.lum+b.sat*55)-(a.lum+a.sat*55))[0].c;
  const shadow=clusters.slice().sort((a,b)=>(a.lum-a.sat*25)-(b.lum-b.sat*25))[0].c;
  const colors=[mixColor(dominant,accent,.22), mixColor(accent,highlight,.12), mixColor(highlight,dominant,.18)];
  const bg=mixColor(shadow,[6,7,11],.45);
  if(ticket===paletteTicket) setArtPalette({colors,bg});
}

function emitTrack(){ const shown=track||spotifyTrack;$('trackStatus').textContent=shown?(shown.playing?'Playing · ':'Paused · ')+shown.title:''; window.dispatchEvent(new Event('roomtrack')); }
window.roomMusic={get track(){return track||spotifyTrack},get mode(){return mode},get input(){return input},get rhythm(){return rhythm},get groove(){return groove},get palette(){return artPalette},sample};

function ensureContext(){
  if(contextInit) return contextInit;
  contextInit=initContext().catch(e=>{contextInit=null;throw e;});return contextInit;
}
async function initContext(){
  if(ctx) return ctx;
  const C=window.AudioContext||window.webkitAudioContext;
  if(!C) throw Error('Audio analysis is not supported in this browser.');
  ctx=new C();
  analyser=ctx.createAnalyser(); analyser.fftSize=2048; analyser.smoothingTimeConstant=.08; silentSink=ctx.createGain();silentSink.gain.value=0;analyser.connect(silentSink);silentSink.connect(ctx.destination);
  frequency=new Float32Array(analyser.frequencyBinCount); timeData=new Float32Array(analyser.fftSize);
  try{if(ctx.audioWorklet){await ctx.audioWorklet.addModule('audio-worklet.js?v=54');worklet=new AudioWorkletNode(ctx,'splat-rhythm');worklet.connect(silentSink);worklet.port.onmessage=e=>{workletPacket=e.data;workletTime=performance.now()-(Number.isFinite(e.data.audioTime)?Math.max(0,ctx.currentTime-e.data.audioTime)*1000:0);};}}catch(e){console.warn('Using analyser fallback',e);}
  return ctx;
}
async function connectElement(){
  await ensureContext();
  if(!mediaElementSource){ mediaElementSource=ctx.createMediaElementSource(audio); mediaElementSource.connect(analyser); if(worklet)mediaElementSource.connect(worklet); mediaElementSource.connect(ctx.destination); }
  if(ctx.state!=='running') await ctx.resume();
}
async function connectStream(stream, label, ticket){
  try{await ensureContext();}catch(e){stream.getTracks().forEach(t=>t.stop());throw e;}
  if(ticket!==captureEpoch){stream.getTracks().forEach(t=>t.stop());return;}
  stopStream(); audio.pause(); resetMeters();
  inputStream=stream; try{streamSource=ctx.createMediaStreamSource(stream);streamSource.connect(analyser);if(worklet)streamSource.connect(worklet);if(ctx.state!=='running')await ctx.resume();}catch(e){stopStream();throw e;}
  if(ticket!==captureEpoch||inputStream!==stream){if(inputStream===stream)stopStream();else stream.getTracks().forEach(t=>t.stop());return;}
  input=label; $('stopInput').disabled=false; $('audioStatus').textContent=label==='tab'?'Tab audio active.':'Microphone active.';
  track={title:label==='tab'?'Tab audio':'Microphone',artist:'Live input',playing:true,source:label,art:''}; emitTrack();
  stream.getTracks().forEach(t=>t.onended=()=>{if(inputStream===stream)stopStream();});
}
function stopStream(){ if(inputStream)resetMeters(); if(streamSource){try{streamSource.disconnect()}catch{} streamSource=null;} if(inputStream){inputStream.getTracks().forEach(t=>t.stop()); inputStream=null;} if(input!=='files'){ input='files'; $('stopInput').disabled=true; if(index<0){track=null; emitTrack();} else updateLocal(); $('audioStatus').textContent=index>=0?files[index].name:'No audio selected.'; }}
function resetMeters(){workletPacket=null;workletTime=0;groove={bpm:0,confidence:0,phrase:0,beat:0};worklet?.port.postMessage('reset');analysisFrames=0;beatSpectrum=null;fluxAverage=[0,0,0];fluxDeviation=[.0002,.0002,.0002]; peak=[.08,.03,.01]; levels=[0,0,0]; bassMean=0; onset=0;beatAt=-Infinity;beatMean=0;beatDev=.02;priorBass=0;fluxMean=.02;priorSpectrum=null;latest=[0,0,0,0];rhythm=[0,0,0,0];transient=[0,0,0];bandPrior=[0,0,0];bandMean=[0,0,0];bandDev=[.02,.02,.02];bandAt=[-Infinity,-Infinity,-Infinity]; }
function updateLocal(){ const playing=input==='files'&&index>=0&&!audio.paused&&!audio.ended; track=input==='tab'||input==='mic'?track:index>=0?{title:files[index].name.replace(/\.[^.]+$/,''),artist:'Local audio',playing,source:'local',art:''}:null; emitTrack(); $('previous').disabled=index<=0; $('next').disabled=index<0||index>=files.length-1; $('clearAudio').disabled=index<0; [...$('queue').querySelectorAll('button')].forEach((b,i)=>b.setAttribute('aria-current',String(i===index))); }
function queue(){ const list=$('queue'); list.replaceChildren(); files.forEach((f,i)=>{const li=document.createElement('li'),b=document.createElement('button'); b.textContent=f.name; b.onclick=()=>load(i,true); li.append(b); list.append(li);}); updateLocal(); }
async function load(i,play){ if(i<0||i>=files.length) return; const ticket=++captureEpoch;stopStream(); audio.pause(); if(url) URL.revokeObjectURL(url); index=i; url=URL.createObjectURL(files[i]); audio.src=url; resetMeters(); $('audioStatus').textContent=files[i].name; updateLocal(); if(play){ try{ await connectElement(); if(ticket===captureEpoch&&input==='files')await audio.play(); }catch(e){ $('audioStatus').textContent='Press play to start. '+e.message; } } }

$('audioFile').onchange=()=>{const added=[...$('audioFile').files]; if(!added.length) return; setMode('local'); files=added; queue(); load(0,true); $('audioFile').value='';};
$('previous').onclick=()=>load(index-1,true); $('next').onclick=()=>load(index+1,true); $('clearAudio').onclick=()=>{captureEpoch++;audio.pause(); audio.removeAttribute('src'); audio.load(); if(url) URL.revokeObjectURL(url); url=null; files=[]; index=-1; stopStream(); queue(); $('audioStatus').textContent='No audio selected.';};
audio.addEventListener('play',()=>{captureEpoch++;if(input!=='files')stopStream();connectElement().catch(e=>$('audioStatus').textContent=e.message); updateLocal();});
audio.addEventListener('pause',()=>{if(input==='files')resetMeters();updateLocal();}); audio.addEventListener('ended',()=>{ if(index+1<files.length) load(index+1,true); else updateLocal(); }); audio.addEventListener('error',()=>{$('audioStatus').textContent='Could not play this file. Try MP3, WAV, AAC, FLAC, or Ogg.'; updateLocal();});
$('tabAudio').onclick=async()=>{ try{ setMode('local');const ticket=++captureEpoch; if(!navigator.mediaDevices?.getDisplayMedia)throw Error('Tab capture is unavailable in this browser. Try local audio.');const s=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true}); if(ticket!==captureEpoch){s.getTracks().forEach(t=>t.stop());return;} const hasAudio=s.getAudioTracks().length>0; if(!hasAudio){ s.getTracks().forEach(t=>t.stop()); throw Error('Share a tab and enable audio.'); } await connectStream(s,'tab',ticket); }catch(e){ $('audioStatus').textContent=e.message||'Could not capture tab audio.'; } };
$('micAudio').onclick=async()=>{ try{ setMode('local');const ticket=++captureEpoch; if(!navigator.mediaDevices?.getUserMedia)throw Error('Microphone access is unavailable. Open the page over HTTPS.');const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}}); if(ticket!==captureEpoch){s.getTracks().forEach(t=>t.stop());return;}await connectStream(s,'mic',ticket); }catch(e){ $('audioStatus').textContent=e.message||'Could not access the microphone.'; } };
$('stopInput').onclick=()=>{captureEpoch++;stopStream();resetMeters();};

function analyze(){
 const now=performance.now(),dt=clamp((now-last)/1000,.005,.25);last=now;
 let target=[0,0,0]; const attack=[.045,.035,.025],release=[.48,.32,.20];
 transient=transient.map((v,i)=>v*Math.exp(-dt/[.16,.105,.07][i]));
 const running=analyser&&ctx?.state==='running'&&((input==='files'&&!audio.paused&&!audio.ended&&audio.currentSrc)||input==='tab'||input==='mic');
 if(running&&workletPacket&&now-workletTime<250){target=workletPacket.level.slice();transient=workletPacket.pulse.map((v,i)=>v*Math.exp(-(now-workletTime)/1000/[.19,.15,.10][i]));const q=workletPacket;const elapsed=((q.sinceKick||0)+Math.max(0,now-workletTime)/1000)/Math.max(.1,q.period||.5),locked=q.confidence>.57&&q.period>0;const beat=(q.beatCount||0)+(locked?Math.floor(elapsed):0),beatPhase=locked?elapsed%1:Math.min(1,elapsed);groove={bpm:q.period>0?60/q.period:0,confidence:q.confidence||0,phrase:(beat%16+beatPhase)/16,beat,phase:beatPhase};}
 else if(running){
  analysisFrames++; analyser.getFloatFrequencyData(frequency);analyser.getFloatTimeDomainData(timeData);
  let rms=0;for(const v of timeData)rms+=v*v;const gate=clamp(Math.sqrt(rms/timeData.length)/.012);
  const bin=ctx.sampleRate/analyser.fftSize;if(!beatSpectrum)beatSpectrum=new Float32Array(frequency.length);
  const ranges=[[35,170],[170,2400],[2400,12000]];
  for(let i=0;i<3;i++){
   const lo=Math.max(1,Math.ceil(ranges[i][0]/bin)),hi=Math.min(frequency.length,Math.ceil(ranges[i][1]/bin));let energy=0,flux=0;
   for(let j=lo;j<hi;j++){const x=Math.pow(10,Math.max(-120,frequency[j])/20);energy+=x*x;flux+=Math.max(0,x-beatSpectrum[j]);beatSpectrum[j]=x;}
   const size=Math.max(1,hi-lo),amp=Math.sqrt(energy/size);flux/=size;
   peak[i]=Math.max(amp,peak[i]*Math.exp(-dt/3),[.012,.004,.0015][i]);const level=clamp(amp/peak[i])*gate;target[i]=level;
   const avg=fluxAverage[i],dev=fluxDeviation[i],rise=Math.max(0,level-bandPrior[i]);const strong=flux>avg+Math.max([.0007,.0002,.00009][i],dev*[1.5,1.7,1.6][i]);
   const threshold=[.14,.12,.10][i];const interval=[175,125,85][i];
   if(analysisFrames>3&&gate>.10&&level>threshold&&now-bandAt[i]>interval&&(strong||(rise>[.16,.19,.24][i]&&level>bandMean[i]+.10))){bandAt[i]=now;transient[i]=clamp(.48+rise*1.8+(flux/(avg+dev+.0001))*.045,.4,1);}
   fluxAverage[i]+=(flux-avg)*(1-Math.exp(-dt/.9));fluxDeviation[i]+=(Math.abs(flux-avg)-dev)*(1-Math.exp(-dt/1.2));bandMean[i]+=(level-bandMean[i])*(1-Math.exp(-dt/.6));bandPrior[i]=level;
  }
 }
 levels=levels.map((v,i)=>v+(target[i]-v)*(1-Math.exp(-dt/(target[i]>v?attack[i]:release[i]))));
 if(now-lastMeter>75){lastMeter=now;['bass','mid','treble'].forEach((k,i)=>$(k).style.setProperty('--level',Math.round(Math.max(levels[i],transient[i]*.9)*100)+'%'));}
 const gain=$('react').checked?Number($('response').value)/100:0;const energize=v=>clamp(Math.pow(Math.max(0,v),.80)*1.40*gain);
 if(!running)groove={bpm:0,confidence:0,phrase:0,beat:0}; const desired=[...transient.map(energize),energize(levels[1])];if(running&&gain>0&&groove.confidence>.68&&levels[0]>.08){const grid=Math.exp(-groove.phase*8)*(.24+.18*(groove.beat%4===0))*energize(levels[0]);desired[0]=Math.max(desired[0],grid);}rhythm=rhythm.map((v,i)=>v+(desired[i]-v)*(1-Math.exp(-dt/(desired[i]>v?[.009,.008,.006,.10][i]:[.22,.15,.10,.55][i]))));latest=[...levels.map(energize),rhythm[0]];if(gain===0){groove={bpm:0,confidence:0,phrase:0,beat:0,phase:0};rhythm=[0,0,0,0];}if(now-lastMeter<20){const tempo=groove.confidence>.65&&groove.bpm>0?`Estimated pulse: ${Math.round(groove.bpm)} BPM`:running?'Listening for rhythmic patterns':'';$('tempoStatus').textContent=tempo;}
}

function sample(){if(performance.now()-last>9)analyze();return latest;}
setInterval(analyze,16);
function setMode(next){mode=next;$('local').hidden=next!=='local';$('spotify').hidden=next!=='spotify';$('localMode').setAttribute('aria-pressed',String(next==='local'));$('spotifyMode').setAttribute('aria-pressed',String(next==='spotify'));if(next==='spotify'&&token&&!inFlight&&!timer)poll();}
$('localMode').onclick=()=>setMode('local'); $('spotifyMode').onclick=()=>setMode('spotify'); $('response').oninput=()=>$('responseOut').value=$('response').value;

const rand=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>v.toString(16).padStart(2,'0')).join('');
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
$('connectForm').onsubmit=async e=>{e.preventDefault();try{client=$('clientId').value.trim();if(!/^[a-f0-9]{32}$/i.test(client))throw Error('Enter the 32-character public client ID.');if(!crypto.subtle)throw Error('Spotify connection requires HTTPS or localhost.');const verifier=rand(48),state=rand(24);for(const [k,v] of Object.entries({client,verifier,state,redirect}))store.set(k,v);const challenge=b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));location.assign('https://accounts.spotify.com/authorize?'+new URLSearchParams({client_id:client,response_type:'code',redirect_uri:redirect,state,scope:'user-read-currently-playing',code_challenge_method:'S256',code_challenge:challenge}));}catch(e){status(e.message);}};
async function exchange(params,run){ const r=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({...params,client_id:client})}); const j=await r.json(); if(!r.ok||!j.access_token) throw Error(j.error_description||j.error||'Authorization failed'); if(run!==epoch) return false; token=j.access_token; refresh=j.refresh_token||refresh; expires=Date.now()+Number(j.expires_in)*1000; return true; }
function disconnect(msg='Disconnected.'){ epoch++; inFlight=false; clearTimeout(timer); token=refresh=null; expires=0;paletteTicket++;artURL=null;spotifyTrack=null;setArtPalette(null); for(const k of ['verifier','state','redirect'])store.del(k); $('disconnect').hidden=true; $('nowPlaying').hidden=true; emitTrack();status(msg); }
$('disconnect').onclick=()=>disconnect();
function showSpotify(j){ const item=j?.item; if(!item?.external_urls?.spotify){ spotifyTrack=null;paletteTicket++;artURL=null;setArtPalette(null); $('nowPlaying').hidden=true; status('Connected. Play something in Spotify.'); emitTrack(); return; } spotifyTrack={title:item.name||'Unknown track',artist:item.artists?.map(x=>x.name).join(', ')||item.show?.name||'',playing:!!j.is_playing,source:'spotify',art:item.album?.images?.[0]?.url||item.images?.[0]?.url||'',url:item.external_urls.spotify}; $('nowArt').hidden=!spotifyTrack.art; if(spotifyTrack.art){ $('nowArt').src=spotifyTrack.art; derivePalette(spotifyTrack.art); } else { $('nowArt').removeAttribute('src'); paletteTicket++;artURL=null;setArtPalette(null); } $('nowLink').href=spotifyTrack.url; $('nowTitle').textContent=spotifyTrack.title; $('nowArtist').textContent=spotifyTrack.artist; $('nowState').textContent=spotifyTrack.playing?'Playing on Spotify':'Paused on Spotify'; $('nowPlaying').hidden=false; $('disconnect').hidden=false; status('Spotify connected.'); emitTrack(); }
async function poll(){ if(!token||inFlight) return; const run=epoch; inFlight=true; let delay=9000; try{ if(Date.now()+30000>expires){ if(!refresh) throw Error('Reconnect Spotify.'); if(!await exchange({grant_type:'refresh_token',refresh_token:refresh},run)) return; } const r=await fetch('https://api.spotify.com/v1/me/player/currently-playing',{headers:{Authorization:'Bearer '+token},cache:'no-store'}); if(run!==epoch) return; if(r.status===204) showSpotify(null); else if(r.status===429){ delay=Math.max(15000,(Number(r.headers.get('Retry-After'))||30)*1000); status('Spotify rate limit. Retrying.'); } else if(r.status===401){ expires=0; delay=3000; } else if(r.status===403){ disconnect('Spotify denied access. Check the app allowlist and account requirements.'); return; } else if(!r.ok) throw Error('Spotify HTTP '+r.status); else showSpotify(await r.json()); } catch(e){ if(run!==epoch) return; if(/invalid.grant|Reconnect/i.test(e.message)){ disconnect(e.message); return; } status(e.message); delay=30000; } finally { if(run===epoch){ inFlight=false; clearTimeout(timer); if(token) timer=setTimeout(poll, document.hidden?Math.max(delay,60000):delay); } } }
async function callback(){ const q=new URLSearchParams(location.search); if(!q.has('code')&&!q.has('error')) return; history.replaceState(null,'',location.pathname+location.hash); setMode('spotify'); window.dispatchEvent(new Event('openmusic')); const verifier=store.get('verifier'),state=store.get('state'),uri=store.get('redirect'); for(const k of ['verifier','state','redirect']) store.del(k); if(q.has('error')){ status('Authorization cancelled: '+q.get('error')); return; } if(!verifier || state!==q.get('state') || uri!==redirect){ status('Authorization state mismatch. Connect again.'); return; } try{ const run=epoch; if(await exchange({grant_type:'authorization_code',code:q.get('code'),redirect_uri:uri,code_verifier:verifier},run)){ $('disconnect').hidden=false; poll(); } } catch(e){ status(e.message); } }
document.addEventListener('visibilitychange',()=>{ if(!document.hidden && token && !inFlight){ clearTimeout(timer); poll(); } });
setTimeout(callback,0);
})();
