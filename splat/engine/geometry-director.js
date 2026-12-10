/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
import './geometry-kernel.js?v=84.7';
import {activeFace} from './face-library.js?v=84.7';
const {identity,warp}=globalThis.SplatGeometry;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);},mix=(a,b,t)=>a+(b-a)*t;
// FACE J landmarks in centered, normalized scan coordinates. Approximate masks, not mesh topology.
export const faceRegions=activeFace.regions;
export const deformationNames=['stretch X','stretch Y','stretch Z','compression','shear','twist','melt','local face','peel','tumble','growth'];
export const neutralGeometry=()=>({headMatrix:identity.slice(),roomMatrix:identity.slice(),headField:[0,0],roomField:[0,0],region:faceRegions[0].slice(),shift:[0,0,0,0],peel:0,headShape:0,roomShape:0,rotation:[0,0,0],growth:1,skin:.5,hair:.5,mode:'still',target:'both'});
export function createGeometryDirector(random=Math.random){let age=0,next=17,event=null,lastCue=-Infinity,serial=0,scope='both',lastScope=-1,skin=.5,hair=.5;
 const choose=(t,profile,story,headVisible,roomVisible)=>{const weights=[1,1,1,.9,.9,1+.7*(profile.mechanical||0),1+.7*(profile.atmospheric||0),headVisible?3.2:0,headVisible?2.2:0,headVisible?1.3:0,headVisible?1.4:0];let r=random()*weights.reduce((a,b)=>a+b,0),k=weights.findIndex(w=>(r-=w)<0);if(k<0)k=0;const target=k>=7?'head':headVisible&&roomVisible?(random()<.46?'head':random()<.72?'room':'both'):headVisible?'head':'room';return {start:t,length:12+random()*14,k,target,sign:random()<.5?-1:1,amount:.55+random()*.45,region:Math.floor(random()*faceRegions.length),axis:Math.floor(random()*3)};};
 return {reset(){age=0;next=17;event=null;lastCue=-Infinity;lastScope=-1;scope='both';},update(dt,{enabled=true,shape=0,manual=false,opening=false,changing=false,mixValues=[1,0,1,1],profile={},story={},cue=false,phaseIndex=0,motion=1,forced=null}={}){const g=neutralGeometry();if(!enabled){return g;}age+=clamp(dt,0,.2);const headVisible=mixValues[3]>.05,roomVisible=mixValues[1]>.05;
 // Scope only changes when the dissolution is nearly settled. No cumulative morph terms.
 if(phaseIndex!==lastScope&&(shape<.18||lastScope<0)){scope=headVisible&&roomVisible?['both','head','room'][Math.floor(random()*3)]:'both';lastScope=phaseIndex;}
 const h=manual||opening||!roomVisible||scope!=='room',r=manual||opening||!headVisible||scope!=='head';g.headShape=h?shape:Math.min(.045,shape);g.roomShape=r?shape:Math.min(.045,shape);
 if(opening||manual)return g;
 if(event&&age-event.start>=event.length){event=null;next=age+5+random()*15;}
 if(!event&&!changing&&motion>.02&&shape<.20&&(age>=next||(cue&&age>next-5&&age-lastCue>17))){event=choose(age,profile,story,headVisible,roomVisible);lastCue=age;serial++;}
 // A single bounded envelope drives the selected deformation. Transition suppression is continuous via layout fit.
 const e=forced?(forced.mode<0?null:{k:forced.mode,target:forced.target||'head',sign:1,amount:1,region:forced.region??2,axis:forced.axis??1}):event,u=forced?clamp(forced.progress):e?clamp((age-e.start)/e.length):0,en=e?Math.sin(Math.PI*u)**2*e.amount*clamp(motion)* (1-ease((shape-.12)/.35)):0;
 if(e){g.mode=deformationNames[e.k];g.target=e.target;for(const subject of ['head','room']){if(e.target!=='both'&&e.target!==subject)continue;const m=g[subject+'Matrix'],f=g[subject+'Field'];const a=en*(subject==='room'?.72:1);if(e.k<3)m[e.k*4]=1+.92*a;else if(e.k===3){m[e.axis*4]=1-.68*a;m[((e.axis+1)%3)*4]=1+.32*a;}else if(e.k===4){m[(e.axis*3+(e.axis+1)%3)]=e.sign*.55*a;}else if(e.k===5)f[0]=e.sign*a;else if(e.k===6){f[1]=a;m[8]=1-.20*a;}else if(e.k===7){g.region=faceRegions[e.region].slice();g.shift=[e.sign*.85,.46,-e.sign*.35,a];}else if(e.k===8)g.peel=a;else if(e.k===9){g.rotation[e.axis]=e.sign*(motion>=.65?2*Math.PI*ease(u):Math.PI*Math.sin(Math.PI*u)**2*clamp(motion)/.65);g.growth=1+.52*en;}else if(e.k===10)g.growth=1+.80*en;}}
 // Separate material envelopes: no dependence on a shared beat pulse.
 skin=mix(skin,clamp(.30+.40*(profile.tension||0)+.22*(story.harmony||0)+.14*Math.sin(age*.07)),1-Math.exp(-dt/4));hair=mix(hair,clamp(.25+.46*(profile.texture||0)+.22*(story.strand||0)+.14*Math.cos(age*.12)),1-Math.exp(-dt/3));g.skin=skin;g.hair=hair;g.growth*=1+.032*Math.sin(age*.31);
 return g;}};
}
// Conservative relative-scale fit, using robust scan dimensions. Growth is constrained to the available room envelope.
export function fitGeometry(g,values,pose){const v=values.slice(),composite=v[1]>.003&&v[3]>.003;
 const bound=(m,f)=>Math.max(1,Math.abs(m[0])+Math.abs(m[3])+Math.abs(m[6]),Math.abs(m[1])+Math.abs(m[4])+Math.abs(m[7]),Math.abs(m[2])+Math.abs(m[5])+Math.abs(m[8]))+.35*Math.abs(f[0])+.25*Math.abs(f[1]);
 const hb=bound(g.headMatrix,g.headField)+.32*g.shift[3]+.38*g.peel,rb=bound(g.roomMatrix,g.roomField);
 const headInRoom=v[2]<v[0];if(composite&&headInRoom){v[2]=Math.min(v[2]*g.growth,.25*v[0]/hb);pose.offset=pose.offset.map((x,i)=>clamp(x,-(.34-.08*i)*v[0],(.34-.08*i)*v[0]));}else if(composite){v[0]=Math.min(v[0],.17*v[2]/rb);v[2]*=g.growth;}else v[2]*=g.growth;
 return v;
}
export function transformGeometryPoint(local,g,head=true){return warp(...local,g[head?'headMatrix':'roomMatrix'],g[head?'headField':'roomField'],g.region,g.shift,head,false,0,[0,0,0]);}
