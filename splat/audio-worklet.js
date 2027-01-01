/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis.
 * Modified 2026-12-08 (V79). SPDX-License-Identifier: AGPL-3.0-only
 * See LICENSE.txt and source.html. No warranty. */
// Per-band energy, adaptive novelty, and a bounded tempo/beat tracker.
class BandFilter {
 constructor(f,high=false){const w=2*Math.PI*Math.min(f,sampleRate*.45)/sampleRate,c=Math.cos(w),a=Math.sin(w)/Math.sqrt(2),den=1+a;this.b0=(high?(1+c):(1-c))/2/den;this.b1=(high?-2:2)*this.b0;this.b2=this.b0;this.a1=-2*c/den;this.a2=(1-a)/den;this.reset();}
 run(x){const y=this.b0*x+this.z1;this.z1=this.b1*x-this.a1*y+this.z2;this.z2=this.b2*x-this.a2*y;return y;}
 reset(){this.z1=this.z2=0;}
}
// Analysis runs on the audio clock, independently of WebGL and frame rate.
class RhythmProcessor extends AudioWorkletProcessor {
 constructor(){super();this.banks=[];this.generation=0;this.epoch=0;this.captureEnabled=true;this.reset();this.port.onmessage=e=>{if(e.data==='reset'||e.data?.type==='reset'){this.generation=e.data?.generation??this.generation;this.epoch=e.data?.epoch??this.epoch;if(typeof e.data?.pcm==='boolean')this.captureEnabled=e.data.pcm;this.reset();}else if(e.data?.type==='recycle'&&e.data.generation===this.generation&&(e.data.epoch??0)===this.epoch&&e.data.pcm?.length===4096&&this.freePCM.length<3){this.freePCM.push(e.data.pcm);}};}
 makeBank(){return [[new BandFilter(165),new BandFilter(165)],[new BandFilter(175,true),new BandFilter(175,true),new BandFilter(2350),new BandFilter(2350)],[new BandFilter(2600,true),new BandFilter(2600,true),new BandFilter(11500)]];}
 reset(){this.freePCM=this.captureEnabled?Array.from({length:3},()=>new Float32Array(4096)):[];this.pcm=null;this.pcmAt=0;this.pcmStart=0;this.droppedPCM=0;this.banks=[];this.sum=[0,0,0];this.n=0;this.clock=0;this.floor=[.0006,.00035,.00018];this.avg=[.006,.003,.001];this.peak=[.018,.009,.003];this.prev=[0,0,0];this.flux=[0,0,0];this.deviation=[.025,.025,.025];this.level=[0,0,0];this.pulse=[0,0,0];this.last=[-100,-100,-100];this.lastStrength=[0,0,0];this.lastEvidence=[null,null,null];this.energyMean=0;this.energyPrevious=0;this.lastKick=-100;this.period=0;this.confidence=0;this.intervals=[];this.beatCount=0;this.beatOrigin=0;this.serial=0;this.quietFor=0;this.mismatch=0;this.packetId=0;this.lastPacket=-1;this.pendingHits=new Set();}
 tempo(){if(this.intervals.length<4)return;let best=0,bestScore=0;for(let p=.30;p<=.90;p+=.005){let score=0;for(const v of this.intervals){const m=Math.round(v/p);if(m<1||m>4)continue;const error=Math.abs(v-m*p)/p;score+=Math.exp(-error*error/.009)/(1+.65*(m-1));}if(score>bestScore){bestScore=score;best=p;}}this.confidence=Math.min(1,bestScore/this.intervals.length);if(this.confidence>.56)this.period=this.period&&Math.abs(best-this.period)<.12?this.period*.88+best*.12:best;}
 capturePCM(channels,n){if(!this.pcm){this.pcm=this.freePCM.pop()||null;this.pcmAt=0;this.pcmStart=currentTime;if(!this.pcm){this.droppedPCM+=n;return;}}let j=0;while(j<n&&this.pcm){const end=Math.min(n,j+this.pcm.length-this.pcmAt);for(;j<end;j++){let v=0;for(let c=0;c<channels.length;c++)v+=channels[c][j];this.pcm[this.pcmAt++]=v/channels.length;}if(this.pcmAt===this.pcm.length){const pcm=this.pcm;this.port.postMessage({type:"pcm",generation:this.generation,epoch:this.epoch,pcm,start:this.pcmStart,rate:sampleRate,dropped:this.droppedPCM},[pcm.buffer]);this.pcm=this.freePCM.pop()||null;this.pcmAt=0;this.pcmStart=currentTime+j/sampleRate;}}if(j<n)this.droppedPCM+=n;}
 process(inputs){const channels=inputs[0];if(!channels?.length)return true;const n=channels[0].length;if(this.captureEnabled)this.capturePCM(channels,n);while(this.banks.length<channels.length)this.banks.push(this.makeBank());for(let c=0;c<channels.length;c++){const bank=this.banks[c],ch=channels[c];for(let j=0;j<n;j++){for(let i=0;i<3;i++){let y=ch[j];for(const f of bank[i])y=f.run(y);this.sum[i]+=y*y/channels.length;}}}this.n+=n;if(this.n<sampleRate*.009)return true;
 const dt=this.n/sampleRate;this.clock+=dt;const rms=this.sum.map(x=>Math.sqrt(x/this.n));const hits=[];const dominant=Math.max(...rms);const total=Math.hypot(...rms),broadRise=total>=Math.max(.005,this.energyMean*1.6)&&total-this.energyPrevious>=Math.max(.002,this.energyMean*.13);const signal=Math.max(0,Math.min(1,(dominant-.00065)/.0045));this.quietFor=dominant<.0014?this.quietFor+dt:0;if(this.quietFor>1.6){this.intervals=[];this.period=0;this.confidence=0;this.lastKick=-100;this.beatOrigin=this.clock;this.mismatch=0;}
 for(let i=0;i<3;i++){
  const amp=rms[i],floor=this.floor[i],avg=this.avg[i];this.peak[i]=Math.max(amp,this.peak[i]*Math.exp(-dt/2.8),floor*6);
  const raw=Math.min(1,Math.pow(amp/this.peak[i],.90))*Math.min(1,amp/(floor*4))*signal;this.level[i]+=(raw-this.level[i])*(1-Math.exp(-dt/(raw>this.level[i]?[.027,.023,.017][i]:[.36,.24,.16][i])));
  const novelty=Math.max(0,Math.log1p(amp/floor)-Math.log1p(this.prev[i]/floor));const threshold=this.flux[i]+Math.max([.085,.10,.11][i],1.55*this.deviation[i]);
  const lowLeak=i===1&&rms[0]>amp*1.55&&this.clock-this.last[0]<.085;const onset=!lowLeak&&signal>.10&&amp>Math.max(floor*2.5,avg*.88,dominant*[.20,.20,.18][i])&&novelty>threshold&&amp-this.prev[i]>Math.max(floor*.35,avg*.055);
  this.pulse[i]*=Math.exp(-dt/[.15,.105,.065][i]);
  // A kick can cross the novelty threshold at the very end of a block.
  // Let the next block confirm it without counting a second onset.
  const stamp=currentTime+n/sampleRate-dt*.5,ageSinceOnset=this.clock-this.last[i];
  const confirmed=onset&&(amp>=Math.max([.0025,.002,.0015][i],floor*5)&&amp>=avg*1.45&&amp-this.prev[i]>=Math.max(.001,avg*.20)&&
    (broadRise||(amp>=dominant*.55&&amp>=avg*1.85&&amp-this.prev[i]>=Math.max(.002,avg*.4))||
      (i===0&&amp>=dominant*.38&&novelty>threshold*1.6&&amp-this.prev[i]>=Math.max(.004,avg*.55))));
  if(confirmed&&ageSinceOnset<=dt*1.1&&stamp-(this.lastEvidence[i]?.t??-Infinity)>.05)
   this.lastEvidence[i]={t:stamp,strength:this.lastStrength[i]};
  if(this.clock>.05&&onset&&this.clock-this.last[i]>[.145,.085,.055][i]){this.last[i]=this.clock;this.lastStrength[i]=Math.min(1,.46+novelty*.29+Math.min(.16,amp/this.peak[i]*.16));this.pulse[i]=this.lastStrength[i];if(confirmed)this.lastEvidence[i]={t:stamp,strength:this.lastStrength[i]};hits.push(i);this.serial++;
   if(i===0){const gap=this.clock-this.lastKick;if(gap>.25&&gap<2.1){if(this.period){const ratio=gap/this.period,err=Math.abs(ratio-Math.round(ratio));this.mismatch=err>.20?this.mismatch+1:Math.max(0,this.mismatch-1);if(this.mismatch>=3){this.intervals=this.intervals.slice(-2);this.period=0;this.confidence=0;this.mismatch=0;}}this.intervals.push(gap);if(this.intervals.length>18)this.intervals.shift();this.tempo();}if(!this.period||this.confidence<.56){this.beatCount++;this.beatOrigin=this.clock;}else if(this.clock-this.beatOrigin>this.period*.55){const steps=Math.max(1,Math.round((this.clock-this.beatOrigin)/this.period));this.beatCount+=steps;this.beatOrigin+=steps*this.period;this.beatOrigin+=(this.clock-this.beatOrigin)*.32;}this.lastKick=this.clock;}
  }
  const d=novelty-this.flux[i];this.flux[i]+=d*(1-Math.exp(-dt/.65));this.deviation[i]+=(Math.abs(d)-this.deviation[i])*(1-Math.exp(-dt/.85));this.avg[i]+=(amp-avg)*(1-Math.exp(-dt/.55));this.prev[i]=amp;
 }
 this.energyMean+=(total-this.energyMean)*(1-Math.exp(-dt/.10));this.energyPrevious=total;
 const age=this.clock-this.lastKick,confidence=this.confidence*Math.max(0,Math.min(1,(2.4-age)/1.2));const virtual=confidence>.56&&this.period>0?Math.max(0,Math.floor((this.clock-this.beatOrigin)/this.period)):0;
 for(const hit of hits)this.pendingHits.add(hit);
 if(this.clock-this.lastPacket>=.025){this.lastPacket=this.clock;this.port.postMessage({packetId:++this.packetId,generation:this.generation,epoch:this.epoch,rms:rms.slice(),level:this.level.slice(),pulse:this.pulse.slice(),hits:[...this.pendingHits],serial:this.serial,strength:this.lastStrength.slice(),evidence:this.lastEvidence.slice(),ages:this.last.map(v=>this.clock-v),clock:this.clock,period:this.period,confidence,beatCount:this.beatCount+virtual,sinceKick:confidence>.56&&this.period?Math.max(0,this.clock-this.beatOrigin-virtual*this.period):age,analysisWindow:dt,audioTime:typeof currentTime==='number'?currentTime+n/sampleRate:null});this.pendingHits.clear();}this.sum.fill(0);this.n=0;return true;
 }
}
registerProcessor('splat-rhythm',RhythmProcessor);
