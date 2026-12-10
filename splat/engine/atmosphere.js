/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Independent material channels, blended as one composition. No additional render passes.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(x)?x:a));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
// fire, ice, radiance, liminal, cold wave, warm wave, growth, ash.
export const atmospheres=[
 {id:'inferno',name:'Inferno',material:[1,0,0,.12,0,0,0,.22],colors:[[174,25,10],[247,106,21],[255,221,153]],dark:.88,white:0,filament:.46,shape:.13,fx:[[9,.3],[29,.43],[36,.45],[19,.23]],pace:.83},
 {id:'ash',name:'Ash and embers',material:[.36,0,0,.15,0,0,0,1],colors:[[53,28,26],[122,73,49],[220,142,83]],dark:.92,white:0,filament:.35,shape:.18,fx:[[28,.28],[17,.24],[30,.3]],pace:.66},
 {id:'glacial',name:'Glacial fragments',material:[0,1,0,.18,.12,0,0,0],colors:[[32,67,98],[123,192,212],[232,246,249]],dark:.70,white:0,filament:.12,shape:.08,fx:[[22,.42],[30,.32],[41,.22]],pace:.60},
 {id:'celestial',name:'Celestial',material:[0,0,1,0,0,.12,0,0],colors:[[177,182,205],[231,219,183],[253,249,237]],dark:.25,white:1,filament:.42,shape:.06,fx:[[29,.42],[42,.15],[9,.16]],pace:.55},
 {id:'liminal',name:'Liminal',material:[0,.12,0,1,0,0,0,.15],colors:[[51,61,61],[116,126,114],[204,206,185]],dark:.85,white:0,filament:.06,shape:.02,fx:[[16,.28],[24,.19],[32,.22]],pace:.50},
 {id:'undertow',name:'Cold undertow',material:[0,.15,0,.10,1,0,0,0],colors:[[13,37,53],[37,98,113],[142,190,192]],dark:.88,white:0,filament:.36,shape:.08,fx:[[9,.36],[12,.19],[36,.24]],pace:.65},
 {id:'tide',name:'Warm tide',material:[0,0,.18,0,0,1,0,0],colors:[[113,74,55],[199,143,93],[234,208,164]],dark:.45,white:0,filament:.30,shape:.04,fx:[[9,.29],[42,.17],[29,.18]],pace:.68},
 {id:'overgrowth',name:'Overgrowth',material:[0,0,0,.15,0,0,1,0],colors:[[31,46,29],[87,111,56],[188,181,114]],dark:.75,white:0,filament:.78,shape:.08,fx:[[30,.24],[15,.23],[36,.23]],pace:.60}
];
const a=atmospheres;const lightStyles=[[.85,.20,.12,.62],[.32,.18,.13,.30],[.14,.70,.85,.52],[.72,.70,.62,.85],[.18,.24,.44,.20],[.18,.62,.45,.42],[.75,.35,.25,.48],[.30,.60,.21,.45]];const neutral={material:Array(8).fill(0),lights:[.7,.7,.7,.6],colors:[[238,238,238],[238,238,238],[238,238,238]],dark:.8,white:0,filament:0,shape:0,fx:Array(43).fill(0),pace:1,level:0};
export function atmosphereWeights(p={}){const d=clamp(p.drive),dark=clamp(p.darkness),m=clamp(p.mechanical),air=clamp(p.atmospheric),str=clamp(p.strings),ten=clamp(p.tension),tex=clamp(p.texture),rise=Math.max(0,p.direction||0),fall=Math.max(0,-(p.direction||0)),ac=clamp(p.acoustic),synth=clamp(p.synth);return [ .20+3.5*d*dark+1.5*ten+2*rise+.6*m,.22+2*dark+2*fall+.6*ten,.22+2.9*air+1.1*tex+1.0*m*dark,.24+3.8*air*(1-dark)+1.5*str+.7*fall,.23+2.1*dark*(1-d)+1.5*ten+.6*m,.22+2.2*dark+1.8*air+1.1*synth,.24+2.7*air*(1-dark)+1.3*ac+.8*str,.24+2.6*str+1.5*tex+1.1*ac+.5*ten];}
function weighted(weights,random){let r=random()*weights.reduce((s,v)=>s+v,0);return Math.max(0,weights.findIndex(v=>(r-=v)<0));}
function blendSpec(x,y,t){const out={};for(const k of ['dark','white','filament','shape','pace','level'])out[k]=mix(x[k],y[k],t);for(const k of ['material','fx','lights'])out[k]=x[k].map((v,i)=>mix(v,y[k][i],t));out.colors=x.colors.map((c,i)=>c.map((v,j)=>mix(v,y.colors[i][j],t)));return out;}
function spec(i){const p=a[i],fx=Array(43).fill(0);for(const [k,v] of p.fx)fx[k]=v;return {...p,fx,lights:lightStyles[i],level:1};}
export function createAtmosphere(random=Math.random){let from=neutral,target=neutral,current=neutral,elapsed=0,age=0,duration=16,index=-1,secondary=-1,mode='auto',recent=[],lastCue=-Infinity,lastTime=-Infinity,label='Natural';
 function select(i,j=-1,amount=0){from=current;target=j<0?spec(i):blendSpec(spec(i),spec(j),amount);index=i;secondary=j;elapsed=0;age=0;duration=16;label=a[i].name+(j>=0?' / '+a[j].name:'');recent.push(i);if(recent.length>4)recent.shift();}
 return {update(dt,{profile={},time=0,events=[],choice='auto',allow=true,opening=false}={}){dt=clamp(dt,0,.2);if(time<lastTime-.2){lastCue=-Infinity;age=0;}lastTime=time;
 if(choice!==mode){mode=choice;if(choice==='natural'){from=current;target=neutral;index=-1;label='Natural';elapsed=0;duration=10;}else if(choice!=='auto'){const i=a.findIndex(p=>p.id===choice);if(i>=0)select(i);}else index=-1;}
 if(!allow||opening)return {...current,label,progress:ease(elapsed/duration)};
 age+=dt;const cue=events.find(e=>e.strength>=.64&&e.t>=time-1&&e.t<=time+6&&e.t>lastCue+28&&/^(section|harmony|instrument-|rise|fall)/.test(e.type));
 if(mode==='auto'&&(index<0||age>42&&(cue||age>95))){const w=atmosphereWeights(profile).map((v,i)=>v*(i===index?.035:1)*Math.pow(.48,recent.filter(x=>x===i).length));const i=weighted(w,random);const compat=[[1,4],[0,4,7],[4,3],[6,2],[2,1,0],[2,7],[3,5,7],[4,6,1]][i];const j=random()<.62?compat[weighted(compat.map(k=>w[k]),random)]:-1;select(i,j,j>=0?.17+.18*random():0);if(cue)lastCue=cue.t;}
 elapsed=Math.min(duration,elapsed+dt);current=blendSpec(from,target,ease(elapsed/duration));return {...current,label,progress:ease(elapsed/duration)};}};
}
export function atmosphereRecipeWeight(recipe,state){if(!state?.level)return 1;return .45+recipe.reduce((n,k)=>n+(state.fx[k]||0)*4,0)/Math.max(1,recipe.length);}

// Favor existing scene phases that suit the same material vocabulary; keep every phase reachable.
export function atmosphereChapterWeight(i,state){const m=state.material;const families=[[2,8,12,13],[4,8,9,14],[1,3,7,11],[0,3,9,10],[2,7,14],[1,2,3],[4,7,12,13],[4,8,9,14]];return .75+families.reduce((sum,list,k)=>sum+(list.includes(i)?m[k]*1.35:0),0);}
