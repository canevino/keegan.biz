/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(x)?x:a));
const smooth=(a,b,dt,t)=>a+(b-a)*(1-Math.exp(-Math.max(0,dt)/t));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const semantic=/^(section|harmony|instrument-in|instrument-out|rise|fall|layer-in|layer-out|drop|buildup|resolution)$/;
const priority=e=>e.type==='drop'?1.18:e.type==='buildup'?.83:e.type==='resolution'?.88:e.type==='section'?1:e.type==='harmony'?.83:e.type.startsWith('instrument-')?.86:e.type.startsWith('layer-')?.72:.76;
// Only real analyzed events; pre-roll is used for slow visual changes, not for invented beats.
export function createCueMemory(){
 let cues=[],last=null,serial=null,seen=[],cueAnchor=null,notBefore=null;
 return {reset(){cues=[];seen=[];last=null;serial=null;cueAnchor=null;notBefore=null;},update(time,events=[],active=true,key=null,reanchor=false){
  if(!Number.isFinite(time))time=0;
  if(!active||reanchor||key!==serial||last!==null&&(time<last-.05||time-last>.7)){cues=[];seen=[];last=null;serial=key;cueAnchor=null;notBefore=reanchor?time:null;}
  const previous=last;last=time;if(!active)return {major:null,planned:null,anticipation:0,lift:0,withdraw:0,harmonic:0,texture:0};if(cueAnchor===null)cueAnchor=time;
  const lo=previous===null?time-.10:previous;
  for(const e of events){if(!semantic.test(e.type)||!Number.isFinite(e.t)||notBefore!==null&&e.t<=notBefore||!(e.strength>=.54)||Number.isFinite(e.confidence)&&e.confidence<.45||e.t<Math.max(time-.35,cueAnchor-.001)||e.t>time+18)continue;
   const same=x=>x.type===e.type&&(x.band??-1)===(e.band??-1)&&(x.instrument??'')===(e.instrument??'')&&Math.abs(x.t-e.t)<.8;
   const old=cues.find(same);if(old){old.confirmed=time;if(e.strength>old.strength)old.strength=e.strength;continue;}if(seen.some(same))continue;cues.push({...e,confirmed:time});
  }
  // Revised forecasts may disappear. Keep an arrived cue for its release, but expire unconfirmed predictions.
  cues=cues.filter(e=>e.fired||time-e.confirmed<1.2);
  let major=null,planned=null,best=-1,anticipation=0,lift=0,withdraw=0,harmonic=0,texture=0;
  for(const e of cues){const d=time-e.t,w=clamp(e.strength)*priority(e),attack=e.type==='drop'?4:e.type==='buildup'?6:e.type==='section'?7:e.type==='harmony'?5:3.2,release=e.type==='section'?9:5;
   if(d>=0&&!e.fired){e.fired=true;seen.push(e);if(e.t>=lo-.12&&d<=.45&&e.strength>=.62&&(!major||w>priority(major)*major.strength))major=e;}
   if(d<0){const rank=w*(.35+.65*ease(1+d/18));if(rank>best){best=rank;planned=e;}anticipation=Math.max(anticipation,w*ease(1+d/attack));}
   const env=w*(d<0?ease(1+d/attack):1-ease(d/release));
   if(e.type==='fall'||e.type.endsWith('-out'))withdraw=Math.max(withdraw,env);else lift=Math.max(lift,env);
   if(e.type==='harmony'||e.type==='resolution')harmonic=Math.max(harmonic,env);if(e.type.startsWith('instrument-')||e.type.startsWith('layer-'))texture=Math.max(texture,env);
  }
  cues=cues.filter(e=>time-e.t<10);seen=seen.filter(e=>time-e.t<35);
  return {major,planned,anticipation,lift,withdraw,harmonic,texture};
 }};
}
// Independent musical timescales. Slow features describe a phrase; real onsets describe attacks.
export function createMusicScore(random=Math.random){
 const cueMemory=createCueMemory(),names=['spatial pressure','color and light','filament / texture','optical rhythm'];
 let energy,voice,bass,texture,harmony,anticipation,accent,mode,previous,blend,beat,gridTrust,floor,peak,lastMode,lastCue,clock,serial,dropFast,dropSlow,dropStrength,dropAt,dropAge,impactLane,previousLane,listenAge,pressure,chordMemory,chordTension,timbreMotion;
 function reset(){cueMemory.reset();energy=voice=bass=texture=harmony=anticipation=beat=gridTrust=0;accent=[0,0,0];floor=[0,0,0];peak=[.20,.20,.20];mode=previous=0;blend=1;lastMode=lastCue=-Infinity;clock=null;serial=null;dropFast=dropSlow=dropStrength=0;dropAt=-Infinity;dropAge=0;impactLane=previousLane="geometry";listenAge=pressure=chordTension=timbreMotion=0;chordMemory=null;}
 reset();
 return {reset,update(dt,{time=0,trackSerial=null,bands=[],onsets=[],grid=null,section={},model=null,character=null,events=[],profile={},gain=1,active=true,spatialReady=false,reanchor=false}={}){
  dt=clamp(dt,0,.2);gain=active?clamp(gain):0;
  if(trackSerial!==serial||clock!==null&&(time<clock-.08||time-clock>2)){reset();serial=trackSerial;}
  clock=time;const quiet=!!section.silence,run=active&&!quiet,level=run?gain:0;
  const cue=cueMemory.update(time,events,run,trackSerial,reanchor);listenAge=active&&!reanchor?listenAge+dt:0;if(reanchor){lastCue=-Infinity;dropAt=-Infinity;dropStrength=dropAge=0;}
  const probs=new Map((model?.instruments||[]).map(x=>[String(x.name).toLowerCase(),clamp(x.p)*(model?.evidence?.instruments??1)]));
  for(const g of section.instrumentPresence||[])probs.set(String(g.name).toLowerCase(),Math.max(probs.get(String(g.name).toLowerCase())||0,clamp(g.p)));
  const p=(...patterns)=>Math.max(0,...[...probs].filter(([name])=>patterns.some(x=>name.includes(x))).map(([,v])=>v));
  const targetVoice=Math.max((model?.voice?.find(x=>x.name==='voice')?.p||0)*(model?.evidence?.voice??1),p('voice','vocal'));
  const d=clamp(section.dynamic??section.energy??0),loud=clamp(((section.db??section.loudnessDb??-70)+46)/36);
  energy=smooth(energy,level*clamp(.42*d+.31*loud+.17*(character?.energy||0)+.10*(bands[1]||0)),dt,1.15);
  voice=smooth(voice,level*targetVoice,dt,2.8);bass=smooth(bass,level*clamp(.68*(bands[0]||0)+.32*p('bass')),dt,1.6);
  texture=smooth(texture,level*clamp(.36*(section.texture||0)+.30*(bands[2]||0)+.34*p('synth','string','guitar','pad','keyboard')),dt,2.8);
  // A confident change of chromatic root or mode has a longer envelope than a hit.
  const chord=section.chord,root=Number(chord?.root),validChord=run&&chord?.confidence>.38&&Number.isInteger(root)&&root>=0&&root<12;
  if(validChord){
    if(chordMemory&&(chordMemory.root!==root||chordMemory.mode!==chord.mode)){
      const interval=(root-chordMemory.root+12)%12;
      const distance=Math.min((interval*7)%12,12-(interval*7)%12)/6;
      chordTension=Math.max(chordTension,clamp(.20+.62*distance+.18*(chord.mode!==chordMemory.mode))*chord.confidence);
    }
    chordMemory={root,mode:chord.mode};
  }else if(!run)chordMemory=null;
  chordTension*=Math.exp(-dt/(run?3.2:.7));
  timbreMotion=smooth(timbreMotion,level*clamp(Math.max(section.timbreNovelty||0,section.structureNovelty||0,cue.texture*.76)),dt,1.3);
  harmony=smooth(harmony,level*clamp(.55*(section.harmonic??section.harmonicity??section.tonal??0)+.26*cue.harmonic+.34*chordTension),dt,2.5);
  anticipation=smooth(anticipation,gain*cue.anticipation,dt,.85);
  const hit=cue.major&&time-lastCue>1.8;if(hit)lastCue=time;
  // A broadband rise after a quieter phrase is different from an isolated percussion hit.
  const inputLevel=level*clamp(.50*d+.30*loud+.20*(bands[0]||0));
  if(reanchor)dropFast=dropSlow=inputLevel;else{dropFast=smooth(dropFast,inputLevel,dt,.18);dropSlow=smooth(dropSlow,inputLevel,dt,4.5);}
  const novelty=clamp((dropFast-dropSlow-.12)*3.3),impact=clamp(.55*novelty+.25*(onsets[0]||0)+.20*(onsets[1]||0));
  const structural=hit&&['drop','section','rise','layer-in','instrument-in'].includes(cue.major.type)&&cue.major.strength>.72;
  const drop=run&&listenAge>2.5&&time-dropAt>9&&((structural&&(novelty>.18||['rise','drop'].includes(cue.major.type)))||(novelty>.49&&impact>.42&&Math.max(onsets[0]||0,onsets[1]||0,onsets[2]||0)>=.25));
  if(drop){dropAt=time;dropStrength=clamp(Math.max(.65,impact,structural?cue.major.strength:0));dropAge=0;
   const choices=['geometry','optics','light','space'],weights=[1.1+.85*(profile.drum||0)+.7*(profile.mechanical||0),.65+.95*(profile.mechanical||0)+.55*(profile.tension||0),.55+.8*(profile.atmospheric||0)+.45*cue.harmonic,spatialReady?.85+.95*cue.anticipation+.40*novelty:0].map((v,i)=>v*(choices[i]===previousLane?.45:1));let pick=random()*weights.reduce((a,b)=>a+b,0);impactLane=choices[weights.findIndex(v=>(pick-=v)<0)]||'geometry';previousLane=impactLane;
  }else {dropAge+=dt;if(!run)dropStrength=0;}
  const impactEnvelope=run?dropStrength*ease(dropAge/.32)*(1-ease((dropAge-1.4)/5.5)):0;
  const pace=run&&!grid?.held&&grid?.confidence>.55?clamp(((grid.bpm||0)-100)/65):0;
  if(run&&(lastMode===-Infinity||hit&&time-lastMode>13||time-lastMode>55)){
   previous=mode;const preferences=[.45+bass+.65*(profile.drum||0),.45+voice+.48*(profile.atmospheric||0),.45+texture+.70*(profile.strings||0)+.38*(profile.synth||0),.45+.85*(profile.mechanical||0)+.55*(profile.tension||0)];
   const weights=preferences.map((v,i)=>v*(i===mode?.55:1));let r=random()*weights.reduce((a,b)=>a+b,0);mode=weights.findIndex(v=>(r-=v)<0);if(mode<0)mode=0;blend=0;lastMode=time;
  }blend=Math.min(1,blend+dt/7);
  const confidence=grid?.confidence||0;gridTrust=smooth(gridTrust,run?clamp((confidence-.46)/.29)*(grid?.held?.55:1):0,dt,confidence>.6?.40:.65);
  const gridValid=run&&!grid?.held&&confidence>=.46&&Number.isFinite(grid.phase)&&Number.isFinite(grid.period)&&grid.period>0;
  const pulse=gridValid?Math.exp(-clamp(grid.phase)*grid.period/.090)*gridTrust:0;
  beat=smooth(beat,level*pulse,dt,pulse>beat?.020:.105);
  accent=accent.map((v,i)=>{const a=run?clamp(onsets[i]||0):0;floor[i]=smooth(floor[i],a,dt,2.4);peak[i]=Math.max(.16,a,peak[i]*Math.exp(-dt/5));const hit=clamp((a-.70*floor[i]-.035)/Math.max(.16,peak[i]-.55*floor[i]));return smooth(v,level*hit,dt,hit*level>v?.018:[.14,.11,.085][i]);});
  // A fast attack and controlled release give strong bass transients a physical response.
  // Beat confidence can support, but never manufacture, a heavy impact in silence.
  const physical=run?level*clamp((.67*accent[0]+.23*beat+.10*accent[1])*(.55+.65*bass+.50*pace)):0;
  const bodyTarget=physical*(1-.34*clamp(accent[1]*accent[2]));
  pressure=smooth(pressure,bodyTarget,dt,bodyTarget>pressure?.085:.34+.14*pace);
  const w=k=>(k===mode?ease(blend):0)+(k===previous?1-ease(blend):0),lift=cue.lift*level,withdraw=cue.withdraw*gain;
  const downbeat=gridValid&&grid.meter>0&&grid.meterConfidence>=.55&&grid.beatInBar===1?beat:0;
  return {drop,impact:impactEnvelope,impactLane,impactGeometry:impactEnvelope*(impactLane==='geometry'?1:impactLane==='space'?0:.20),impactOptics:impactEnvelope*(impactLane==='optics'?1:impactLane==='space'?.12:.32),impactLight:impactEnvelope*(impactLane==='light'?1:.30),pressure,pace,energy,voice,bass,texture:clamp(texture+.28*timbreMotion),harmony,chordTension,timbreMotion,anticipation,accent:accent.slice(),beat,downbeat,gridTrust,role:names[mode],major:hit?cue.major:null,planned:cue.planned,lift,withdraw,harmonicCue:cue.harmonic*level,textureCue:cue.texture*level,
   space:clamp((accent[0]*.43+beat*.20+bass*.24+lift*.18)*(.65+.35*w(0))),
   color:clamp((accent[1]*.31+downbeat*.17+harmony*.28+energy*.13+cue.harmonic*level*.24)*(.72+.28*w(1))),
   light:clamp((accent[0]*.30+beat*.15+voice*.28+energy*.22+lift*.16)*(.70+.30*w(1))),
   strand:clamp((accent[2]*.49+beat*.10+texture*.32+cue.texture*level*.20)*(.70+.30*w(2))),
   register:clamp((accent[1]*.53+accent[2]*.18+texture*.13+beat*.10)*(.70+.30*w(3)))};
 }};
}
