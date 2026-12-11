/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
import './geometry-kernel.js?v=84.30';
import {activeFace} from './face-library.js?v=84.10';
const {identity,warp}=globalThis.SplatGeometry;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);},mix=(a,b,t)=>a+(b-a)*t;
// FACE J landmarks in centered, normalized scan coordinates. Approximate masks, not mesh topology.
export const faceRegions=activeFace.regions;
export const deformationNames=['stretch X','stretch Y','stretch Z','compression','shear','twist','melt','local face','peel','tumble','growth','elastic squeeze','torsional fold'];
export const neutralGeometry=()=>({headMatrix:identity.slice(),roomMatrix:identity.slice(),headField:[0,0],roomField:[0,0],region:faceRegions[0].slice(),shift:[0,0,0,0],peelStyle:0,peel:0,peelFade:0,headShape:0,roomShape:0,rotation:[0,0,0],growth:1,skin:.5,hair:.5,mode:'still',target:'both'});
export function createGeometryDirector(random=Math.random){let age=0,next=4,event=null,lastCue=-Infinity,serial=0,previousMode=-1,scope='both',lastScope=-1,skin=.5,hair=.5,pressureSmooth=0,impactSmooth=0,headScope=1,roomScope=1,settle=0;
 const choose=(t,profile,story,headVisible,roomVisible)=>{const weights=[1,1,1,.9,.9,1+.7*(profile.mechanical||0),1+.7*(profile.atmospheric||0),headVisible?3.2:0,headVisible?2.2:0,headVisible?1.3:0,headVisible?1.4:0,1.0+.65*(story.pace||0),.85+.65*(profile.mechanical||0)];for(let i=0;i<weights.length;i++)weights[i]*=(i===previousMode?.30:1)*(i<=6||i>=11?1+.75*(story.pace||0)+1.5*(story.impact||0):1);let r=random()*weights.reduce((a,b)=>a+b,0),k=weights.findIndex(w=>(r-=w)<0);if(k<0)k=0;previousMode=k;const target=k>=7&&k<=10?'head':headVisible&&roomVisible?(random()<.46?'head':random()<.72?'room':'both'):headVisible?'head':'room';const fullPeel=k===8&&random()<.42,vanishPeel=fullPeel&&random()<.52;return {start:t,length:(10+random()*16)/(1+.48*(story.pace||0))+(vanishPeel?8:0),k,target,sign:random()<.5?-1:1,amount:Math.min(1.18,.55+random()*.45+.20*(story.pace||0)+.28*(story.impact||0)),region:[0,1,2,3,6,7,8][Math.floor(random()*7)],axis:Math.floor(random()*3),compressAll:random()<.40,fullPeel,vanishPeel};};
 return {reset(){age=0;next=4;event=null;lastCue=-Infinity;previousMode=-1;lastScope=-1;scope='both';headScope=roomScope=1;pressureSmooth=impactSmooth=0;settle=0;},update(dt,{enabled=true,shape=0,manual=false,opening=false,changing=false,mixValues=[1,0,1,1],profile={},story={},cue=false,phaseIndex=0,motion=1,forced=null}={}){const g=neutralGeometry();if(!enabled){return g;}age+=clamp(dt,0,.2);const headVisible=mixValues[3]>.05,roomVisible=mixValues[1]>.05;
 // Scope only changes when the dissolution is nearly settled. No cumulative morph terms.
 if(phaseIndex!==lastScope&&(shape<.18||lastScope<0)){scope=headVisible&&roomVisible?['both','head','room'][Math.floor(random()*3)]:'both';lastScope=phaseIndex;}
 const h=manual||opening||!roomVisible||scope!=='room',r=manual||opening||!headVisible||scope!=='head';if(opening||manual||forced){headScope=h?1:0;roomScope=r?1:0;}else{const follow=1-Math.exp(-dt/3.2);headScope=mix(headScope,h?1:0,follow);roomScope=mix(roomScope,r?1:0,follow);}g.headShape=mix(Math.min(.045,shape),shape,headScope);g.roomShape=mix(Math.min(.045,shape),shape,roomScope);
 if(opening||manual){settle=0;return g;}settle=Math.min(1,settle+dt/5);
 if(event&&age-event.start>=event.length){event=null;next=age+2+random()*8;}
 if(!forced&&!event&&!changing&&motion>.02&&shape<.20&&(age>=next||(cue&&age>next-5&&age-lastCue>11||story.drop&&age-lastCue>6))){event=choose(age,profile,story,headVisible,roomVisible);lastCue=age;serial++;}
 // A single bounded envelope drives the selected deformation. Transition suppression is continuous via layout fit.
 g.peelStyle=forced?.peelStyle||0;
 const e=forced?(forced.mode<0?null:{k:forced.mode,target:forced.target||'head',sign:forced.sign??1,amount:1,region:forced.region??2,axis:forced.axis??1,compressAll:forced.compressAll??false,fullPeel:forced.fullPeel??false,vanishPeel:forced.vanishPeel??false}):event,u=forced?clamp(forced.progress):e?clamp((age-e.start)/e.length):0,en=e?Math.sin(Math.PI*u)**2*e.amount*(forced?1:clamp(motion))* (1-ease((shape-.12)/.35)):0;
 if(e){g.mode=deformationNames[e.k];g.target=e.target;for(const subject of ['head','room']){if(e.target!=='both'&&e.target!==subject)continue;const m=g[subject+'Matrix'],f=g[subject+'Field'];const a=en*(subject==='room'?.86:1);if(e.k<3)m[e.k*4]=1+2.1*a;else if(e.k===3){if(e.compressAll){m[0]=1-.76*a;m[4]=1-.76*a;m[8]=1-.76*a;}else{m[e.axis*4]=1-.88*a;m[((e.axis+1)%3)*4]=1+.52*a;m[((e.axis+2)%3)*4]=1+.30*a;}}else if(e.k===4){m[(e.axis*3+(e.axis+1)%3)]=e.sign*1.05*a;m[6+(e.axis%2)]=e.sign*.22*a;}else if(e.k===5)f[0]=e.sign*2.05*a;else if(e.k===6){f[1]=a*1.25;m[8]=1-.42*a;}else if(e.k===7){g.region=faceRegions[e.region].slice();g.region[3]*=1.35;g.shift=e.sign<0?[-.70,-.62,-.70,a]:[1.65,1.25,1.85,a];}else if(e.k===8){const hold=ease(u/.38)*ease((1-u)/(e.vanishPeel?.18:.27));g.peel=e.fullPeel?2*hold*(forced?1:ease(motion/.65))*(1-ease((shape-.12)/.35)):Math.min(1.12,.94*a);g.peelFade=e.vanishPeel?ease((u-.42)/.20):0;}else if(e.k===9){g.rotation[e.axis]=e.sign*(motion>=.65?2*Math.PI*ease(u):Math.PI*Math.sin(Math.PI*u)**2*clamp(motion)/.65);g.growth=1+.52*en;}else if(e.k===10)g.growth=1+.80*en;else if(e.k===11){const a0=e.axis,a1=(a0+1)%3,a2=(a0+2)%3,compression=Math.min(.78,.69*a);m[a0*4]=1-compression;m[a1*4]=1+.75*a;m[a2*4]=1+.38*a;m[a1*3+a0]=e.sign*.30*a*Math.sin(Math.PI*u);f[0]=e.sign*.40*a;}else if(e.k===12){f[0]=e.sign*1.75*a;m[0]=1+.46*a;m[4]=1-.36*Math.min(1.5,a);m[8]=1+.32*a;m[6]=e.sign*.44*a;m[1]=e.sign*.27*a;}}}
 if(e?.k===6&&e.target!=='both'&&headVisible&&roomVisible){const moving=e.target+'Shape',still=(e.target==='head'?'room':'head')+'Shape';g[moving]=Math.max(g[moving],.15*en);g[still]=mix(g[still],Math.min(.006,g[still]),ease(en));}
 // Physical impact is applied to the actual shared shader/sorter transform. Keep positive
 // scales, attenuate under a peel or complex deformation, and never touch guided passages.
 if((!forced||forced.musical)&&!changing&&motion>.02&&shape<.30&&g.peel<.10){
  pressureSmooth=mix(pressureSmooth,clamp(story.pressure||0),1-Math.exp(-dt/.18));impactSmooth=mix(impactSmooth,clamp(story.impactGeometry||0),1-Math.exp(-dt/.25));const pressure=pressureSmooth,impact=impactSmooth,weight=(e?.k===9?.25:e?.k===7?.45:e?.k===6?.50:e?.k===8?0:.85);
  const amount=clamp((.13*pressure+.36*impact)*motion*weight*ease(settle),0,.36);
  for(const subject of ['head','room']){if(subject==='head'&&!headVisible||subject==='room'&&!roomVisible)continue;const m=g[subject+'Matrix'],a=amount*(subject==='room'?.60:1);for(let j=0;j<9;j++)m[j]*=j%3===2?1-a:1+.34*a;}
 }
 // Separate material envelopes: no dependence on a shared beat pulse.
 skin=mix(skin,clamp(.22+.46*(profile.tension||0)+.29*(story.harmony||0)),1-Math.exp(-dt/4));hair=mix(hair,clamp(.18+.54*(profile.texture||0)+.25*(story.strand||0)),1-Math.exp(-dt/3));g.skin=skin;g.hair=hair;g.growth*=1+.032*Math.sin(age*.31)*ease(settle);
 return g;}};
}
// Conservative relative-scale fit, using robust scan dimensions. Growth is constrained to the available room envelope.
export function fitGeometry(g,values,pose){const v=values.slice(),composite=v[1]>.003&&v[3]>.003;
 const bound=(m,f)=>Math.max(1,Math.abs(m[0])+Math.abs(m[3])+Math.abs(m[6]),Math.abs(m[1])+Math.abs(m[4])+Math.abs(m[7]),Math.abs(m[2])+Math.abs(m[5])+Math.abs(m[8]))+.65*Math.abs(f[0])+.55*Math.abs(f[1]);
 const hb=bound(g.headMatrix,g.headField)+.50*g.shift[3]+.16*g.peel,rb=bound(g.roomMatrix,g.roomField);
 const headInRoom=v[2]<v[0];if(composite&&headInRoom){v[2]=Math.min(v[2]*g.growth,.25*v[0]/hb);pose.offset=pose.offset.map((x,i)=>clamp(x,-(.34-.08*i)*v[0],(.34-.08*i)*v[0]));}else if(composite){v[0]=Math.min(v[0],.17*v[2]/rb);v[2]*=g.growth;}else v[2]*=g.growth;
 return v;
}
export function transformGeometryPoint(local,g,head=true){return warp(...local,g[head?'headMatrix':'roomMatrix'],g[head?'headField':'roomField'],g.region,g.shift,head,false,0,[0,0,0]);}

