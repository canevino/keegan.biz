/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
import {wadaPalettes,rgb,paletteRoles} from './wada.js?v=84.45.2';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(x)?x:a));
const slew=(a,b,dt,t)=>a+(b-a)*(1-Math.exp(-dt/t));
const luma=c=>.2126*c[0]+.7152*c[1]+.0722*c[2];
const evidence=(rows,re)=>Math.max(0,...(rows||[]).filter(x=>re.test(x.name)).map(x=>1-Math.exp(-2.4*clamp(x.p))));
// Genre/style is soft evidence, not a lookup table prescribing what a genre looks like.
export function musicalProfile({section={},model=null,character=null,forecast=[],past=[],futureModels=[],events=[],time=0,identity=null}={}){
 const weighted=k=>(model?.[k]||[]).map(x=>({...x,p:x.p*(model?.evidence?.[k]??1)}));const style=[...weighted('style'),...weighted('tags')],moods=weighted('moods'),inst=weighted('instruments');const presence=new Map((section.instrumentPresence||[]).map(x=>[x.name,x.p]));
 const mechanical=Math.max(.48*(identity?.pulse||0),evidence(style,/techno|industrial|ebm|electro|idm|glitch|breakbeat|drum n bass|dubstep|house|electronic/i));
 const atmospheric=Math.max(.65*(identity?.sustain||0),evidence(style,/ambient|drone|soundscape|impressionist|downtempo|new age/i),evidence(moods,/calm|meditative|soundscape|space|slow|relaxing/i),character?.calm||0);
 const darkness=Math.max(.42*(identity?.shadow||0),evidence(moods,/dark|heavy|melancholic|dramatic|deep/i),evidence(style,/dark|industrial|techno|noise|doom/i),mechanical*.64,section.chord?.mode==='minor'&&section.chord?.confidence>.22?.24:0);
 const acoustic=evidence(style,/acoustic|folk|jazz|classical|soul|blues/i);
 const drum=Math.max(.36*(identity?.pulse||0),evidence(inst,/drum|beat|percussion|bongo/),presence.get('drums')||0),strings=Math.max(evidence(inst,/strings|cello|violin|viola|guitar|harp/),presence.get('strings')||0,presence.get('guitar')||0),synth=Math.max(evidence(inst,/synthesizer|pad|organ|keyboard/),presence.get('keyboard')||0),voice=Math.max(evidence(weighted('voice'),/^voice$/),presence.get('voice')||0);
 const current=clamp(section.dynamic??.35),avg=(rows,fallback)=>rows.length?rows.reduce((a,r)=>a+clamp(r.section?.dynamic??((r.section?.db??-32)+46)/38),0)/rows.length:fallback;
 const before=avg(past,current),after=avg(forecast.filter(f=>f.offset<=20),current);const direction=clamp(.70*(after-before)+.30*(section.development||0),-1,1);
 const texture=clamp(.38*(section.texture??section.timbreNovelty??.15)+.24*(section.sharpness||0)+.20*synth+.18*strings);
 const futureDensity=Math.max(0,...futureModels.map(m=>evidence(m?.instruments,/drum|beat|percussion|synthesizer|strings/)));const tension=clamp(.55*(section.tension||0)+.16*(section.essentia?.inharmonicity||0)+.19*darkness+.10*futureDensity*Math.max(0,direction));
 const next=events.find(e=>e.t>time&&e.t<=time+30&&e.strength>=.58&&/^(section|harmony|instrument-|layer-|rise|fall|drop|buildup|resolution)/.test(e.type));
 const drive=clamp(current*.50+(character?.energy||0)*.18+drum*.17+mechanical*.10-atmospheric*.10+.15*Math.max(0,direction));
 return {mechanical,atmospheric,darkness,acoustic,drum,strings,synth,voice,texture,tension,drive,direction,next,anticipation:next?clamp(1-(next.t-time)/30)*next.strength:0};
}
// Long-term descriptor averages supply track identity even when optional models are unavailable.
// They describe the signal, not a genre, mood diagnosis or identified instrument.
export function createArtDirection(){let value=null,identity=null,at=-Infinity,oldTime=-Infinity;return {reset(){value=null;identity=null;at=-Infinity;oldTime=-Infinity;},update(dt,input){const t=input.time||0;if(!value||t<oldTime-.1||t-at>.45){const sec=input.section||{},elapsed=Math.max(.05,Math.min(1,t-at));if(t<oldTime-.1)identity=null;
 if(!sec.silence&&Number.isFinite(sec.dynamic)&&Number.isFinite(sec.brightness)){const periodic=clamp(sec.periodicity||0),texture=clamp(sec.texture||0),brightness=clamp(sec.brightness),dynamic=clamp(sec.dynamic),density=clamp(sec.density||0),tension=clamp(sec.tension||0);const signature={pulse:clamp(periodic*(.45+.30*density+.25*dynamic)),sustain:clamp((1-periodic)*(.50+.35*texture+.15*(1-density))),shadow:clamp((1-brightness)*(.62+.38*tension))};if(!identity)identity=signature;else for(const k of Object.keys(signature))identity[k]=slew(identity[k],signature[k],elapsed,35);}
 const target=musicalProfile({...input,identity});if(!value||t<oldTime-.1)value={...target};else for(const k of Object.keys(target)){value[k]=typeof target[k]==='number'?slew(value[k]||0,target[k],elapsed,k==='direction'||k==='anticipation'?2.5:7):target[k];}at=t;}oldTime=t;return {...value};}};}
