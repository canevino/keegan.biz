/* Causal audio section tracker. Recurrence is acoustic similarity, not lyric/verse recognition. */
(()=>{
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const dist=(a,b)=>Math.sqrt(a.reduce((s,x,i)=>s+(x-b[i])**2,0)/a.length);
class SectionTracker{
 constructor(){this.reset();}
 reset(){this.time=0;this.serial=0;this.profiles=[];this.current=-1;this.fast=null;this.recent=null;this.anchor=null;this.quiet=0;this.loud=0;this.novel=0;this.since=0;this.state='waiting';this.tempo=0;this.tempoShift=0;this.lock=0;this.reason='waiting';this.energy=0;this.brightness=.5;this.density=0;}
 push({dt=.032,raw=[0,0,0],bands=[0,0,0],pulses=[0,0,0],groove={},active=true}){
  dt=clamp(dt,.005,.25);if(!active)return this.snapshot();this.time+=dt;this.since+=dt;
  const amp=Math.hypot(...raw),quiet=amp<.0018;this.quiet=quiet?this.quiet+dt:0;this.loud=quiet?0:this.loud+dt;
  const sum=raw.reduce((a,b)=>a+b,0)||1e-8, balance=raw.map(x=>x/sum), energy=clamp((Math.log10(Math.max(amp,1e-6))+3)/2.2);
  const vector=[...balance,energy,clamp(pulses.reduce((a,b)=>a+b,0)/1.8),clamp(bands.reduce((a,b)=>a+b,0)/3)];
  this.fast=this.fast?this.fast.map((v,i)=>v+(vector[i]-v)*(1-Math.exp(-dt/1.35))):vector.slice();
  this.recent=this.recent?this.recent.map((v,i)=>v+(vector[i]-v)*(1-Math.exp(-dt/.48))):vector.slice();this.energy=this.fast[3];this.brightness=this.fast[2]/Math.max(.06,this.fast[0]+this.fast[1]+this.fast[2]);this.density=this.fast[4];
  const confidence=groove.confidence||0;this.lock+=((confidence>.72&&groove.bpm>0?1:confidence<.48?0:this.lock)-this.lock)*(1-Math.exp(-dt/(confidence>.72?1.4:.65)));
  if(confidence>.72&&groove.bpm>0){if(!this.tempo)this.tempo=groove.bpm;const change=Math.abs(groove.bpm-this.tempo)/this.tempo;this.tempoShift=change>.13?this.tempoShift+dt:Math.max(0,this.tempoShift-dt);if(change<.09)this.tempo+=(groove.bpm-this.tempo)*dt*.12;}else this.tempoShift=0;
  if(this.quiet>1.8&&this.state!=='silence'){this.state='silence';this.reason='silence';this.serial++;this.since=0;this.lock=0;this.anchor=null;this.tempo=0;this.tempoShift=0;return this.snapshot();}
  if(quiet||this.state==='silence'&&this.loud<1.8)return this.snapshot();
  if(this.state==='waiting'||this.state==='silence'){if(this.loud>1.8)this.enter(this.state==='silence'?'sound returns':'first section');return this.snapshot();}
  const novelty=this.anchor?dist(this.fast,this.anchor):0;this.novel=novelty>.105?this.novel+dt:Math.max(0,this.novel-dt*.7);
  if(this.since>5.0&&(this.novel>1.45||this.tempoShift>1.5)){const reason=this.tempoShift>1.5?'tempo change':'texture change';if(reason==='tempo change')this.tempo=groove.bpm;this.tempoShift=0;this.enter(reason);}
  else if(this.anchor&&(novelty<.075||this.since<2.3)){this.anchor=this.anchor.map((v,i)=>v+(this.fast[i]-v)*dt*(this.since<2.3?.65:.025));const p=this.profiles[this.current];if(p)p.vector=p.vector.map((v,i)=>v+(this.fast[i]-v)*dt*(this.since<2.3?.45:.008));}
  return this.snapshot();
 }
 enter(reason){const vec=(this.recent||this.fast).slice();let best=-1,score=.105;for(let i=0;i<this.profiles.length;i++){if(i===this.current&&reason!=='sound returns')continue;const d=dist(vec,this.profiles[i].vector);if(d<score){best=i;score=d;}}
  const returning=best>=0;if(!returning){if(this.profiles.length>=32){this.profiles.shift();this.current--; }best=this.profiles.length;this.profiles.push({vector:vec.slice(),id:this.serial+1});}
  this.current=best;this.state=returning?'returning':'section';this.reason=returning?'matching earlier section':reason;this.serial++;this.since=0;this.novel=0;this.anchor=this.fast.slice();}
 snapshot(){return {serial:this.serial,id:this.profiles[this.current]?.id??0,state:this.state,reason:this.reason,age:this.since,energy:this.energy,brightness:this.brightness,density:this.density,lock:this.lock,silence:this.state==='silence',profiles:this.profiles.length};}
}
if(typeof module!=='undefined')module.exports=SectionTracker;else window.SplatSectionTracker=SectionTracker;
})();
