/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x));
const families = ['portrait', 'ensemble', 'celestial', 'spatial', 'cloud', 'peel', 'geometry', 'optics'];
const shares = {portrait:.17, ensemble:.14, celestial:.18, spatial:.18, cloud:.08, peel:.08, geometry:.08, optics:.09};
const spans = {portrait:[12,20], ensemble:[20,28], celestial:[18,27], spatial:[10,16], cloud:[12,18], peel:[13,19], geometry:[11,19], optics:[12,20]};
const register = keys => Object.fromEntries(keys.map(k => [k,0]));

// Sample the audible transport once per RAF. Discontinuities re-anchor the clock
// without replaying skipped cues. Guided playback without a source uses elapsed time.
export function createVisualTransport() {
  let last = null, source = null, serial = null;
  return (elapsed, sample, playing = true) => {
    const t = sample?.time, live = Number.isFinite(t);
    const jump = live && (source !== sample.source || serial !== sample.serial ||
      last === null || t < last - .05 || t - last > Math.max(.7, elapsed * 2 + .1));
    const advance = !playing ? 0 : live ? jump ? 0 : clamp(t-last,0,2) : clamp(elapsed,0,2);
    const dt=clamp(advance,0,.2);
    last = live ? t : null;
    source = sample?.source;
    serial = sample?.serial;
    return {dt,elapsed:advance, time:live ? t : null, grid:sample?.grid || null, jump};
  };
}

function weighted(keys, weight, random) {
  const values = keys.map(weight);
  let cursor = random() * values.reduce((a,b) => a+b,0);
  for (let i=0;i<keys.length;i++) if ((cursor-=values[i]) < 0) return keys[i];
  return keys[keys.length-1];
}