export function paletteFitness(index,p){const c=wadaPalettes[index].map(rgb);const l=c.map(x=>luma(x)/255),avg=l.reduce((a,b)=>a+b,0)/l.length,span=Math.max(...l)-Math.min(...l);const sat=c.reduce((a,x)=>a+(Math.max(...x)-Math.min(...x))/255,0)/c.length;const dark=clamp(p.darkness*.9+p.mechanical*.30+p.tension*.20);return Math.max(.035,Math.exp(-5*dark*Math.max(0,avg-.27)-3*dark*Math.max(0,sat-.32))*(.45+.55*span)*(1+.30*p.atmospheric*(1-sat)));}
// All 348 remain eligible. Sample with musical weights from the existing no-repeat deck.
export function choosePalette(next,p){return next(i=>paletteFitness(i,p));}
export function gradeRoles(index,p,random=Math.random){const role=paletteRoles(index,random);const adventurous=random()<.24;const dark=clamp(p.darkness*.85+p.mechanical*.35+p.tension*.15)*(adventurous?.20:1);const cool=p.mechanical*.10;role.colors=role.colors.map((c,i)=>{const lum=luma(c),sat=(adventurous?1.22:1)-.32*dark;return c.map((v,k)=>clamp((lum+(v-lum)*sat)*(.98-.31*dark)*(k===0?1-cool:k===2?1+cool:1),0,255));});return role;}
export function recipeAffinity(recipe,p){const families=[[6,7,19,20,24,28,32,33,41],[9,12,15,26,29,30,36,39,42],[10,16,17,18,21,22,23,25,37],[5,8,13,14,27,34,35,40]];const a=[.70+1.6*p.mechanical+.8*p.drum,.75+1.6*p.atmospheric+.9*p.strings+.6*p.synth,.50+1.5*p.drive+.6*p.tension,.55+.9*p.texture+.5*p.acoustic];return recipe.reduce((sum,k)=>sum+(a[families.findIndex(f=>f.includes(k))]||.8),0)/Math.max(1,recipe.length);}
// A recognizable subject is the default. Abstract peaks are brief and recover naturally.
export function dissolutionEnvelope(shape,progress,abstract,p,head){const cap=head?.52:.68;const peak=abstract?Math.pow(Math.sin(Math.PI*clamp(progress)),8)*clamp(.22+.65*p.drive+.30*p.anticipation):0;return Math.min(shape,cap*.34+peak*(head?.76:.82)+.07*p.anticipation);}
