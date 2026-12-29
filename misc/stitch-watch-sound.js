// Stream the exact 404 sound. Two media elements share one output graph;
// the actual metadata duration drives an equal-power handoff, no time
// stretching, synthesized/reconstructed audio, or external source.
export const CROSSFADE_SECONDS=2.4;
export function crossfadeWindow(duration){
  return Number.isFinite(duration)&&duration>0?Math.min(CROSSFADE_SECONDS,duration*.14):0;
}
export function equalPower(progress){
  const t=Math.max(0,Math.min(1,progress))*Math.PI/2;
  return [Math.cos(t),Math.sin(t)];
}
export function createWatchSound(src,onState=()=>{},environment={}){
  const makeAudio=environment.makeAudio||(()=>new Audio());
  const Context=environment.AudioContext||globalThis.AudioContext||globalThis.webkitAudioContext;
  const interval=environment.setInterval||setInterval,clear=environment.clearInterval||clearInterval;
  let a=[makeAudio(),makeAudio()];
  const setup=()=>{for(const node of a){node.src=src;node.preload='auto';node.loop=false;}};
  let ctx=null,gains=null,active=0,fade=null,timer=null,playing=false,closed=false,epoch=0,fallback=false,primed=false;
  setup();
  try{
    if(Context){
      ctx=new Context();
      gains=a.map((node,index)=>{const source=ctx.createMediaElementSource(node),gain=ctx.createGain();gain.gain.value=index===0?1:0;source.connect(gain);gain.connect(ctx.destination);return gain;});
    }
  }catch{try{ctx?.close().catch(()=>{});}catch{}for(const node of a){try{node.pause();node.removeAttribute('src');node.load();}catch{}}a=[makeAudio(),makeAudio()];setup();ctx=null;gains=null;}
  function gain(index,value){
    value=Math.max(0,Math.min(1,value));
    if(gains){const g=gains[index].gain;if(typeof g.setTargetAtTime==='function')g.setTargetAtTime(value,ctx.currentTime,.018);else g.value=value;}
    else a[index].volume=value;
  }
  gain(0,1);gain(1,0);
  function reset(index){try{a[index].pause();a[index].currentTime=0;}catch{}gain(index,0);if(gains)gains[index].gain.value=0;}
  function report(message){if(!closed)onState(message);}
  function fallbackLoop(){
    if(closed)return;
    const other=1-active;fade=null;reset(other);gain(active,1);a[active].loop=true;fallback=true;report('crossfade unavailable; original sound looping');
    if(playing&&a[active].paused)try{a[active].play().catch(()=>report('sound unavailable'));}catch{report('sound unavailable');}
  }
  function promote(){
    if(!fade||!fade.ready)return;
    const old=active;active=fade.other;fade=null;gain(active,1);reset(old);
  }
  function beginFade(){
    if(closed||!playing||fade||fallback)return;
    const from=a[active],other=1-active,to=a[other],token=epoch;
    fade={other,ready:false,start:0,duration:crossfadeWindow(from.duration)};
    try{
      to.currentTime=0;gain(other,0);
      const start=to.play();
      Promise.resolve(start).then(()=>{
        if(closed||token!==epoch||!fade||fade.other!==other){if(closed||!playing||active!==other&&(!fade||fade.other!==other))to.pause();return;}
        fade.ready=true;fade.start=from.currentTime;
        fade.duration=Math.max(.05,Math.min(fade.duration,from.duration-from.currentTime));
        if(from.ended)promote();
      }).catch(()=>{if(!closed&&token===epoch)fallbackLoop();});
    }catch{fallbackLoop();}
  }
  function update(){
    if(closed||!playing||fallback)return;
    const from=a[active],window=crossfadeWindow(from.duration);
    if(!window)return;
    if(!fade&&from.currentTime>=from.duration-window)beginFade();
    if(fade?.ready){
      const progress=Math.max(0,Math.min(1,(from.currentTime-fade.start)/fade.duration));
      const [x,y]=equalPower(progress);gain(active,x);gain(fade.other,y);
      if(progress>=1||from.ended)promote();
    }
  }
  function ended(index){
    if(closed||!playing||index!==active)return;
    if(fade?.ready){promote();return;}
    // Late buffering is exceptional. Do not let a failed secondary strand
    // the original sound; leave it looping and report the fallback.
    if(!fallback)fallbackLoop();
  }
  for(let i=0;i<2;i++){
    const node=a[i];
    node.addEventListener('timeupdate',update);
    node.addEventListener('ended',()=>ended(i));
    node.addEventListener('error',()=>{if(closed)return;if(i===active)report('sound unavailable');else if(!fallback)fallbackLoop();});
  }
  function start(){
    if(closed||playing)return;
    playing=true;const token=++epoch;
    if(ctx)try{ctx.resume().catch(()=>{if(!closed&&token===epoch)report('sound unavailable');});}catch{report('sound unavailable');}
    const from=a[active];
    try{Promise.resolve(from.play()).catch(()=>{if(!closed&&token===epoch)report('sound unavailable');});}catch{report('sound unavailable');}
    // Prime the zero-gain second stream inside the same click gesture. It
    // does not emit sound, and resets before the first real handoff.
    if(!primed&&!fallback){
      primed=true;const other=1-active,to=a[other];
      try{gain(other,0);Promise.resolve(to.play()).then(()=>{
        if(closed||token!==epoch){if(closed||!playing||active!==other&&!fade)to.pause();return;}
        if(!fade)reset(other);
      }).catch(()=>{});}catch{}
    }else if(fade?.ready&&!fallback){
      try{Promise.resolve(a[fade.other].play()).catch(()=>{if(!closed&&token===epoch)fallbackLoop();});}catch{fallbackLoop();}
    }else if(fade&&!fade.ready){fade=null;reset(1-active);}
    timer=interval(update,35);
  }
  function pause(){
    if(closed)return;
    playing=false;epoch++;if(timer!==null)clear(timer);timer=null;
    for(const node of a)node.pause();
  }
  function dispose(){
    if(closed)return;
    pause();closed=true;fade=null;
    for(const node of a){try{node.removeAttribute('src');node.load();}catch{}}
    if(ctx)try{ctx.close().catch(()=>{});}catch{}
  }
  return {start,pause,dispose,update,status:()=>({active,playing,closed,fade:fade&&{...fade},fallback})};
}