export function createCompositionDirector(random = Math.random) {
  const debt = register(families), deferred = register(families);
  const occupancy = register(['portrait','architecture','layered','abstract']);
  const choices = new Map();
  let number=0, current=null, rest=0, recent=[], lastSide=1, sideRun=0;
  let fullWait=0,firstFullDue=5+Math.floor(random()*4),shownSerpent=false;
  let openingDue={ensemble:3+Math.floor(random()*3),celestial:3+Math.floor(random()*3)};
  // Shuffle without replacement within each eligible family. A rare variant
  // earns its turn even with a steady track. A changed scene has its own pool.
  function variant(pool, tag, affinity = () => 1, highlight=null, priority=false) {
    const previous = choices.get(tag) || {used:[], last:null, featured:false};
    let eligible = pool.filter(x => !previous.used.includes(x));
    if (!eligible.length) { previous.used=[]; eligible=pool.filter(x=>x!==previous.last); }
    if(highlight!==null&&!previous.featured&&(previous.used.length>=1||priority)&&eligible.includes(highlight))eligible=[highlight];
    const k = weighted(eligible.length ? eligible : pool, affinity, random);
    if(k===highlight)previous.featured=true;
    previous.used.push(k); previous.last=k; choices.set(tag,previous);
    return k;
  }
  function pick(input) {
    const {scene='head',maxCopies=0,story={},profile={},grid}=input;
    const head=scene==='head', portrait=scene==='portrait', room=scene==='room';
    const visibleHead=!room, canEnsemble=(head||portrait)&&maxCopies>=1;
    const candidates=families.filter(k=> (k!=='ensemble'||canEnsemble) && (k!=='peel'||visibleHead) &&
      (k!=='cloud'||input.cloudReady!==false));
    const total=Object.values(occupancy).reduce((a,b)=>a+b,0)||1;
    const owed = k => clamp(({portrait:.33,architecture:.22,layered:.23,abstract:.22}[k]-occupancy[k]/total)*3,-.55,.85);
    const energy=story.energy||0, texture=story.texture||0, harmony=story.harmony||0;
    const fit = {portrait:.5+owed(room?'architecture':'portrait'), ensemble:.5+texture+owed('layered'), celestial:.55+harmony+owed('abstract'),
      spatial:.6+owed(head?'architecture':'portrait')+(story.drop&&story.impactLane==='space'?2:0),
      cloud:.26+texture+owed('abstract'), peel:.35+energy, geometry:.45+energy, optics:.4+(profile.mechanical||0)};
    for(const k of candidates){debt[k]+=shares[k];deferred[k]++;}
    const overdue=candidates.filter(k=>deferred[k]>=(openingDue[k]??Math.ceil(1.55/shares[k])));
    // A long room visit can hide full-size formations. If the device can fit
    // one, use the next eligible return to give that composition a turn.
    fullWait++;
    const seekFull=!shownSerpent&&input.largeEnsembles!==false&&fullWait>=firstFullDue;
    const priority=seekFull?(head&&maxCopies>=4?'ensemble':!head?'spatial':null):null;
    const k=weighted(priority?[priority]:overdue.length?overdue:candidates, id=>{
      const recurrence=id===recent[0] ? .035 : id===recent[1] ? .45 : 1;
      return recurrence*Math.exp(clamp(debt[id]*2.55+fit[id],-2,5))*(overdue.length?deferred[id]:1);
    },random);
    delete openingDue[k];debt[k]=Math.max(-1,debt[k]-1);deferred[k]=0;recent=[k,...recent].slice(0,4);
    const [lo,hi]=spans[k];let length=lo+(hi-lo)*random();
    if(grid?.confidence>.6&&!grid.held&&grid.period>.2&&grid.meterConfidence>.55&&grid.meter){
      const bar=grid.period*grid.meter;length=Math.max(lo-1,Math.round(length/bar)*bar);
    }
    let choice=null, role='lighting', count=0;
    if(k==='ensemble'){
      const cap=Math.min(8,maxCopies,portrait?2:8);
      choice=cap>=4?variant(['snake','row','echo'],'full formations',v=>v==='snake'?2.8:.9,'snake',seekFull):
        variant(cap>=2?['row','echo','snake']:['row','echo'],'small formations');
      count=cap===1?1:variant(Array.from({length:cap},(_,i)=>i+1),'size-'+cap,n=>.5+n/cap+energy*n/cap);
      if(choice==='snake'&&cap>=4){count=Math.max(4,count);shownSerpent=true;}
      role='individual color';
    } else if(k==='celestial'){
      choice=variant(visibleHead?[0,1,2,3]:[0,2,3],visibleHead?'head sky':'room sky',v=>v===1?2.8:v===0?1+harmony:1+texture,visibleHead?1:null);
      role='star pulse';
    } else if(k==='spatial'){
      if(head){
        const pulse=grid?.confidence>.64&&!grid.held&&grid.meterConfidence>.55&&grid.bpm>=108;
        const routes=['window','nested','ear','earReverse','eyes','return','direct'];
        if(pulse)routes.push('pulse');
        choice=variant(routes,'head routes',v=>v==='window'?2.2:v==='earReverse'?1.0:v==='pulse'?2.6:1);
      } else if(room){
        choice=seekFull?'windowReverse':variant(['windowReverse','tv','floor','table','portrait'],'room routes',
          v=>v==='windowReverse'?1.4+Math.max(0,owed('portrait')):1);
      } else choice=seekFull?'head':variant(scene==='interior'?['room','head','portrait']:['head','room','interior'],'layout '+scene);
      role='destination light';
    } else if(k==='peel'){choice=variant(['curl','detach','slices'],'peels');role='under-surface';}
    else if(k==='geometry'){choice=variant(visibleHead?[0,1,2,3,4,5,6,7,9,10,11,12]:[0,1,2,3,4,5,6,11,12],visibleHead?'face shapes':'room shapes');role='material';}
    else if(k==='cloud'){choice=variant(['cloud','ring','ribbon'],'clouds');role='rhythm';}
    else if(k==='optics'){choice=variant(input.effectIds||Array.from({length:43},(_,i)=>i),'optics');role='color';}
    let side=random()<.5?-1:1;if(side===lastSide&&sideRun>=2)side=-side;
    sideRun=side===lastSide?sideRun+1:1;lastSide=side;
    return {id:++number,family:k,variant:choice,side,count,length,age:0,progress:0,
      support:role,target:head||k==='celestial'&&choice===1?'head':room?'room':random()<.58?'head':'room',full:choice!=='curl',
      sign:random()<.5?-1:1,region:variant([0,1,2,3,6,7,8],'regions'),axis:Math.floor(random()*3)};
  }
  function reset(){current=null;rest=0;recent=[];choices.clear();number=0;lastSide=1;sideRun=0;shownSerpent=false;fullWait=0;firstFullDue=5+Math.floor(random()*4);
    openingDue={ensemble:3+Math.floor(random()*3),celestial:3+Math.floor(random()*3)};
    for(const k of families)debt[k]=deferred[k]=0;
    for(const k in occupancy)occupancy[k]=0;
  }
  function update(dt,input={}){
    dt=clamp(dt,0,2);
    if(!input.enabled){current=null;rest=0;return null;}
    const seen=input.abstract>.30?'abstract':input.layers>.25||['portrait','interior'].includes(input.scene)?'layered':input.scene==='room'?'architecture':'portrait';
    occupancy[seen]+=dt;
    if(current){
      current.age+=dt;
      current.progress=clamp(current.age/current.length);
      if(input.busy||current.age<current.length)return current;
      rest=(current.family==='cloud'||current.family==='celestial'?4:2)+random()*4;
      current=null;
    }
    if(input.busy||!input.available)return null;
    rest-=dt;
    const cue=input.story?.major||input.story?.drop||input.grid?.confidence>.55&&!input.grid.held&&input.grid.phase<.16;
    if(rest>0||rest> -1.3&&input.grid?.confidence>.55&&!cue)return null;
    current=pick(input);return current;
  }
  return {update,reset,occupancy:()=>({...occupancy})};
}