// Independent, phrase-scale material lanes. Roles change only at a cue or a long expiry.
// Palette colors remain drawn from the existing 348 combinations.
export function createMaterialDirector(random=Math.random){
 const neutral=()=>({head:[.48,.52,.55,0],room:[.52,.55,.50,0],lamp:[-.8,-1,.75],headRole:0,roomRole:0});
 let v=neutral(),age=0,at=-100,style=null;
 const pick=()=>Math.min(2,Math.floor(random()*3));
 function choose(){return {headRole:pick(),roomRole:pick(),head:.30+.64*random(),room:.24+.72*random(),light:.25+.75*random(),roomLight:.30+.70*random(),contrast:.25+.70*random(),lamp:[(random()<.5?-1:1)*(.55+random()*1.1),-.95-random()*.65,-.32+random()*1.75]};}
 return {reset(){v=neutral();age=0;at=-100;style=null;},update(dt,{profile={},story={},intent={},cue=false,enabled=true,opening=false,locked=false,forced=null}={}){dt=clamp(dt,0,.2);age+=dt;if(!style||(!locked&&!opening&&((cue&&age-at>13)||age-at>46))){style=choose();at=age;}
 const n=neutral(),p=profile,m=story,i=intent;
 let h=[clamp(.20+.40*style.head+.32*(m.harmony||0)+.12*(i.skin||0)),clamp(.20+.47*style.light+.32*(m.voice||0)),clamp(.18+.47*style.contrast+.32*(p.tension||0)),style.headRole/2];
 let r=[clamp(.16+.48*style.room+.32*(m.texture||0)),clamp(.13+.52*style.roomLight+.32*(m.energy||0)),clamp(.18+.50*(i.room||0)+.30*(m.space||0)),style.roomRole/2];
 let lamp=style.lamp;if(!enabled||opening){h=n.head;r=n.room;lamp=n.lamp;}
 if(forced==='head'){h=[.94,.76,.67,1];r=n.room;lamp=[.9,-1.2,.65];}else if(forced==='room'){h=n.head;r=[.92,.90,.85,1];lamp=n.lamp;}else if(forced==='lights'){h=n.head;r=[.36,.96,.64,.5];lamp=n.lamp;}
 const a=1-Math.exp(-dt/4.5),b=1-Math.exp(-dt/7.5);v.head=v.head.map((x,j)=>mix(x,h[j],j===3?b:a));v.room=v.room.map((x,j)=>mix(x,r[j],j===3?b:a));v.lamp=v.lamp.map((x,j)=>mix(x,lamp[j],b));return {head:v.head.slice(),room:v.room.slice(),lamp:v.lamp.slice()};}};
}

