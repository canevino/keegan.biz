// Local visual rehearsal only. Virtual seconds from existing accepted visual
// presentation. No date, trusted UTC gate, independent timer/RAF, network or upload.
const clamp=x=>Math.max(0,Math.min(1,x));
export function createLocalRehearsalAudio({makeContext=()=>new (window.AudioContext||window.webkitAudioContext)(),onStatus=()=>{}}={}){
 let context=null,record=null,serial=0,run=null,song=null,muted=false,use=false,held=false;
 const status=s=>onStatus(s);
 function stopSong(){if(!song)return;const a=song;song=null;try{a.node.onended=null;a.node.stop();}catch{}try{a.node.disconnect();a.gain.disconnect();}catch{}}
 function cancel(reason='replay required'){stopSong();run=null;held=false;status(record?reason:'silent rehearsal');}
 async function select(file,event){
  cancel('choosing local file');const request=++serial;record=null;use=false;
  if(!event?.isTrusted||!file||!Number.isSafeInteger(file.size)||file.size<=0||file.size>100*1024*1024){status('no local recording selected');return null;}
  try{
   if(!context||context.state==='closed')context=makeContext();
   // Ask browser permission only during actual user file-choice gesture.
   const c=context,unlocked=Promise.resolve(c.resume());const bytes=await file.arrayBuffer();
   if(request!==serial||context!==c||bytes.byteLength!==file.size)return null;
   const b=await c.decodeAudioData(bytes.slice(0));await unlocked;
   if(request!==serial||context!==c||!b||!Number.isFinite(b.duration)||b.duration<=0||b.duration>1800)throw Error('invalid local audio duration');
   record=Object.freeze({buffer:b,name:file.name,duration:b.duration,channels:b.numberOfChannels,bytes:file.size});use=true;status(record.name+' · '+record.duration.toFixed(3)+' s · local only; press Replay');return record;
  }catch(e){if(request===serial){record=null;use=false;status('local audio unavailable; silent rehearsal');}return null;}
 }
 function armReplay(event,initial=-60){
  cancel('replay starting');if(!event?.isTrusted||!use||!record||!context||!Number.isFinite(initial)||initial>0){status('silent rehearsal');return false;}
  // Explicit user Replay/Play gesture; not a date or fake gate token.
  const r=run={key:null,last:initial,used:false,record,context};try{Promise.resolve(context.resume()).catch(()=>{if(run===r)cancel('audio blocked; press Replay');});}catch{cancel('audio blocked');return false;}
  status('local recording armed; starts at visual zero');return true;
 }
 function hold(reason='visual hold'){
  if(!run||held)return;held=true;if(context?.state==='running')Promise.resolve(context.suspend()).catch(()=>cancel('audio hold failed'));status(reason+' · audio held');
 }
 function resume(){
  if(!run||!held)return;held=false;const r=run;try{Promise.resolve(context.resume()).catch(()=>{if(run===r)cancel('audio resume blocked');});}catch{cancel('audio resume blocked');}
 }
 function accepted({time,key,current=true}={}){
  if(!run||!current||!Number.isFinite(time)||!key)return false;
  const r=run;if(r.key===null)r.key=key;if(r.key!==key){cancel('source changed; Replay for audio');return false;}
  if(time<r.last){cancel('seek/replay required');return false;}const previous=r.last;r.last=time;
  if(held)resume();
  if(r.used||time<0)return false;
  // Native V6 exact accepted t=0; standalone may enter on a real first
  // painted frame a few milliseconds late. No start after an admitted jump.
  if(previous>0||time>.125||context.state!=='running'){r.used=true;status('audio start missed; Replay to try again');return false;}
  r.used=true;const c=context,b=record?.buffer;
  if(record!==r.record||!b)return false;
  try{
   const node=c.createBufferSource(),gain=c.createGain();node.buffer=b;node.loop=false;node.connect(gain);gain.connect(c.destination);
   const t=c.currentTime,fadeEnd=t+Math.min(2.5,Math.max(.12,b.duration*.2)),a=song={node,gain,fadeEnd,start:t,owner:r};
   gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(muted?0:1,fadeEnd);
   node.onended=()=>{if(song!==a||run!==r)return;song=null;try{node.disconnect();gain.disconnect()}catch{}status('recording ended · visual rehearsal continues');};node.start(t);status('local recording playing');return true;
  }catch{stopSong();status('audio start failed; Replay to retry');return false;}
 }
 function mute(v){muted=!!v;if(song){const t=context.currentTime,g=song.gain.gain;g.cancelScheduledValues(t);if(muted)g.setValueAtTime(0,t);else if(t<song.fadeEnd){g.setValueAtTime(0,t);g.linearRampToValueAtTime(1,song.fadeEnd);}else g.setTargetAtTime(1,t,.06);}}
 function setUse(v){use=!!v&&!!record;if(!use)cancel('silent rehearsal');else status(record.name+' · Replay to start audio');}
 function dispose(){clear();try{context?.close();}catch{}context=null;}
 function clear(){serial++;record=null;use=false;cancel('silent rehearsal');}
 return {select,armReplay,accepted,hold,resume,mute,setUse,cancel,clear,dispose,get record(){return record;},get active(){return !!song;},get armed(){return !!run;},get muted(){return muted;}};
}
export function mountLocalRehearsalAudio(parent,options={}){
 if(!parent)return null;
 const box=document.createElement('fieldset');box.style.cssText='border:0;padding:0;margin:.6rem 0;display:grid;gap:.35rem;max-width:100%';
 const label=document.createElement('label');label.textContent='Local recording (optional, no upload)';
 const file=document.createElement('input');file.type='file';file.accept='audio/*,.wav,.mp3,.m4a,.ogg';file.setAttribute('aria-label','Choose local audio recording');label.append(file);box.append(label);
 const use=document.createElement('label'),cb=document.createElement('input');cb.type='checkbox';use.append(cb,document.createTextNode(' Play selected recording on Replay'));box.append(use);
 const mute=document.createElement('label'),mb=document.createElement('input');mb.type='checkbox';mute.append(mb,document.createTextNode(' Mute rehearsal audio'));box.append(mute);
 const text=document.createElement('div');text.setAttribute('role','status');text.textContent='Silent rehearsal';box.append(text);parent.append(box);
 const player=createLocalRehearsalAudio({...options,onStatus:s=>{text.textContent=s;options.onStatus?.(s);}});
 file.onchange=async e=>{const r=await player.select(file.files?.[0],e);cb.checked=!!r;};cb.onchange=()=>player.setUse(cb.checked);mb.onchange=()=>player.mute(mb.checked);
 return player;
}
