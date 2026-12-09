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
class SpectralOnsets {
 constructor(){this.N=2048;this.hop=512;this.ring=new Float32Array(this.N);this.re=new Float64Array(this.N);this.im=new Float64Array(this.N);this.prev=new Float64Array(this.N/2);this.win=Float64Array.from({length:this.N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(this.N-1)));this.rev=Uint16Array.from({length:this.N},(_,i)=>{let v=0;for(let k=0;k<11;k++){v=(v<<1)|(i&1);i>>=1;}return v;});this.cos=Float64Array.from({length:this.N/2},(_,i)=>Math.cos(-2*Math.PI*i/this.N));this.sin=Float64Array.from({length:this.N/2},(_,i)=>Math.sin(-2*Math.PI*i/this.N));this.pos=0;this.count=0;this.rows=[];}
 push(channels,base){for(let j=0;j<channels[0].length;j++){let v=0;for(const ch of channels)v+=ch[j]/channels.length;this.ring[this.pos]=v;this.pos=(this.pos+1)%this.N;this.count++;if(this.count>=this.N&&this.count%this.hop===0)this.measure(base+(j+1-this.N/2)/sampleRate);}}
 measure(t){const N=this.N,re=this.re,im=this.im;for(let i=0;i<N;i++){re[this.rev[i]]=this.ring[(this.pos+i)%N]*this.win[i];im[this.rev[i]]=0;}for(let len=2;len<=N;len*=2){let half=len/2,step=N/len;for(let i=0;i<N;i+=len)for(let j=0;j<half;j++){let k=i+j,l=k+half,c=this.cos[j*step],s=this.sin[j*step],r=c*re[l]-s*im[l],v=s*re[l]+c*im[l];re[l]=re[k]-r;im[l]=im[k]-v;re[k]+=r;im[k]+=v;}}
 const flux=[0,0,0],counts=[0,0,0],power=Array(8).fill(0);for(let i=2;i<N/2&&i*sampleRate/N<15000;i++){let hz=i*sampleRate/N,m=Math.hypot(re[i],im[i])*4/N,x=Math.log1p(m*350),band=hz<220?0:hz<2200?1:2;flux[band]+=Math.max(0,x-this.prev[i]);counts[band]++;power[Math.max(0,Math.min(7,Math.floor(Math.log2(hz/55))))]+=m*m;this.prev[i]=x;}
 const f=flux.map((x,i)=>x/Math.max(1,counts[i]));this.rows.push({t,onset:.48*f[0]+.34*f[1]+.18*f[2],low:f[0],mid:f[1],high:f[2],power});}
 drain(){const r=this.rows;this.rows=[];return r;}
}
class RhythmProcessor extends AudioWorkletProcessor {
 constructor(){super();this.banks=[];this.generation=0;this.reset();this.port.onmessage=e=>{if(e.data==='reset'||e.data?.type==='reset'){this.generation=e.data?.generation??this.generation;this.reset();}};}
 makeBank(){return [[new BandFilter(165),new BandFilter(165)],[new BandFilter(175,true),new BandFilter(175,true),new BandFilter(2350),new BandFilter(2350)],[new BandFilter(2600,true),new BandFilter(2600,true),new BandFilter(11500)]];}
 reset(){this.spectral=new SpectralOnsets();this.banks=[];this.sum=[0,0,0];this.n=0;this.clock=0;this.floor=[.0006,.00035,.00018];this.avg=[.006,.003,.001];this.peak=[.018,.009,.003];this.prev=[0,0,0];this.flux=[0,0,0];this.deviation=[.025,.025,.025];this.level=[0,0,0];this.pulse=[0,0,0];this.last=[-100,-100,-100];this.lastStrength=[0,0,0];this.lastKick=-100;this.period=0;this.confidence=0;this.intervals=[];this.beatCount=0;this.beatOrigin=0;this.serial=0;this.quietFor=0;this.mismatch=0;this.packetId=0;this.lastPacket=-1;this.pendingHits=new Set();}
 tempo(){if(this.intervals.length<4)return;let best=0,bestScore=0;for(let p=.30;p<=.90;p+=.005){let score=0;for(const v of this.intervals){const m=Math.round(v/p);if(m<1||m>4)continue;const error=Math.abs(v-m*p)/p;score+=Math.exp(-error*error/.009)/(1+.65*(m-1));}if(score>bestScore){bestScore=score;best=p;}}this.confidence=Math.min(1,bestScore/this.intervals.length);if(this.confidence>.56)this.period=this.period&&Math.abs(best-this.period)<.12?this.period*.88+best*.12:best;}
 process(inputs){const channels=inputs[0];if(!channels?.length)return true;const n=channels[0].length;this.spectral.push(channels,currentTime);while(this.banks.length<channels.length)this.banks.push(this.makeBank());for(let c=0;c<channels.length;c++){const bank=this.banks[c],ch=channels[c];for(let j=0;j<n;j++){for(let i=0;i<3;i++){let y=ch[j];for(const f of bank[i])y=f.run(y);this.sum[i]+=y*y/channels.length;}}}this.n+=n;if(this.n<sampleRate*.009)return true;
 const dt=this.n/sampleRate;this.clock+=dt;const rms=this.sum.map(x=>Math.sqrt(x/this.n));const hits=[];const dominant=Math.max(...rms);const signal=Math.max(0,Math.min(1,(dominant-.00065)/.0045));this.quietFor=dominant<.0014?this.quietFor+dt:0;if(this.quietFor>1.6){this.intervals=[];this.period=0;this.confidence=0;this.lastKick=-100;this.beatOrigin=this.clock;this.mismatch=0;}
 for(let i=0;i<3;i++){
  const amp=rms[i],floor=this.floor[i],avg=this.avg[i];this.peak[i]=Math.max(amp,this.peak[i]*Math.exp(-dt/2.8),floor*6);
  const raw=Math.min(1,Math.pow(amp/this.peak[i],.90))*Math.min(1,amp/(floor*4))*signal;this.level[i]+=(raw-this.level[i])*(1-Math.exp(-dt/(raw>this.level[i]?[.027,.023,.017][i]:[.36,.24,.16][i])));
  const novelty=Math.max(0,Math.log1p(amp/floor)-Math.log1p(this.prev[i]/floor));const threshold=this.flux[i]+Math.max([.085,.10,.11][i],1.55*this.deviation[i]);
  const lowLeak=i===1&&rms[0]>amp*1.55&&this.clock-this.last[0]<.085;const onset=!lowLeak&&signal>.10&&amp>Math.max(floor*2.5,avg*.88,dominant*[.20,.20,.18][i])&&novelty>threshold&&amp-this.prev[i]>Math.max(floor*.35,avg*.055);
  this.pulse[i]*=Math.exp(-dt/[.15,.105,.065][i]);
  if(this.clock>.05&&onset&&this.clock-this.last[i]>[.145,.085,.055][i]){this.last[i]=this.clock;this.lastStrength[i]=Math.min(1,.46+novelty*.29+Math.min(.16,amp/this.peak[i]*.16));this.pulse[i]=this.lastStrength[i];hits.push(i);this.serial++;
   if(i===0){const gap=this.clock-this.lastKick;if(gap>.25&&gap<2.1){if(this.period){const ratio=gap/this.period,err=Math.abs(ratio-Math.round(ratio));this.mismatch=err>.20?this.mismatch+1:Math.max(0,this.mismatch-1);if(this.mismatch>=3){this.intervals=this.intervals.slice(-2);this.period=0;this.confidence=0;this.mismatch=0;}}this.intervals.push(gap);if(this.intervals.length>18)this.intervals.shift();this.tempo();}if(!this.period||this.confidence<.56){this.beatCount++;this.beatOrigin=this.clock;}else if(this.clock-this.beatOrigin>this.period*.55){const steps=Math.max(1,Math.round((this.clock-this.beatOrigin)/this.period));this.beatCount+=steps;this.beatOrigin+=steps*this.period;this.beatOrigin+=(this.clock-this.beatOrigin)*.32;}this.lastKick=this.clock;}
  }
  const d=novelty-this.flux[i];this.flux[i]+=d*(1-Math.exp(-dt/.65));this.deviation[i]+=(Math.abs(d)-this.deviation[i])*(1-Math.exp(-dt/.85));this.avg[i]+=(amp-avg)*(1-Math.exp(-dt/.55));this.prev[i]=amp;
 }
 const age=this.clock-this.lastKick,confidence=this.confidence*Math.max(0,Math.min(1,(2.4-age)/1.2));const virtual=confidence>.56&&this.period>0?Math.max(0,Math.floor((this.clock-this.beatOrigin)/this.period)):0;
 for(const hit of hits)this.pendingHits.add(hit);
 if(this.clock-this.lastPacket>=.025){this.lastPacket=this.clock;this.port.postMessage({spectralRows:this.spectral.drain(),packetId:++this.packetId,generation:this.generation,rms:rms.slice(),level:this.level.slice(),pulse:this.pulse.slice(),hits:[...this.pendingHits],serial:this.serial,strength:this.lastStrength.slice(),ages:this.last.map(v=>this.clock-v),clock:this.clock,period:this.period,confidence,beatCount:this.beatCount+virtual,sinceKick:confidence>.56&&this.period?Math.max(0,this.clock-this.beatOrigin-virtual*this.period):age,analysisWindow:dt,audioTime:typeof currentTime==='number'?currentTime+n/sampleRate:null});this.pendingHits.clear();}this.sum.fill(0);this.n=0;return true;
 }
}
registerProcessor('splat-rhythm',RhythmProcessor);