// Captured V33 clear volume above the central furniture. Deliberate emergence and
// abstract / nested scenes bypass this constraint; it is not a general collision solver.
export const portraitClearance={min:[-1.25,-1.05,1.05],max:[-.05,-.10,1.95]};
function portraitRadius(g){const m=g.headMatrix,f=g.headField;const row=Math.max(...[0,1,2].map(i=>Math.abs(m[i])+Math.abs(m[i+3])+Math.abs(m[i+6]))),col=Math.max(...[0,1,2].map(i=>Math.abs(m[i*3])+Math.abs(m[i*3+1])+Math.abs(m[i*3+2])));return Math.max(1,Math.sqrt(row*col))*(1.53+1.30*Math.abs(f[1])+1.0*g.shift[3]+3.0*g.peel);}
export function constrainPortrait(g,values,pose){
 const c=[-.65,-.55,1.45],v=values.slice(),{min,max}=portraitClearance;
 const bound=portraitRadius(g);
 const scale=Math.min(v[2],.38/bound);v[2]=scale;const radius=bound*scale;
 pose.offset=pose.offset.map((x,i)=>clamp(x,min[i]+radius-c[i],max[i]-radius-c[i]));return v;
}
export function constrainPortraitCopies(slots,pose,scale,g){
 const c=[-.65,-.55,1.45],{min,max}=portraitClearance,m=g.headMatrix;
 const bound=portraitRadius(g);
 return slots.map(s=>{const radius=bound*scale*s.scale*Math.max(1,s.stretchX,s.stretchZ),pos=c.map((x,i)=>x+pose.offset[i]+s.offset[i]),clear=Math.min(...pos.map((x,i)=>Math.min(x-min[i],max[i]-x)))-radius;return {...s,opacity:s.opacity*ease(clear/.12)};});
}
