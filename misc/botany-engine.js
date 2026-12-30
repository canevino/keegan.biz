/* Canonical botanical engine. Standalone, counted Stitch and Watch share this source.
   Each caller gets a private namespace: no globals, DOM, media, or network. */
export function createBotanyEngine(){
  const window={};
// core

/* Pure drawing primitives shared by every generator. */
window.MS = window.MS || {};
((M)=>{
  'use strict';
  M.W = 850; M.H = 1000;
  M.n = v => Number(v.toFixed(2));
  M.clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  M.escape = v => String(v).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[ch]));
  M.rng = seed => {
    let x=Number(seed)>>>0 || 672113;
    const rand=()=>{ x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x>>>0)/4294967296; };
    const api={random:rand, between:(a,b)=>a+(b-a)*rand(), int:(a,b)=>Math.floor(a+(b-a+1)*rand()), chance:p=>rand()<p,
      choose:a=>a[Math.min(a.length-1,Math.floor(a.length*rand()))], sign:()=>rand()<.5?-1:1,
      shuffled:a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}};
    api.n=api.between; api.pick=api.choose; api.shuffle=api.shuffled;
    return api;
  };
  M.childSeed=(seed,salt)=>{let x=(Number(seed)>>>0)^salt; x=Math.imul(x^x>>>16,0x7feb352d);x=Math.imul(x^x>>>15,0x846ca68b);return (x^x>>>16)>>>0;};
  M.vec=(x,y)=>`${M.n(x)} ${M.n(y)}`;
  M.move=(x,y)=>`M${M.vec(x,y)}`;
  M.path=(d,color,width=1,extras='')=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${M.n(width)}" stroke-linecap="round" stroke-linejoin="round" ${extras}/>`;
  M.shape=(d,color,extras='')=>`<path d="${d}" fill="${color}" ${extras}/>`;
  M.circle=(x,y,r,fill,more='')=>`<circle cx="${M.n(x)}" cy="${M.n(y)}" r="${M.n(r)}" fill="${fill}" ${more}/>`;
  M.group=(inner,attrs='')=>`<g ${attrs}>${inner}</g>`;
  M.pt=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  M.distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  M.unit=v=>{const l=Math.hypot(v.x,v.y)||1;return {x:v.x/l,y:v.y/l};};
  M.bezier=(a,b,c,d,t)=>{
    const q=1-t;return {x:q*q*q*a.x+3*q*q*t*b.x+3*q*t*t*c.x+t*t*t*d.x,
      y:q*q*q*a.y+3*q*q*t*b.y+3*q*t*t*c.y+t*t*t*d.y};
  };
  M.tangent=(a,b,c,d,t)=>{const q=1-t;return M.unit({x:3*q*q*(b.x-a.x)+6*q*t*(c.x-b.x)+3*t*t*(d.x-c.x),y:3*q*q*(b.y-a.y)+6*q*t*(c.y-b.y)+3*t*t*(d.y-c.y)});};
  M.normal=t=>({x:-t.y,y:t.x});
  M.curveD=(a,b,c,d)=>`M${M.vec(a.x,a.y)}C${M.vec(b.x,b.y)} ${M.vec(c.x,c.y)} ${M.vec(d.x,d.y)}`;
  M.wave=(a,b,c,d,samples=60)=>Array.from({length:samples+1},(_,i)=>{const t=i/samples,p=M.bezier(a,b,c,d,t),tng=M.tangent(a,b,c,d,t);return {...p,tng,t};});
  M.poly=(pts)=>pts.map((p,i)=>`${i?'L':'M'}${M.vec(p.x,p.y)}`).join('')+'Z';
  // Curated historic-pigment harmonies, not a randomly saturated RGB palette.
  // Leaf and wood profiles remain species-specific; these are the shared inks.
  M.palettes={
    kells:{ink:'#352d24',vermillion:'#a64b3e',lapis:'#375a82',green:'#607b57',ochre:'#be9954',light:'#ebdfbb'},
    jewel:{ink:'#302a2b',vermillion:'#ac4050',lapis:'#325e92',green:'#547b70',ochre:'#c29a51',light:'#eee0c7'},
    earth:{ink:'#3c3229',vermillion:'#9b5844',lapis:'#677483',green:'#687b55',ochre:'#b79565',light:'#e8d8c0'},
    site:{ink:'#252322',vermillion:'#c1272d',lapis:'#245c91',green:'#126b4d',ochre:'#dfac3f',light:'#efe3c4'},
    future:{ink:'#282321',vermillion:'#bd243e',lapis:'#2f4870',green:'#496e52',ochre:'#c49b46',light:'#ede3cc'},
    monochrome:{ink:'#2e2924',vermillion:'#675448',lapis:'#6e6962',green:'#747565',ochre:'#ad9d7f',light:'#e7dbbe'}
  };
  M.palette=(id)=>M.palettes[id]||M.palettes.kells;
  // Bounding boxes determine where secondary ornament is allowed to grow.
  M.inBounds=(p,b,pad=0)=>p.x>=b.x+pad&&p.x<=b.x+b.w-pad&&p.y>=b.y+pad&&p.y<=b.y+b.h-pad;
  M.insideEllipse=(p,c,margin=1)=>((p.x-c.x)/(c.rx*margin))**2+((p.y-c.y)/(c.ry*margin))**2 < 1;
})(window.MS);


// pigment

/* PASS B / impression materials
   Botanical geometry is authoritative. All pigment, drybrush, and ink-pooling
   are CLIPPED TO THE SOURCE SILHOUETTE; registration is a separate faint plate.
   Material randomness is independent from structure/seed randomness. */
window.MS=window.MS||{};
((M)=>{
 'use strict';
 const n=M.n, clamp=M.clamp, vec=M.vec;
 const toRGB=c=>(String(c).replace('#','').match(/../g)||['00','00','00']).map(x=>parseInt(x,16)/255);
 const toHEX=a=>'#'+a.map(x=>Math.round(clamp(x,0,1)*255).toString(16).padStart(2,'0')).join('');
 const cache=new Map();let sourceAvailable=-1;
 function futureFragments(bounds,pal,r,intensity=1){
   let z='';
   const count=Math.max(1,Math.round(1+intensity*3));
   for(let i=0;i<count;i++){
     const x=r.between(bounds.x+bounds.w*.12,bounds.x+bounds.w*.84), y=r.between(bounds.y+bounds.h*.12,bounds.y+bounds.h*.84);
     const w=bounds.w*r.between(.06,.16), h=bounds.h*r.between(.01,.05), slant=r.between(-2.1,2.1);
     const col=r.choose([pal.vermillion,pal.lapis,pal.ochre]);
     const d=`M${vec(x,y)}l${vec(w,slant)}l${vec(0,h)}l${vec(-w,-slant)}Z`;
     z+=M.shape(d,col,`opacity="${n(r.between(.08,.16)*intensity)}"`);
   }
   return z;
 }
 function futurePixels(bounds,pal,r,intensity=1){
   let z='';
   const count=Math.max(2,Math.round(2+intensity*6));
   for(let i=0;i<count;i++){
     const sz=Math.max(.6,Math.min(bounds.w,bounds.h)*r.between(.035,.08));
     const x=r.between(bounds.x+bounds.w*.14,bounds.x+bounds.w*.82), y=r.between(bounds.y+bounds.h*.14,bounds.y+bounds.h*.82);
     const col=r.choose([pal.vermillion,pal.lapis,pal.ochre,M.mix(pal.light,pal.lapis,.35)]);
     z+=M.shape(`M${vec(x,y)}L${vec(x+sz,y)}L${vec(x+sz,y+sz)}L${vec(x,y+sz)}Z`,col,`opacity="${n(r.between(.12,.24)*intensity)}"`);
   }
   return z;
 }
 function smearStroke(d,color,opacity,width,extra=''){
   return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${n(width)}" stroke-linejoin="round" stroke-linecap="round" opacity="${n(opacity)}" ${extra}/>`;
 }
 function hash(str){let h=2166136261;for(const ch of String(str))h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0;}
 function materialRng(s,id){return M.rng(M.childSeed(Number(s.seed)>>>0||1,hash(id)));}
 const spectral=()=>globalThis.spectral;
 M.spectralAvailable=()=>!!(spectral() && typeof spectral().Color==='function' && typeof spectral().mix==='function');
 M.spectralStatus=()=>M.spectralAvailable()?'spectral.js 3':'offline pigment approximation';
 M.verifySpectral=()=>{
   if(!M.spectralAvailable())return {available:false,working:false};
   try{
     const c=spectral().mix([new (spectral().Color)('#002185'),.5],[new (spectral().Color)('#FCD200'),.5]).toString();
     return {available:true,working:/^#[0-9a-f]{6}$/i.test(c),sample:c,referenceMatch:c.toLowerCase()==='#3d933e'};
   }catch(error){return {available:true,working:false,error:String(error)};}
 };
 // Intrinsic pigment mixing with Spectral.js v3 when reachable. Offline fallback
 // is reflectance-based rather than additive RGB; neither path uses Math.random.
 M.mix=(a,b,t)=>{
   t=clamp(t,0,1);
   if(t<=0)return a;if(t>=1)return b;
   const ready=M.spectralAvailable();
   if(Number(ready)!==sourceAvailable){cache.clear();sourceAvailable=Number(ready);}
   const q=Math.round(t*256)/256,key=`${a}|${b}|${q}`;
   if(cache.has(key))return cache.get(key);
   let col=null;
   if(ready){try{col=spectral().mix([new (spectral().Color)(a),1-q],[new (spectral().Color)(b),q]).toString();}catch(_){}}
   if(!col){
     const A=toRGB(a),B=toRGB(b),K=x=>(1-x)**2/(2*Math.max(.003,x)),R=k=>1+k-Math.sqrt(k*k+2*k);
     col=toHEX(A.map((x,i)=>R(K(x)*(1-q)+K(B[i])*q)));
   }
   if(cache.size>4500)cache.clear();cache.set(key,col);return col;
 };
 const P=(x,y)=>({x,y});
 const F=(s,key,def=0)=>clamp(Number(s[key]??def)/100,0,1);
 M.materialStrength=s=>({variation:F(s,'pigment',50),wear:F(s,'wear',20),spread:F(s,'spread',35),registration:F(s,'registration',12)});
 M.paintFamily=(color,pal)=>{
   const tones={leaf:pal.green,blue:pal.lapis,red:pal.vermillion,ochre:pal.ochre,black:pal.ink,bark:'#765039'};
   const a=toRGB(color),delta=k=>toRGB(tones[k]).reduce((z,c,i)=>z+(a[i]-c)**2,0);
   return Object.keys(tones).reduce((best,k)=>delta(k)<delta(best)?k:best,'leaf');
 };
 M.paintStop=k=>`url(#wash-${k})`;
 M.offsetPrint=(d,color,s,r,{opacity=.18,scale=1}={})=>{
   const level=F(s,'registration');if(level<.015)return '';
   const future=s?.palette==='future';
   const theta=r.between(-Math.PI,Math.PI),dist=scale*(.14+(future?2.35:1.85)*level)*r.between(.67,1.0);
   // Misregistration is selective, subdued, and never a broad second silhouette.
   return `<path d="${d}" fill="${color}" opacity="${n(opacity*level*(future?.58:.41))}" transform="translate(${n(Math.cos(theta)*dist)} ${n(Math.sin(theta)*dist)})"/>`;
 };
 // Page-scale patterns: separate grain (fine), scratches (directional), and
 // pigment pooling (large). None places color on unpainted background.
 M.pigmentDefs=(s,r)=>{
   const pal=s.pal,colors={leaf:pal.green,blue:pal.lapis,red:pal.vermillion,ochre:pal.ochre,black:pal.ink,bark:'#765039'};
   const {variation,wear,spread}=M.materialStrength(s);
   const future=s.palette==='future';
   let z='';
   for(const [key,col] of Object.entries(colors)){
     const light=M.mix(col,pal.light,(future?.18:.14)+variation*(future?.24:.20)),dark=M.mix(col,pal.ink,(future?.22:.16)+variation*(future?.26:.22));
     z+=`<linearGradient id="wash-${key}" x1=".09" y1=".04" x2=".84" y2=".97" objectBoundingBox="true">`+
       `<stop offset="0" stop-color="${light}"/><stop offset=".38" stop-color="${col}"/>`+
       `<stop offset=".71" stop-color="${M.mix(col,pal.ochre,variation*.11)}"/><stop offset="1" stop-color="${dark}"/></linearGradient>`;
   }
   // Three restrained overprints: isolated paper pores, skipped pigment
   // and nearly parallel hand-applied brush fibres. No checkerboard effect.
   let dust='',chips='',hatches='';
   for(let i=0;i<(future?190:116);i++){
     const x=r.between(0,83),y=r.between(0,79),rad=r.between(.06,.27);
     const col=r.chance(.60)?pal.light:M.mix(pal.ink,pal.ochre,.25);
     dust+=M.circle(x,y,rad,col,`opacity="${n(r.between(.14,.37))}"`);
   }
   for(let i=0;i<(future?52:27);i++){
     const x=r.between(0,77),y=r.between(0,73),width=r.between(.3,2.0);
     const dy=r.between(-.33,.33);
     chips+=M.path(`M${vec(x,y)}l${vec(width,dy)}`,pal.light,r.between(.10,.34),`opacity="${n(r.between(.23,.49))}"`);
   }
   for(let i=0;i<(future?88:43);i++){
     const x=r.between(0,64),y=r.between(0,71),length=r.between(.7,4.4);
     const dark=r.chance(.42);
     hatches+=M.path(`M${vec(x,y)}l${vec(length,r.between(-.32,.32))}`,
       dark?M.mix(pal.ink,pal.ochre,.35):pal.light,r.between(.10,.27),
       `opacity="${n(r.between(.16,.43))}"`);
   }
   z+=`<pattern id="micro-grain" patternUnits="userSpaceOnUse" width="83" height="79">${dust}</pattern>`+
      `<pattern id="dry-grain" patternUnits="userSpaceOnUse" width="77" height="73">${chips}</pattern>`+
      `<pattern id="brush-fiber" patternUnits="userSpaceOnUse" width="64" height="71">${hatches}</pattern>`;
   // Diffuse wet ink accumulates inward from a shape's own edge. Keeping this
   // entire filter under an explicit clipPath avoids the previous gray halo.
   z+=`<filter id="pooled-ink" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB">`+
      `<feTurbulence type="fractalNoise" baseFrequency=".12 .14" numOctaves="2" seed="${r.int(1,9999)}" result="fibers"/>`+
      `<feDisplacementMap in="SourceGraphic" in2="fibers" scale="${n((future?.20:.12)+spread*(future?.62:.48))}" xChannelSelector="R" yChannelSelector="G"/>`+
      `</filter>`;
   z+=`<filter id="print-fiber" x="-1%" y="-1%" width="102%" height="102%" color-interpolation-filters="sRGB">`+
      `<feTurbulence type="fractalNoise" baseFrequency=".11 .17" numOctaves="2" seed="${r.int(1,9999)}" result="fibers"/>`+
      `<feDisplacementMap in="SourceGraphic" in2="fibers" scale="${n((future?.11:.06)+wear*(future?.42:.36))}" xChannelSelector="R" yChannelSelector="G"/>`+
      `</filter>`;
   z+=`<filter id="ink-smudge" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB">`+
      `<feGaussianBlur stdDeviation="${n((future?.22:.10)+wear*(future?.55:.26))}"/>`+
      `</filter>`;
   z+=`<filter id="ink-bleed" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">`+
      `<feGaussianBlur stdDeviation="${n((future?.16:.08)+spread*(future?.46:.20))}"/>`+
      `</filter>`;
   return z;
 };
 // Gaps are literal mask transparency, NOT cream-colored flecks. Every region
 // uses a private seeded RNG so varying materials cannot change branching.
 function wornMask(){return '';}
 const boundsOk=b=>b&&[b.x,b.y,b.w,b.h].every(Number.isFinite)&&b.w>0&&b.h>0;
 // Intentionally sparse washes: a larger uneven underpainting and a few
 // darker pools instead of a thousand identical polka-dot 'texture' marks.
 function tonalIslands(bounds,color,pal,s,r,light=false){
   const {variation,spread}=M.materialStrength(s),total=Math.ceil((light?2:4)*variation);
   let z='';
   for(let i=0;i<total;i++){
     const x=r.between(bounds.x,bounds.x+bounds.w),y=r.between(bounds.y,bounds.y+bounds.h);
     const radius=(light?1:2)*r.between(1.8,5.0),a=r.between(0,6.28),p=r.between(.60,1.27);
     const blob=`M${vec(x-radius,y)}C${vec(x-radius*.8,y-radius*p)} ${vec(x+radius*.8,y-radius*.5)} ${vec(x+radius,y)}`+
       `C${vec(x+radius*.7,y+radius*.80)} ${vec(x-radius*.65,y+radius*.9)} ${vec(x-radius,y)}Z`;
     const col=M.mix(color,r.chance(.65)?pal.ink:pal.ochre,r.between(.11,.27));
     z+=M.shape(blob,col,`opacity="${n(r.between(.11,.25)*variation)}" transform="rotate(${n(a*57.2958)} ${n(x)} ${n(y)})"`);
   }
   return z;
 }
 function pooledContour(d,id,pal,s,r,clipId,bark=false){
   const spread=F(s,'spread');if(spread<.025)return '';
   // Entirely INSIDE the illustrated edge; no external gray silhouette.
   const col=bark?M.mix('#765039',pal.ink,.43):M.mix(pal.green,pal.ink,.48);
   return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${n((bark?.55:.60)+spread*(bark?1.25:2.2))}"`+
      ` stroke-linejoin="round" opacity="${n(.11+.47*spread)}" clip-path="url(#${clipId})"/>`;
 }
 M.painted=(id,d,color,bounds,s,unused,opts={})=>{
   if(!boundsOk(bounds))return M.shape(d,color);
   const r=materialRng(s,`bark-${id}`),pal=s.pal,{variation,wear,spread}=M.materialStrength(s);
   const clip=`paint-clip-${id}`,mask=wornMask(id,bounds,s,r,!!opts.lightweight);
   const maskRef=mask?` mask="url(#wear-${id})"`:'';
   const low=M.mix(color,pal.light,.18+variation*.14),high=M.mix(color,pal.ink,.22+variation*.15);
   const grad=`paint-wash-${id}`;
   const future=s.palette==='future';
   let out=M.offsetPrint(d,M.mix(color,pal.ochre,.20),s,r,{opacity:future?.24:.18,scale:future?.55:.43});
   out+=`<defs><clipPath id="${clip}"><path d="${d}"/></clipPath>${mask}`+
     `<linearGradient id="${grad}" x1="0%" y1="0%" x2="100%" y2="78%">`+
     `<stop stop-color="${low}" offset="0"/><stop stop-color="${color}" offset=".38"/>`+
     `<stop stop-color="${high}" offset="1"/></linearGradient></defs>`;
   out+=`<g${maskRef}>${M.shape(d,`url(#${grad})`,`stroke="${M.mix(color,pal.ink,.50)}" stroke-width="${n(opts.stroke??.6)}" stroke-linejoin="round"`)}`;
   out+=`<g clip-path="url(#${clip})">`;
   out+=M.shape(d,'url(#micro-grain)',`opacity="${n(.18+variation*.36)}"`);
   out+=M.shape(d,'url(#brush-fiber)',`opacity="${n(.22+wear*.34)}"`);
   if(wear>.03)out+=M.shape(d,'url(#dry-grain)',`opacity="${n(.14+wear*.52)}"`);
   if(wear>.08)out+=smearStroke(d,M.mix(color,pal.ink,.58),.06+.11*wear,.45+wear*.65,`filter="url(#ink-smudge)"`);
   if(spread>.08)out+=smearStroke(d,M.mix(color,pal.ink,.66),.05+.09*spread,.30+spread*.52,`filter="url(#ink-bleed)"`);
   out+=tonalIslands(bounds,color,pal,s,r,true);
   /* Removed detached mosaic chips: print effects must attach to plants. */
   if(wear>.22){
     const streaks=Math.floor(3+wear*5);
     const pale=M.mix(color,pal.light,.70);
     for(let i=0;i<streaks;i++){
       const px=r.between(bounds.x,bounds.x+bounds.w),py=r.between(bounds.y,bounds.y+bounds.h);
       out+=M.path(`M${vec(px,py)}l${vec(r.between(-1.2,1.2),r.between(1.4,6.0))}`,
         pale,r.between(.17,.43),`opacity="${n((wear-.15)*r.between(.23,.58))}"`);
     }
   }
   out+=pooledContour(d,id,pal,s,r,clip,true);
   if(future)out+=`<path d="${d}" fill="none" stroke="${M.mix(pal.ink,pal.vermillion,.22)}" stroke-width="${n(.18+wear*.26)}" opacity="${n(.14+wear*.18)}" clip-path="url(#${clip})"/>`;
   out+='</g></g>';
   return out;
 };
 M.leafFinish=(id,d,size,color,pal,s,unused)=>{
   const r=materialRng(s,`leaf-${id}`),{variation,wear,spread}=M.materialStrength(s);
   const future=s.palette==='future';
   const bounds={x:-size*.06,y:-size*.52,w:size*1.13,h:size*1.04};
   const clip=`leaf-clip-${id}`,mask=wornMask(`leaf-${id}`,bounds,s,r,true),maskRef=mask?` mask="url(#wear-leaf-${id})"`:'';
   const grad=`leaf-wash-${id}`;
   const pale=M.mix(color,pal.light,.27+.19*variation),deep=M.mix(color,pal.ink,.11+.25*variation),mid=M.mix(color,pal.ochre,.08+.11*variation);
   const angle=n(r.between(-20,20));
   let out=M.offsetPrint(d,M.mix(color,pal.ochre,.30),s,r,{opacity:future?.22:.15,scale:future?.72:.55});
   out+=`<defs><clipPath id="${clip}"><path d="${d}"/></clipPath>${mask}`+
       `<linearGradient id="${grad}" x1="0%" y1="0%" x2="96%" y2="100%" gradientTransform="rotate(${angle} .5 .5)">`+
       `<stop offset="0" stop-color="${pale}"/><stop offset=".30" stop-color="${color}"/>`+
       `<stop offset=".71" stop-color="${mid}"/><stop offset="1" stop-color="${deep}"/></linearGradient></defs>`;
   out+=`<g${maskRef}>`;
   out+=M.shape(d,`url(#${grad})`,`fill-opacity="${n(1-.13*Math.pow(wear,1.24))}" data-pixel-pigment="1"`);
   out+=`<g clip-path="url(#${clip})">`;
   // Full-size tonal marks, small side-by-side pigment irregularities and
   // interrupted brush marks—not a low-res pixel effect over the whole leaf.
   // Hand-laid pigment islands follow the midrib; patches actually land on
   // the leaf rather than disappearing outside the tiny bounding rectangle.
   if(size>10){
     const ink=M.mix(color,pal.ink,.38),mineral=M.mix(color,pal.ochre,.48);
     const marks=2+Math.round(variation*3);
     for(let i=0;i<marks;i++){
       const t=r.between(.16,.79),x=size*t,y=size*r.between(-.075,.075);
       const rx=size*r.between(.07,.17),ry=size*r.between(.025,.062);
       const d2=`M${vec(x-rx,y)}C${vec(x-rx*.45,y-ry)} ${vec(x+rx*.63,y-ry*.81)} ${vec(x+rx,y)}`+
         `Q${vec(x+rx*.21,y+ry)} ${vec(x-rx,y)}Z`;
       out+=M.shape(d2,i%3===0?mineral:ink,
         `opacity="${n(r.between(.09,.17)*(.32+1.05*variation))}"`);
     }
     if(wear>.10){
       for(let i=0;i<Math.round(2+wear*8);i++){
         const x=size*r.between(.19,.87),y=size*r.between(-.12,.12);
         const x2=x+size*r.between(.018,.08);
         out+=M.path(`M${vec(x,y)}L${vec(x2,y+r.between(-.5,.5))}`,pal.light,
           r.between(.14,.32),`opacity="${n((.12+.60*wear)*r.between(.40,.80))}"`);
       }
     }
   }
   out+=M.shape(d,'url(#micro-grain)' ,`opacity="${n(.28+.42*variation)}" data-pixel-pigment="1"`);
   out+=M.shape(d,'url(#brush-fiber)',`opacity="${n(.22+.54*wear)}" data-pixel-pigment="1"`);
   out+=M.shape(d,'url(#dry-grain)',`opacity="${n(.18+.54*wear)}" data-pixel-pigment="1"`);
   if(wear>.06)out+=smearStroke(d,M.mix(color,pal.ink,.60),.07+.14*wear,Math.max(.24,size*.008)+wear*.45,`filter="url(#ink-smudge)"`);
   if(spread>.06)out+=smearStroke(d,M.mix(color,pal.ink,.74),.08+.16*spread,Math.max(.23,size*.013)+spread*.50,`filter="url(#ink-bleed)"`);
   /* No artificial color-confetti layer on leaves. */

   if(wear>.14){
     // Translucent irregular underpainting exposes the paper beneath. These
     // are washes, not low-resolution missing-pixel blocks.
     const fade=M.mix(color,pal.light,.78);
     const missing=2+Math.round(wear*3);
     for(let i=0;i<missing;i++){
       const x=size*r.between(.19,.81),y=size*r.between(-.11,.11);
       const rx=size*r.between(.09,.25),ry=size*r.between(.024,.090);
       const da=`M${vec(x-rx,y)}Q${vec(x-rx*.63,y-ry)} ${vec(x+rx*.6,y-ry*.83)}`+
        `Q${vec(x+rx,y)} ${vec(x+rx*.17,y+ry)}`+
        `Q${vec(x-rx*.65,y+ry*.6)} ${vec(x-rx,y)}Z`;
       out+=M.shape(da,fade,`opacity="${n((wear-.08)*r.between(.18,.38))}"`);
     }
   }
   if(future){
     const scorch=M.mix(pal.ink,pal.vermillion,.16);
     out+=M.shape(d,'none',`stroke="${scorch}" stroke-width="${n(Math.max(.22,size*.007))}" stroke-linejoin="round" opacity="${n(.20+.18*wear)}"`);
     out+=smearStroke(d,M.mix(pal.vermillion,pal.ink,.30),.08+.10*wear,Math.max(.18,size*.005),`stroke-dasharray="${n(size*.03)} ${n(size*.02)}"`);
   }
   if(size>14){
     const glaze=`M${vec(size*.08,size*.02)}Q${vec(size*.32,-size*.22)} ${vec(size*.62,-size*.14)}Q${vec(size*.40,-size*.03)} ${vec(size*.12,size*.06)}Z`;
     out+=M.shape(glaze,M.mix(color,pal.light,.46),`opacity="${n(.08+.15*variation)}"`);
   }
   out+=pooledContour(d,id,pal,s,r,clip,false);
   out+='</g></g>';
   // The outline is hand-inked, but subtle; at high wear break up pigment
   // BELOW the contour without making the drawing itself disappear.
   out+=M.shape(d,'none',`stroke="${M.mix(pal.ink,color,.27)}" stroke-width="${n(Math.max(.65,size*.022))}" stroke-linejoin="round"`);
   return out;
 };
})(window.MS);


// finish

/* Pass B — native vector printmaking finish.
   The earlier embedded canvas plate softened the whole drawing and made SVG
   exports effectively raster images. Pigment wear now lives in the SVG paths,
   and all stems, hatchwork, veins and export paths remain editable vectors. */
window.MS=window.MS||{};
((M)=>{
 'use strict';
 const n=M.n,clamp=M.clamp;
 M.finishDefs=(s,r)=>{
   const wear=clamp(Number(s.wear||0)/100,0,1);
   const seed=r.int(1,99999);
   // Only sparse added penwork is textured; the botanical silhouettes stay native vectors.
   return `<filter id="dry-print" x="-1%" y="-1%" width="102%" height="102%" color-interpolation-filters="sRGB">`+
      `<feTurbulence type="fractalNoise" baseFrequency=".15 .21" numOctaves="2" seed="${seed+11}" result="fiber"/>`+
      `<feDisplacementMap in="SourceGraphic" in2="fiber" scale="${n(.08+.36*wear)}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
 };
})(window.MS);


// geometry

/* Invisible construction geometry for botanical compositions.
   These are growth trajectories, not visible knotwork or borders. The named
   shapes are intentionally stable so choosing one feels like choosing a real
   construction grammar rather than a random surprise. */
window.MS=window.MS||{};
((M)=>{
 'use strict';
 const P=(x,y)=>({x,y}), W=M.W, H=M.H, cx=W*.5, cy=H*.53;
 const sample=(fn,n=100)=>Array.from({length:n+1},(_,i)=>fn(i/n));
 const cubic=(a,b,c,d,n=100)=>sample(t=>M.bezier(a,b,c,d,t),n);
 const scaled=(x,y)=>P(cx+x,cy+y);
 const reverse=a=>a.slice().reverse();
 const path=(points)=>points.map((p,i)=>(i?'L':'M')+M.vec(p.x,p.y)).join('');
 const fromPoints=(anchors,steps=100)=>{
   const n=anchors.length-1;
   const bezierSeg=(a,b,c,d,t)=>M.bezier(a,b,c,d,t);
   const tension=.52;
   return sample(t=>{
     const v=Math.min(n-.00001,t*n),i=Math.floor(v),u=v-i;
     const a=anchors[Math.max(0,i-1)],b=anchors[i],c=anchors[i+1],d=anchors[Math.min(n,i+2)];
     const c1=P(b.x+(c.x-a.x)*tension/3,b.y+(c.y-a.y)*tension/3);
     const c2=P(c.x-(d.x-b.x)*tension/3,c.y-(d.y-b.y)*tension/3);
     return bezierSeg(b,c1,c2,c,u);
   },steps);
 };
 const ellipse=(rx,ry,start,end,rot=0)=>sample(t=>{
   const a=start+(end-start)*t;
   const x=rx*Math.cos(a),y=ry*Math.sin(a),co=Math.cos(rot),si=Math.sin(rot);
   return scaled(x*co-y*si,x*si+y*co);
 });
 const styles={
  'ogee':r=>{
    const peak=scaled(r.between(-12,12),-360);
    return [-1,1].map(side=>cubic(scaled(side*260,380),scaled(side*340,-175),scaled(side*26,95),peak));
  },
  'gothic-pointed':r=>{
    const peak=scaled(r.between(-20,20),-350), left=scaled(-280,385),right=scaled(280,385);
    return [
      cubic(left,scaled(-305,92),scaled(-182,-285),peak),
      cubic(right,scaled(315,80),scaled(185,-285),peak),
      cubic(scaled(-55,390),scaled(-40,154),scaled(-65,-110),scaled(-4,-283))
    ];
  },
  'gothic-quatrefoil':r=>{
    const rot=r.between(-.08,.08);
    const loop=(shift,end)=>sample(t=>{
      const a=shift+(end-shift)*t+rot,rad=227*(1+.20*Math.cos(4*a));
      return scaled(rad*Math.cos(a),rad*1.30*Math.sin(a));
    });
    return [loop(Math.PI*.5,Math.PI*2.03),loop(-Math.PI*.5,Math.PI*1.04),
      cubic(scaled(-165,338),scaled(-210,65),scaled(145,-80),scaled(180,-319))];
  },
  'gothic-radial':r=>{
    const center=scaled(r.between(-26,26),r.between(-21,21)),n=r.int(4,5);
    return Array.from({length:n},(_,i)=>{
      const angle=(-Math.PI*.90)+i*(Math.PI*2/n);
      const end=scaled(Math.cos(angle)*r.between(235,320),Math.sin(angle)*r.between(285,360));
      const tangent=P(Math.cos(angle),Math.sin(angle));
      return cubic(center,
        P(center.x+tangent.x*65-tangent.y*r.between(18,44),center.y+tangent.y*65+tangent.x*r.between(18,44)),
        P(end.x-tangent.x*100+tangent.y*r.between(-36,36),end.y-tangent.y*100-tangent.x*r.between(-36,36)),end);
    });
  },
  'anglo-lozenge':r=>{
    const a=r.between(190,238),b=r.between(255,310);
    return [
      fromPoints([scaled(-a,390),scaled(-45,b*.6),scaled(a,-45),scaled(15,-b),scaled(-a,-110)]),
      fromPoints([scaled(a,392),scaled(58,b*.48),scaled(-a,30),scaled(-12,-b),scaled(a,-80)]),
      cubic(scaled(-95,380),scaled(95,250),scaled(-85,-215),scaled(102,-350))
    ];
  },
  'anglo-fret':r=>{
    const x=r.between(150,188);
    return [
      fromPoints([scaled(-300,350),scaled(-x,350),scaled(-x,135),scaled(-25,135),scaled(-25,-90),scaled(x,-90),scaled(x,-337)]),
      fromPoints([scaled(280,384),scaled(x,200),scaled(x,80),scaled(20,80),scaled(20,-200),scaled(-x,-200),scaled(-x,-348)]),
      cubic(scaled(-275,60),scaled(-85,175),scaled(165,-185),scaled(277,-45))
    ];
  },
  'celtic-triskele':r=>{
    const rot=r.between(-.16,.16),origin=scaled(0,60);
    return Array.from({length:3},(_,i)=>sample(t=>{
      const a=rot+i*Math.PI*2/3 + .44 + t*Math.PI*2.05;
      const d=18+294*Math.pow(t,.9);
      return P(origin.x+d*Math.cos(a),origin.y+d*Math.sin(a)*1.16);
    }));
  },
  'celtic-double-spiral':r=>{
    const arms=[];
    for(const sign of [-1,1]){
      const origin=scaled(sign*55,18);
      arms.push(sample(t=>{
        const a=(sign===1 ? 0:Math.PI)+sign*t*Math.PI*3.0;
        const rr=18+260*t;
        return P(origin.x+Math.cos(a)*rr,origin.y+Math.sin(a)*rr*1.10);
      }));
    }
    arms.push(cubic(scaled(-180,398),scaled(225,305),scaled(-190,-270),scaled(190,-350)));
    return arms;
  },
  'celtic-scroll':r=>[
    cubic(scaled(-285,390),scaled(240,220),scaled(-240,-45),scaled(250,-360)),
    cubic(scaled(275,380),scaled(-270,185),scaled(250,-130),scaled(-220,-340)),
    cubic(scaled(-75,410),scaled(250,165),scaled(-290,-210),scaled(70,-345))
  ],
  'insular-vesica':r=>{
    const top=scaled(0,-250),bottom=scaled(0,345),left=scaled(-170,48),right=scaled(170,48);
    return [
      cubic(bottom,scaled(-210,210),scaled(-215,-120),top),
      cubic(bottom,scaled(210,210),scaled(215,-120),top),
      cubic(left,scaled(-55,48),scaled(55,48),right)
    ];
  },
  'roundel':r=>[
    ellipse(250,325,-Math.PI*.56,Math.PI*1.44,.04),
    ellipse(160,218,-Math.PI*.30,Math.PI*1.70,-.05),
    cubic(scaled(-25,365),scaled(40,170),scaled(-55,-55),scaled(14,-305))
  ]
 };
 const curated=[
  'gothic-pointed','gothic-quatrefoil','gothic-radial',
  'anglo-lozenge','anglo-fret',
  'celtic-triskele','celtic-double-spiral','celtic-scroll',
  'insular-vesica','roundel'
 ];
 M.geometryStyles=curated;
 M.geometryNames={
  'ogee':'ogee','gothic-pointed':'pointed arch',
  'gothic-quatrefoil':'quatrefoil',
  'gothic-radial':'radial tracery',
  'anglo-lozenge':'lozenge',
  'anglo-fret':'stepped fret',
  'celtic-triskele':'triskele',
  'celtic-double-spiral':'double spiral',
  'celtic-scroll':'scrollwork',
  'insular-vesica':'vesica',
  'roundel':'roundel'
 };
 M.constructGuides=(selected,r)=>{
   const locked=!!styles[selected];
   // Most spontaneous drawings favour open branching guides. More radical
   // spirals, frets and closed roundels remain available when selected.
   const naturalGuides=['gothic-pointed','gothic-pointed','gothic-radial',
       'gothic-radial','insular-vesica','anglo-lozenge','celtic-scroll'];
   const name=locked?selected:r.choose(naturalGuides);
   let rails=styles[name](r);
   const rotation=locked?r.between(-.04,.04):r.between(-.12,.12);
   const mirror=locked?1:(r.chance(.28)?-1:1);
   const dx=r.between(locked?-10:-20,locked?10:20);
   const dy=r.between(locked?-10:-16,locked?10:16);
   const co=Math.cos(rotation),si=Math.sin(rotation);
   rails=rails.map((arr,i)=>{
     const transformed=arr.map(p=>{
       const x=(p.x-cx)*mirror,y=p.y-cy;
       return P(cx+x*co-y*si+dx,cy+x*si+y*co+dy);
     });
     return (!locked && i===0 && r.chance(.16))?reverse(transformed):transformed;
   });
   const bounds={x:55,y:60,w:740,h:880};
   rails=rails.map(arr=>arr.map(p=>P(M.clamp(p.x,bounds.x,bounds.x+bounds.w),M.clamp(p.y,bounds.y,bounds.y+bounds.h))));
   return {name,rails,paths:rails.map(path),bounds};
 };
 M.attractShoot=(start,target,construction,conform,habit)=>{
   if(!construction || conform<=0)return target;
   const v=P(target.x-start.x,target.y-start.y),length=Math.hypot(v.x,v.y)||1;
   let best=null,score=Infinity;
   for(const line of construction.rails){
     for(let i=5;i<line.length;i+=4){
       const q=line[i],dx=q.x-target.x,dy=q.y-target.y;
       const distance2=dx*dx+dy*dy;
       if(distance2>150*150)continue;
       const forward=((q.x-start.x)*v.x+(q.y-start.y)*v.y)/length;
       if(forward<length*.55)continue;
       const weight=distance2+(forward-length)**2*.15;
       if(weight<score){score=weight;best=q;}
     }
   }
   if(!best)return target;
   const bias=habit==='climbing'?.24:habit==='twining'?.19:habit==='heavy'?.11:.16;
   const power=M.clamp(conform/100,0,1)*bias;
   const dx=best.x-target.x,dy=best.y-target.y,dist=Math.hypot(dx,dy);
   const move=Math.min(18*power,dist*power);
   return P(target.x+dx/(dist||1)*move,target.y+dy/(dist||1)*move);
 };
 M.drawGuides=(construction)=>{
   if(!construction)return '';
   let z='';
   for(const rail of construction.rails){
     z+=M.path(path(rail),'#8e5c44',1.35,'stroke-dasharray="6 7" opacity=".67"');
     for(const i of [0,25,50,75,100]){
       const p=rail[i];
       z+=M.circle(p.x,p.y, i===0?3.8:2.2,'#d8a933','stroke="#8e5c44" stroke-width=".55" opacity=".8"');
     }
   }
   return `<g id="construction-guides" pointer-events="none">${z}</g>`;
 };
})(window.MS);


// spatial

/* Botanical spacing in real leaf units; no loose foliage sprites.
   Uses deterministic spatial hashing, broad-phase circles and distances from
   woody axes. A small contact overlap is allowed, dense collisions are not. */
window.MS=window.MS||{};
((M)=>{
 'use strict';
 M.makeSpatialField=(clustered=false)=>{
   const size=48,buckets=new Map(),axes=[],woodSegments=[];
   const ix=x=>Math.floor(x/size),key=(x,y)=>x+','+y;
   const register=(p,r,group)=>{
     const k=key(ix(p.x),ix(p.y));
     if(!buckets.has(k))buckets.set(k,[]);
     buckets.get(k).push({x:p.x,y:p.y,r,group});
   };
   const dist2=(p,a,b)=>{
     const dx=b.x-a.x,dy=b.y-a.y,ll=dx*dx+dy*dy||1;
     const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/ll));
     return (p.x-a.x-t*dx)**2+(p.y-a.y-t*dy)**2;
   };
   // Use every centerline segment for crossing tests; keep the existing
   // sparse broad-phase spacing field for leaf density.
   function addCrossWood(points,width){
     for(let i=1;i<(points?.length||0);i++){
       const a=points[i-1],b=points[i];
       woodSegments.push({a,b,r:Math.max(.7,width*.3),
         minX:Math.min(a.x,b.x),maxX:Math.max(a.x,b.x),
         minY:Math.min(a.y,b.y),maxY:Math.max(a.y,b.y)});
     }
   }
   return {
     register,addCrossWood,
     addWood(points,width,group,registerCross=true){
       if(!points?.length)return;
       if(registerCross)addCrossWood(points,width);
       for(let i=0;i<points.length-3;i+=3){
         axes.push({a:points[i],b:points[Math.min(i+3,points.length-1)],
           r:Math.max(.7,width*.3),group});
       }
     },
     // Reject real crossings outside the socket, not merely close approaches:
     // neighboring vascular tissue can run close for a short distance.
     crossesWood(points){
       if(!woodSegments.length||!points||points.length<2)return false;
       const root=points[0],eps=1e-6;
       for(let i=0;i<points.length-1;i++){
         const a=points[i],b=points[i+1],dx=b.x-a.x,dy=b.y-a.y,
           minX=Math.min(a.x,b.x),maxX=Math.max(a.x,b.x),
           minY=Math.min(a.y,b.y),maxY=Math.max(a.y,b.y);
         for(const axis of woodSegments){
           if(maxX<axis.minX||minX>axis.maxX||maxY<axis.minY||minY>axis.maxY)continue;
           const c=axis.a,d=axis.b,sx=d.x-c.x,sy=d.y-c.y,det=dx*sy-dy*sx;
           if(Math.abs(det)<eps)continue;
           const x=c.x-a.x,y=c.y-a.y,t=(x*sy-y*sx)/det,u=(x*dy-y*dx)/det;
           if(t < -eps || t > 1+eps || u < -eps || u > 1+eps)continue;
           // Only the genuine root collar may meet the host. A crossing
           // later on the same path must not inherit that exemption.
           const hit={x:a.x+dx*t,y:a.y+dy*t},collar=Math.max(3,axis.r+2);
           if(dist2(root,c,d)<=collar*collar&&M.distance(hit,root)<=collar)continue;
           return true;
         }
       }
       return false;
     },
     accept(p,r,{group='',density=50,anchor=null}={}){
       const near=Math.ceil((r+60)/size),x=ix(p.x),y=ix(p.y);
       const crowdFactor=1.04-M.clamp((Number(density)-35)/100,0,.45)*.08;
       for(let a=x-near;a<=x+near;a++)for(let b=y-near;b<=y+near;b++){
         for(const old of buckets.get(key(a,b))||[]){
           const dx=p.x-old.x,dy=p.y-old.y;
           const threshold=(r+old.r)*crowdFactor*(old.group===group?(clustered?.69:.92):1.04);
           if(dx*dx+dy*dy < threshold*threshold)return false;
         }
       }
       // Blade centers cannot sit on a large woody axis; stems and leaves
       // may touch around their authentic attachment points.
       for(const axis of axes){
         const reach=Math.min(18,axis.r+Math.max(6,r*.42));
         if(dist2(p,axis.a,axis.b)<reach*reach){
           if(anchor&&axis.group===group&&dist2(anchor,axis.a,axis.b)<14*14){
             // Leaf genuinely begins on this branch; do not falsely reject it
             // because the petiole intersects the branch at its socket.
             if(dist2(p,axis.a,axis.b)<(axis.r+2.5)**2)return false;
           } else return false;
         }
       }
       register(p,r,group);
       return true;
     }
   };
 };
})(window.MS);


// drawing

/* Pass 5: user-defined growth paths. Coordinates stay in SVG's 850x1000 viewBox.
   The tool is inert until drawing is explicitly enabled. No external libraries. */
window.MS=window.MS||{};
((M)=>{
  'use strict';
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const linear=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  // Distinct captured strokes represent separate main stems. Each becomes 101
  // evenly spaced samples, with continuous tangents and t from 0 to 1.
  M.resampleStroke=(raw,count=100)=>{
    if(!Array.isArray(raw)||raw.length<2)return [];
    const finite=raw.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)).map(p=>({x:M.clamp(p.x,4,M.W-4),y:M.clamp(p.y,4,M.H-4)}));
    if(finite.length<2)return [];
    const unique=[finite[0]];
    for(const p of finite.slice(1)) if(dist(p,unique[unique.length-1])>1.5)unique.push(p);
    if(unique.length<2)return [];
    // Chaikin corner cutting gives a calm, brushlike line while respecting the
    // initial and final roots. Softening is applied only once per generation.
    let smooth=unique;
    for(let pass=0;pass<2;pass++){
      const next=[smooth[0]];
      for(let i=0;i<smooth.length-1;i++){
        next.push(linear(smooth[i],smooth[i+1],.25),linear(smooth[i],smooth[i+1],.75));
      }
      next.push(smooth[smooth.length-1]);smooth=next;
    }
    const distance=[0];
    for(let i=1;i<smooth.length;i++)distance.push(distance[i-1]+dist(smooth[i-1],smooth[i]));
    const total=distance[distance.length-1];
    if(total<55)return [];
    let k=1;
    const result=Array.from({length:count+1},(_,i)=>{
      const goal=total*i/count;
      while(k<distance.length-1&&distance[k]<goal)k++;
      const section=Math.max(1e-7,distance[k]-distance[k-1]);
      return {...linear(smooth[k-1],smooth[k],M.clamp((goal-distance[k-1])/section,0,1)),t:i/count};
    });
    for(let i=0;i<result.length;i++){
      const a=result[Math.max(0,i-1)],b=result[Math.min(result.length-1,i+1)];
      result[i].tng=M.unit({x:b.x-a.x,y:b.y-a.y});
    }
    return result;
  };
  M.drawnStems=(strokes,r)=>{
    const bounds={x:36,y:36,w:M.W-72,h:M.H-72};
    return (strokes||[]).slice(0,4).map((raw,i)=>{
      const naturalPoints=M.resampleStroke(raw,100);
      if(!naturalPoints.length)return null;
      const a=naturalPoints[0],d=naturalPoints[100];
      const b=naturalPoints[33],c=naturalPoints[66];
      const xs=naturalPoints.map(p=>p.x),ys=naturalPoints.map(p=>p.y),pad=70;
      return {id:i+1,a,b,c,d,major:i<2,side:i%2?-1:1,
        width:r.between(i<2?12:8,i<2?19:12),
        box:{x:Math.min(...xs)-pad,y:Math.min(...ys)-pad,w:Math.max(...xs)-Math.min(...xs)+pad*2,h:Math.max(...ys)-Math.min(...ys)+pad*2},
        guideAmount:0,guidePoints:null,naturalPoints,
        userDrawn:true};
    }).filter(Boolean).map(s=>({...s,bounds}));
  };
  M.strokePath=points=>points.map((p,i)=>(i?'L':'M')+M.vec(p.x,p.y)).join('');
})(window.MS);


// architecture

/* Species-led growth architecture — each organism has its own stem topology.
   The chosen layout can bias the silhouette, but it must not replace the
   species' habit with a generic pair of upright branches. */
window.MS=window.MS||{};
((M)=>{
 'use strict';
 const P=(x,y)=>({x,y}),box=(x,y,w,h)=>({x,y,w,h});
 const sum=(a,b)=>P(a.x+b.x,a.y+b.y);
 const move=(p,dx=0,dy=0)=>P(p.x+dx,p.y+dy);
 const stems=[];
 function make(a,b,c,d,width,role='main',habit='branch'){
   return {a,b,c,d,width,major:role==='main',role,character:habit};
 }
 const rand=(r,a)=>r.between(-a,a);
 function crown(r,x=425,y=895){return P(x+rand(r,32),y+rand(r,23));}
 const shrub=(r,{baseX=420,count=3,spread=245,endY=210,width=12,bend=.26,habit='shrub'})=>{
   const root=crown(r,baseX,922),out=[];
   for(let i=0;i<count;i++){
     const k=count===1?0:(i/(count-1)*2-1),end=P(root.x+k*spread+rand(r,49),endY+rand(r,80)+Math.abs(k)*70);
     const a=move(root,k*7+rand(r,2),rand(r,2));
     const b=P(root.x+k*spread*.24+rand(r,16),root.y-220+rand(r,24));
     const c=P(end.x-k*spread*bend*.55+rand(r,28),end.y+194+rand(r,32));
     out.push(make(a,b,c,end,width*(i===Math.floor(count/2)?1.2:r.between(.72,.96)),i===0||i===Math.floor(count/2)?'main':'lateral',habit));
   }
   return out;
 };
 const forms={
   holly(r){
     return shrub(r,{count:3,spread:190,endY:215,width:12.5,bend:.18,habit:'dense-woody'});
   },
   hazel(r){
     return shrub(r,{count:r.int(4,5),spread:290,endY:160,width:7.7,bend:.32,habit:'arching-coppice'});
   },
   hawthorn(r){
     const root=crown(r,415,931),middle=P(423+rand(r,50),160+rand(r,40));
     return [
       make(root,P(325,680),P(475,375),middle,15,'main','thorn-tree'),
       make(P(386,625),P(225,560),P(180,390),P(105+rand(r,40),315),6.2,'lateral','thorn-tree'),
       make(P(442,510),P(580,470),P(645,335),P(720+rand(r,32),277),5.7,'lateral','thorn-tree')
     ];
   },
   oak(r){
     const root=crown(r,390,948),tip=P(410+rand(r,40),145+rand(r,40));
     return [
       make(root,P(root.x-10,690),P(460,335),tip,26,'main','oak-trunk'),
       make(P(396,620),P(270,575),P(170,368),P(120+rand(r,40),295),12,'lateral','oak-limb'),
       make(P(431,495),P(580,435),P(670,265),P(722+rand(r,25),225),11,'lateral','oak-limb'),
       make(P(409,380),P(280,280),P(245,205),P(210+rand(r,45),140),7,'lateral','oak-limb')
     ];
   },
   ivy(r){
     const root=P(160+rand(r,45),900+rand(r,25));
     return [
       make(root,P(60,580),P(530,565),P(560+rand(r,50),132),5.3,'main','creeper'),
       make(P(300,615),P(525,615),P(655,415),P(686,276+rand(r,33)),3.4,'lateral','trailing'),
       make(P(320,575),P(175,420),P(55,255),P(130+rand(r,50),135),3.1,'lateral','climbing')
     ];
   },
   honeysuckle(r){
     const root=crown(r,419,928);
     const tip=P(452+rand(r,55),154+rand(r,38));
     return [
       make(root,P(315+rand(r,24),666),P(510+rand(r,28),368),tip,5.3,'main','twining'),
       make(P(410,612),P(290,532),P(208,354),P(167+rand(r,48),260+rand(r,36)),3.25,'lateral','twining'),
       make(P(450,474),P(577,425),P(654,320),P(682+rand(r,33),251+rand(r,29)),2.7,'lateral','twining')
     ];
   },
   bramble(r){
     const root=crown(r,415,910);
     return [
       make(root,P(90,625),P(170,250),P(70+rand(r,55),460+rand(r,65)),7.5,'main','arching-cane'),
       make(root,P(565,400),P(740,260),P(730+rand(r,42),545+rand(r,55)),7,'main','arching-cane'),
       make(root,P(300,410),P(525,220),P(520+rand(r,60),280),4.8,'lateral','arching-cane')
     ];
   },
   dogrose(r){
     const root=crown(r,412,918);
     return [
       make(root,P(175,645),P(145,345),P(65+rand(r,65),470),6.5,'main','rose-cane'),
       make(root,P(655,615),P(705,295),P(755+rand(r,32),470),6.0,'main','rose-cane'),
       make(root,P(270,515),P(375,255),P(450+rand(r,70),185),4.4,'lateral','rose-cane')
     ];
   },
   acanthus(r){
     const root=crown(r,425,915);
     return [
       make(root,P(275,610),P(250,325),P(310+rand(r,50),168),9,'main','acanthus'),
       make(root,P(550,615),P(600,290),P(605+rand(r,50),150),8,'main','acanthus'),
       make(root,P(190,710),P(120,570),P(115+rand(r,45),380),4.5,'lateral','acanthus')
     ];
   },
   fern(r){
     const root=crown(r,420,882),N=r.int(7,9),out=[];
     for(let i=0;i<N;i++){
       const a=-Math.PI+.18+i*(Math.PI-.36)/(N-1),distance=r.between(295,455);
       const end=P(root.x+Math.cos(a)*distance,root.y+Math.sin(a)*distance*1.75);
       const b=P(root.x+Math.cos(a)*distance*.24,root.y-150+Math.sin(a)*36);
       const c=P(root.x+Math.cos(a)*distance*.82,root.y+Math.sin(a)*distance*1.25-80);
       out.push(make(root,b,c,end,1.6,'frond','frond'));
     }
     return out;
   }
 };
 // The form selection stays meaningful, but acts as a global gesture rather
 // than replacing every species with the exact same skeletal arrangement.
 function arrange(axes,layout,r){
   const pivot=P(425,555);
   return axes.map((stem,i)=>{
     const mod=(p)=>{
       const rel=P(p.x-pivot.x,p.y-pivot.y);let x=rel.x,y=rel.y;
       // Layout gestures grow out of the SAME root. Earlier versions applied
       // different offsets even at the base, making paired botanical shoots
       // appear to be floating independently of each other.
       const maturity=Math.pow(M.clamp((960-p.y)/825,0,1),.9);
       if(layout==='diagonal')x+=(555-p.y)*.21*maturity;
       if(layout==='crescent')x+=Math.sign(x||((i%2)*2-1))*Math.sin(maturity*Math.PI*.87)*33*maturity;
       if(layout==='meander')x+=Math.sin((p.y/1000)*Math.PI*2.1+i*.55)*50*maturity;
       if(layout==='radiating')x+=rel.x*.13*maturity;
       if(layout==='cluster')x-=rel.x*.18*maturity;
       if(layout==='single')x-=rel.x*.09*maturity;
       return P(M.clamp(pivot.x+x+rand(r,2.8),24,826),M.clamp(pivot.y+y+rand(r,2.8),24,970));
     };
     const a=mod(stem.a),b=mod(stem.b),c=mod(stem.c),d=mod(stem.d);
     return {...stem,a,b,c,d};
   });
 }
 // R6: attached secondary stems are reconstructed from the actual parent
 // curve. The old translation of approximate control points could produce
 // backwards hooks, false joins, and occasional self-crossings.
 function connectLaterals(axes,species){
   if(!['oak','hawthorn','ivy','honeysuckle','acanthus'].includes(species))return axes;
   const main=axes.find(st=>st.role==='main');
   if(!main)return axes;
   const pts=M.wave(main.a,main.b,main.c,main.d,100).slice(12,91);
   return axes.map(st=>{
     if(st===main||st.role!=='lateral')return st;
     let nearest=pts[0],best=Infinity;
     for(const p of pts){
       const d=(p.x-st.a.x)**2+(p.y-st.a.y)**2;
       if(d<best){best=d;nearest=p;}
     }
     const dx=st.d.x-nearest.x,dy=st.d.y-nearest.y;
     const distance=Math.hypot(dx,dy);
     if(distance<65||distance>710)return st;
     const dir=M.unit(P(dx,dy));
     const parent=M.unit(nearest.tng||P(0,-1));
     const depart=M.unit(P(dir.x*.87+parent.x*.13,dir.y*.87+parent.y*.13));
     const normal=P(-dir.y,dir.x);
     const shoulder=Math.min(20,distance*.038)*(st.side||1);
     const b=P(nearest.x+depart.x*distance*.26+normal.x*shoulder,
               nearest.y+depart.y*distance*.26+normal.y*shoulder);
     const c=P(st.d.x-dir.x*distance*.24+normal.x*shoulder*.30,
               st.d.y-dir.y*distance*.24+normal.y*shoulder*.30);
     return {...st,a:P(nearest.x,nearest.y),b,c};
   });
 }
 M.makeSpeciesAxes=(species,layout,r)=>{
   const key=species==='hybrid'?'acanthus':species;
   const form=forms[key];
   if(!form)return null;
   return connectLaterals(arrange(form(r),layout,r),key).map((st,i)=>{
     const pts=M.wave(st.a,st.b,st.c,st.d,30),xs=pts.map(p=>p.x),ys=pts.map(p=>p.y),pad=85;
     const area=box(Math.min(...xs)-pad,Math.min(...ys)-pad,Math.max(...xs)-Math.min(...xs)+2*pad,Math.max(...ys)-Math.min(...ys)+2*pad);
     return {...st,id:i+1,side:i%2?-1:1,box:area};
   });
 };
})(window.MS);


// composition

/* Botanical-only composition planner. Every layout changes the actual growth
   axes, root count and curve structure; nothing reserves room for letters.
   Pass 5: stronger specimen hierarchy, cleaner framing, and more authored
   silhouettes so outputs feel composed rather than merely procedural. */
window.MS=window.MS||{};
((M)=>{
  'use strict';
  const P=(x,y)=>({x,y}),box=(x,y,w,h)=>({x,y,w,h});
  const clampPt=(p,b)=>P(M.clamp(p.x,b.x,b.x+b.w),M.clamp(p.y,b.y,b.y+b.h));
  const STAGE=box(62,54,726,888);
  function curveBox(a,b,c,d){
    const pts=M.wave(a,b,c,d,34),x=pts.map(p=>p.x),y=pts.map(p=>p.y),padding=78;
    return box(Math.min(...x)-padding,Math.min(...y)-padding,Math.max(...x)-Math.min(...x)+padding*2,Math.max(...y)-Math.min(...y)+padding*2);
  }
  function axis(a,d,side,id,r,opts={}){
    const dx=d.x-a.x,dy=d.y-a.y,normal=M.normal(M.unit({x:dx,y:dy}));
    const bend=opts.bend??r.between(72,154);
    const sign=side;
    const first=(opts.first??.66)*bend*sign;
    const second=(opts.second??r.choose([-.82,.62,1.07]))*bend*sign;
    const b=clampPt(P(a.x+dx*.27+normal.x*first,a.y+dy*.26+normal.y*first),STAGE);
    const c=clampPt(P(a.x+dx*.73+normal.x*second,a.y+dy*.74+normal.y*second),STAGE);
    return {
      id,a,b,c,d,side,
      major:opts.major!==false,
      width:opts.major===false?r.between(7,11):r.between(12,20),
      box:curveBox(a,b,c,d),
      character:opts.character||'wandering',
      emphasis:opts.emphasis||1
    };
  }
  const designs={
    single(r){
      const root=P(r.between(290,405),r.between(900,946));
      const tip=P(r.between(395,565),r.between(104,198));
      return [
        axis(root,tip,r.chance(.55)?1:-1,1,r,{bend:r.between(134,212),first:r.between(.88,1.18),second:r.between(-1.02,-.62),character:'hero',emphasis:1.35})
      ];
    },
    crescent(r){
      const crown=P(r.between(350,460),r.between(868,926));
      const leftRoot=P(crown.x-r.between(5,26),crown.y+r.between(-8,8));
      const rightRoot=P(crown.x+r.between(5,26),crown.y+r.between(-8,8));
      return [
        axis(leftRoot,P(r.between(188,322),r.between(144,268)),1,1,r,{first:1.07,second:-.54,bend:r.between(106,172),character:'hero',emphasis:1.18}),
        axis(rightRoot,P(r.between(544,708),r.between(152,294)),-1,2,r,{first:.82,second:-.94,bend:r.between(96,162),character:'support',emphasis:.94})
      ];
    },
    diagonal(r){
      return [
        axis(P(r.between(126,210),r.between(858,938)),P(r.between(612,740),r.between(114,194)),1,1,r,{first:.92,second:-.82,bend:r.between(98,164),character:'sweep',emphasis:1.16}),
        axis(P(r.between(310,408),r.between(860,934)),P(r.between(250,370),r.between(310,468)),-1,2,r,{major:false,first:.92,second:-1.02,bend:r.between(92,152),character:'echo',emphasis:.78})
      ];
    },
    radiating(r){
      const root=P(r.between(350,446),r.between(792,910));
      const destinations=[[126,256],[332,124],[560,146],[734,334]];
      return Array.from({length:4},(_,i)=>{
        const [tx,ty]=destinations[i];
        return axis(
          P(root.x+r.between(-28,28),root.y+r.between(-20,20)),
          P(tx+r.between(-44,44),ty+r.between(-44,44)),
          i<2?-1:1,
          i+1,
          r,
          {major:i<2,bend:r.between(66,122),first:r.between(.92,1.12),second:r.between(-.92,-.58),character:i===1?'hero':'crown',emphasis:i===1?1.2:.92}
        );
      });
    },
    meander(r){
      return [
        axis(P(r.between(108,190),r.between(864,946)),P(r.between(528,684),r.between(138,224)),1,1,r,{first:1.42,second:-1.22,bend:r.between(138,220),character:'meander',emphasis:1.18}),
        axis(P(r.between(346,424),r.between(850,920)),P(r.between(532,690),r.between(256,418)),-1,2,r,{major:false,first:-1.28,second:1.14,bend:r.between(98,172),character:'counter',emphasis:.82})
      ];
    },
    cluster(r){
      const center=P(r.between(350,462),r.between(782,890));
      const tips=[[150,276],[344,126],[532,166],[706,378]];
      return Array.from({length:4},(_,i)=>{
        const [x,y]=tips[i];
        return axis(
          P(center.x+r.between(-54,54),center.y+r.between(-34,38)),
          P(x+r.between(-50,50),y+r.between(-48,48)),
          i%2?1:-1,
          i+1,
          r,
          {major:i<2,bend:r.between(78,136),first:r.between(.96,1.15),second:r.between(-.86,-.46),character:i===0?'hero':'thicket',emphasis:i===0?1.18:.88}
        );
      });
    }
  };

  const speciesAffinities={
    holly:['single','crescent','radiating'],
    hazel:['crescent','cluster','single'],
    ivy:['meander','diagonal','crescent'],
    hawthorn:['radiating','cluster','crescent'],
    oak:['single','radiating','cluster'],
    dogrose:['crescent','single','cluster'],
    honeysuckle:['meander','diagonal','crescent'],
    bramble:['cluster','crescent','diagonal'],
    fern:['radiating','single','crescent'],
    acanthus:['single','radiating','meander'],
    hybrid:['single','crescent','meander']
  };
  const surpriseLayouts=['single','crescent','meander','radiating','cluster','crescent','diagonal','radiating','crescent'];

  function displayedStems(stems,layout){
    const limits={single:1,crescent:2,diagonal:2,meander:2,radiating:4,cluster:4};
    if(layout==='single'){
      const main=stems.find(st=>st.major)||stems[0];
      if(!main)return [];
      // A tree with only its trunk is not a plant. Keep its primary limbs
      // even when the overarching folio is a single-specimen silhouette.
      const tree=['oak-trunk','thorn-tree','acanthus'].includes(main.character);
      return tree?[main,...stems.filter(st=>st!==main&&st.role==='lateral').slice(0,2)]:[main];
    }
    return stems.slice(0,limits[layout]||stems.length);
  }
  // Screen-space silhouette evaluation, before expensive leaves are painted.
  // Score only the axes that actually survive the selected growth pattern;
  // favor one legible gesture and supporting growth, not the widest tangle.
  function stemLayoutScore(stems, species, layout){
    if(!stems?.length)return -1e9;
    const samples=stems.map(st=>M.wave(st.a,st.b,st.c,st.d,32));
    const pts=samples.flat();
    const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);
    const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
    const w=maxX-minX,h=maxY-minY,cx=(minX+maxX)/2,cy=(minY+maxY)/2;
    const ratio=w/Math.max(h,1);
    const desiredRatio=['ivy','honeysuckle','bramble','dogrose','fern'].includes(species)?.79:.67;
    const targetWidth=layout==='single'?258:layout==='meander'?500:layout==='cluster'?540:515;
    const targetHeight=layout==='single'?690:layout==='radiating'?615:660;
    const coverage=Math.abs(w-targetWidth)/targetWidth + Math.abs(h-targetHeight)/targetHeight;
    const center=(Math.abs(cx-425)/415)*.62 + (Math.abs(cy-510)/490)*.47;
    const shape=Math.abs(ratio-desiredRatio)*.53;
    const areaPenalty=Math.max(0,.13-(w*h)/(M.W*M.H))*2.4;
    // A branch silhouette needs a strong continuous hero. Unrooted tiny
    // fragments and near-identical parallel canes feel like accidental drafts.
    const length=p=>p.slice(1).reduce((sum,v,i)=>sum+M.distance(v,p[i]),0);
    const lengths=samples.map(length);
    const main=stems.map((st,i)=>st.major?lengths[i]:0);
    const hero=Math.max(...main,0);
    const hierarchy=hero>0 ? Math.max(0,.49-hero/(lengths.reduce((a,b)=>a+b,0)||1))*1.1 : .4;
    let crossings=0,parallel=0;
    const lineHit=(a,b,c,d)=>{
      const cross=(u,v)=>u.x*v.y-u.y*v.x;
      const ab={x:b.x-a.x,y:b.y-a.y},cd={x:d.x-c.x,y:d.y-c.y};
      const den=cross(ab,cd);if(Math.abs(den)<.001)return false;
      const ac={x:c.x-a.x,y:c.y-a.y},t=cross(ac,cd)/den,u=cross(ac,ab)/den;
      return t>.07&&t<.93&&u>.07&&u<.93;
    };
    for(let i=0;i<samples.length;i++)for(let j=i+1;j<samples.length;j++){
      const a=samples[i],b=samples[j];
      // Intersections very close to shared roots are botanically plausible.
      for(let x=5;x<a.length-1;x+=2)for(let y=5;y<b.length-1;y+=2){
        if(lineHit(a[x],a[x+1],b[y],b[y+1]))crossings++;
      }
      let paired=0;
      for(let k=8;k<29;k+=4){
        const q=a[k];let closest=Infinity;
        for(let m=8;m<29;m+=3)closest=Math.min(closest,M.distance(q,b[m]));
        if(closest<29)paired++;
      }
      parallel+=paired;
    }
    const crossingsWeight=['ivy','honeysuckle','bramble'].includes(species)?.04:.15;
    const overlap=crossings*crossingsWeight + parallel*.115;
    // A disconnected woody side-branch receives a large penalty. This only
    // applies to named lateral limbs; shrubs can grow from several close roots.
    let disconnect=0;
    for(let i=0;i<stems.length;i++)if(stems[i].role==='lateral'){
      const closest=samples.some((line,j)=>i!==j&&line.some(p=>M.distance(p,stems[i].a)<19));
      if(!closest)disconnect+=.7;
    }
    const borderPenalty=Math.max(0,90-minX)/100+Math.max(0,maxX-760)/100+
      Math.max(0,78-minY)/95+Math.max(0,maxY-944)/95;
    return 5 - coverage*.95 - center - shape - areaPenalty - hierarchy -
      overlap - disconnect - borderPenalty*.5;
  }
  function pickNaturals(s,selection,architectureSpecies){
    const list=Object.keys(designs);
    const preferred=(speciesAffinities[s.species]||surpriseLayouts).filter(v=>list.includes(v));
    const explicit=list.includes(s.pattern)&&s.pattern!=='random';
    const layouts=explicit ? [selection] : [...new Set([selection,...preferred])].slice(0,4);
    const candidates=[];
    layouts.forEach((layout,layoutIndex)=>{
      for(let i=0;i<5;i++){
        const rr=M.rng(M.childSeed(Number(s.seed)>>>0||1,0x71f200 + layoutIndex*37 + i*101));
        const natural=(M.makeSpeciesAxes && M.makeSpeciesAxes(architectureSpecies,layout,rr)) || designs[layout](rr);
        const actual=displayedStems(natural,layout);
        candidates.push({layout,stems:natural,score:stemLayoutScore(actual,architectureSpecies,layout)});
      }
    });
    // Preserve deterministic variation: rank good candidates, then let the
    // seed choose among genuinely viable top silhouettes rather than locking
    // every species to one maximally-wide template.
    candidates.sort((a,b)=>b.score-a.score);
    const top=candidates.filter(c=>c.score>=candidates[0].score-.07).slice(0,3);
    const selectR=M.rng(M.childSeed(Number(s.seed)>>>0||1,0x5c0a7d13));
    return top.length>1?selectR.choose(top):candidates[0] || {layout:selection,stems:designs[selection](M.rng(M.childSeed(Number(s.seed)>>>0||1,1901)))};
  }

  M.plan=(s,r)=>{
    if(s.drawnPaths?.length){
      const stems=M.drawnStems(s.drawnPaths,r);
      if(stems.length)return {mode:'botanical',layout:'hand-drawn',structure:'hand-drawn',
        construction:null,conform:0,bounds:box(8,8,M.W-16,M.H-16),
        focal:{x:-10000,y:-10000,rx:1,ry:1},stems,knots:[],compartments:[],weaveStem:-1};
    }
    const list=Object.keys(designs);
    const preferred=speciesAffinities[s.species]||surpriseLayouts;
    const selection=list.includes(s.pattern)&&s.pattern!=='random'
      ? s.pattern
      : r.choose([...preferred,...surpriseLayouts]);

    const architectureSpecies=s.species==='random'
      ? r.choose(['dogrose','honeysuckle','hazel','bramble','hawthorn','ivy','holly'])
      : s.species;
    const best=pickNaturals(s,selection,architectureSpecies);
    const selectionResolved=best.layout||selection;
    const natural=best.stems;
    const construction=M.constructGuides(s.geometry||'random',r);
    const amount=M.clamp(Number(s.conform??55)/100,0,1);
    let chosen=displayedStems(natural,selectionResolved);
    const radial=construction.name==='gothic-radial';
    const arch=['ogee','gothic-pointed'].includes(construction.name);
    const order=chosen.slice().sort((a,b)=>a.d.x-b.d.x);
    const guideRails=chosen.map((axis,i)=>{
      const rank=order.indexOf(axis),side=chosen.length===1?1:2*rank/(chosen.length-1)-1;
      const kind=construction.name,rails=construction.rails;
      if(arch&&side)return rails[side>0?1:0];
      return Array.from({length:101},(_,j)=>{
        const t=j/100,y=925-735*t;
        if(radial){
          const a=-Math.PI/2+2*Math.PI*(rank-(chosen.length-1)/2)/chosen.length+.16*Math.sin(i*7)
             +(architectureSpecies==='fern'?.49:.2)*Math.sin(t*2.25+i*.5);
          const reach=(architectureSpecies==='fern'?305:342)*(1+.13*Math.sin(i*12.72));
          return {x:425+reach*t*Math.cos(a),y:492+reach*t*Math.sin(a)};
        }
        if(kind==='gothic-quatrefoil'&&side){
          const a=Math.PI*(.5-Math.sign(side)*t),d=250*(1+.22*Math.cos(4*a));
          return {x:425+d*Math.cos(a),y:520+1.29*d*Math.sin(a)};
        }
        if(kind==='anglo-fret'){
          const step=k=>.5+.5*Math.tanh((t-k)*19);
          return {x:425+side*(110+155*step(.32)-145*step(.6)+100*step(.82)),y};
        }
        if(arch||['gothic-quatrefoil','celtic-double-spiral'].includes(kind))
          return {x:425+(kind==='celtic-double-spiral'?45:15)*Math.sin(6*t),y};
        const rail=rails[i%rails.length];return rail[Math.round(t*(rail.length-1))];
      });
    });
    construction.rails=guideRails;
    const stems=chosen.map((source,i)=>({
      ...source,
      id:i+1,
      side:source.side||((i%2)?-1:1),
      guidePoints:guideRails[i],
      naturalPoints:M.wave(source.a,source.b,source.c,source.d,100),
      guideAmount:amount,
      guideIndex:i
    }));
    return {mode:'botanical',layout:selectionResolved,structure:construction.name,construction,conform:amount,architectureSpecies,
      bounds:box(54,58,742,894),focal:{x:-10000,y:-10000,rx:1,ry:1},
      stems,knots:[],compartments:[],weaveStem:-1};
  };
})(window.MS);


// species

/* Species atlas: morphology and reproductive motifs, not independently chosen leaves.
   Each stem receives ONE profile. Hybrid mode switches profiles only between whole
   side-shoots; random mode switches only between independent primary stems. */
window.MS=window.MS||{};
((M)=>{
 'use strict';
 const V=M.vec, n=M.n, P=(x,y)=>({x,y});
 const Q=(a,d)=>P(Math.cos(a)*d,Math.sin(a)*d);
 const sum=(a,b)=>P(a.x+b.x,a.y+b.y);
 const close=pts=>M.poly(pts);
 const mix=(a,b,t)=>M.mix(a,b,t);
 M.speciesProfiles={
   holly:{name:'holly',habit:'upright',leaf:'holly',bark:'#67503c',tint:'#52744d',scale:1.02,leafScale:1.25,frequency:1.14,shootDensity:1.24,shootScale:.82,tertiary:.73,angle:.80,twigs:1.1,evergreen:true,fruit:'holly'},
   hazel:{name:'hazel',habit:'arching',leaf:'hazel',bark:'#80634b',tint:'#7b885d',scale:1.12,leafScale:1.09,frequency:1.0,shootDensity:.92,shootScale:1.04,tertiary:.70,angle:1.16,twigs:1.22,evergreen:false,fruit:'hazel'},
   ivy:{name:'ivy',habit:'climbing',leaf:'ivy',bark:'#69563d',tint:'#426f5d',scale:1.03,leafScale:1.05,frequency:1.16,shootDensity:1.15,shootScale:1.15,tertiary:.63,angle:1.0,twigs:.85,evergreen:true,fruit:'ivy'},
   hawthorn:{name:'hawthorn',habit:'angular',leaf:'hawthorn',bark:'#6d5242',tint:'#63815c',scale:.97,leafScale:1.13,frequency:1.20,shootDensity:1.35,shootScale:.88,tertiary:.80,angle:1.05,twigs:1.14,evergreen:false,fruit:'hawthorn'},
   oak:{name:'oak',habit:'heavy',leaf:'oak',bark:'#68513c',tint:'#687c4d',scale:1.22,leafScale:1.30,frequency:.88,shootDensity:.95,shootScale:1.04,tertiary:.52,angle:.92,twigs:.82,evergreen:false,fruit:'oak'},
   dogrose:{name:'dog rose',habit:'arching',leaf:'dogrose',bark:'#765743',tint:'#63845d',scale:1.12,leafScale:1.20,frequency:1.04,shootDensity:1.0,shootScale:1.10,tertiary:.8,angle:1.2,twigs:1.16,evergreen:false,fruit:'dogrose'},
   honeysuckle:{name:'honeysuckle',habit:'twining',leaf:'honeysuckle',bark:'#695445',tint:'#648c70',scale:1.05,leafScale:1.1,frequency:1.08,shootDensity:1.16,shootScale:.9,tertiary:.76,angle:1.12,twigs:1.06,evergreen:false,fruit:'honeysuckle'},
   bramble:{name:'bramble',habit:'arching',leaf:'bramble',bark:'#725640',tint:'#52795a',scale:1.11,leafScale:1.1,frequency:1.05,shootDensity:1.2,shootScale:1.11,tertiary:.94,angle:1.20,twigs:1.25,evergreen:false,fruit:'bramble'},
   fern:{name:'fern',habit:'fronds',leaf:'fern',bark:'#65513d',tint:'#668263',scale:1.25,leafScale:1.0,frequency:1.0,shootDensity:1.0,shootScale:1.0,tertiary:0,angle:.94,twigs:0,evergreen:false,fruit:'fern'},
   acanthus:{name:'acanthus',habit:'ornamental',leaf:'acanthus',bark:'#765b45',tint:'#73815e',scale:1.24,leafScale:1.25,frequency:.90,shootDensity:.78,shootScale:1.14,tertiary:.5,angle:1.06,twigs:.93,evergreen:true,fruit:'acanthus'}
 };
 M.speciesNames=Object.keys(M.speciesProfiles);
 M.chooseSpecies=(selected,r)=>M.speciesProfiles[selected]||M.speciesProfiles[r.choose(M.speciesNames)];
 M.wood=(sp,pal,age,r)=>{const a=mix(sp.bark,pal.ink,r.between(.06,.20)); return age==='new'?mix(a,sp.tint,.35):a;};
 M.leafPigment=(sp,season,pal,r,s={})=>{
   const future=s?.palette==='future';
   const seed=Number(s.seed)>>>0 || 1;
   const plate=(M.childSeed(seed,79)%1000)/1000;
   const plateCool=(plate<.38), plateWarm=(plate>.75);
   const family={holly:-.14,ivy:-.09,honeysuckle:.07,hazel:.13,oak:.05,
      hawthorn:.11,dogrose:.04,bramble:-.08,fern:-.02,acanthus:.08}[sp.leaf]||0;
   const plateFamily=M.childSeed(seed,551)%4;
   let base=M.mix(sp.tint,pal.green,future?.44:.32);
   if(future){
     // Four limited pigment editions: no leaf-by-leaf rainbow variation.
     if(plateFamily===0)base=M.mix(base,pal.green,.13);
     if(plateFamily===1)base=M.mix(base,pal.lapis,.26);
     if(plateFamily===2)base=M.mix(base,pal.ochre,.17);
     if(plateFamily===3)base=M.mix(base,pal.ink,.19);
   }
   // Ink, olive and mineral green are one edition of the same palette.
   let col=M.mix(base,plateCool?pal.lapis:plateWarm?pal.ochre:pal.ink,
      (future?.055:.035)+Math.abs(family)*.28);
   const depth=r.between(-.070,.092)+family*.35;
   col=depth>0 ? M.mix(col,pal.ink,depth) : M.mix(col,pal.light,-depth*.76);
   // A few displaced impressions are still botanical pigments, not unrelated swatches.
   if(future&&r.chance(.11))col=M.mix(col,plateCool?pal.lapis:pal.ochre,r.between(.08,.16));
   if(season==='spring')col=M.mix(col,pal.light,sp.evergreen?.045:.13);
   if(season==='autumn'&&!sp.evergreen){
     const autumn=M.mix(pal.ochre,pal.vermillion,.13);
     col=M.mix(col,autumn,r.chance(.17)?r.between(.38,.57):r.between(.13,.28));
   }
   if(season==='winter')col=M.mix(col,sp.evergreen?pal.ink:pal.ochre,sp.evergreen?.09:.37);
   return col;
 };
 // Anatomical leaf atlas. Every closed contour has one continuous edge.
 // Earlier Gaussian "teeth" produced needle-like artificial lobes, and the
 // Catmull spline overshot sharp sinuses to form the white loops seen in SVG.
 // These profiles keep the primary axis monotone and deliberately control
 // every lobe, sinus and tooth rather than perturbing arbitrary vertices.
 const S=(x,y)=>M.vec(x,y);
 const bell=(t,p=.75)=>Math.pow(Math.max(0,Math.sin(Math.PI*t)),p);
 const bump=(t,c,w)=>Math.exp(-Math.pow((t-c)/w,2));
 const teeth=(t,count,phase)=>Math.pow(Math.max(0,Math.sin(Math.PI*(t*count+phase))),7);
 const pathPoints=pts=>pts.map((p,i)=>`${i?'L':'M'}${S(p.x,p.y)}`).join('')+'Z';
 function blade(kind,len,r,s){
   const orn=M.ornamentInfluence?.({leaf:kind},s)||0;
   const asym=r.between(-.14,.14),phase=r.between(0,Math.PI*2);
   const proportion=r.between(.91,1.11),lean=r.between(-.045,.045);
   const edgeRhythm=r.between(.75,1.36),edgePhase=r.between(-2,2),curl=r.between(-.038,.038);

   // Ivy is a palmate, three-to-five-lobed leaf, not an angular serrated oval.
   // Explicit curved connections prevent intersections and flying spear points.
   if(kind==='ivy'){
     // Illuminated ivy: three pointed principal lobes and two minor basal horns.
     // Curved shoulders resolve into deliberate Gothic cusps; no repeated star polygons.
     const point=(x,y)=>S(x*len,(y*proportion*(y<0?1+asym:1-asym)+lean*Math.sin(Math.PI*x))*len);
     const P=point;
     return `M${P(0,0)}`+
       `C${P(.06,-.045)} ${P(.105,-.145)} ${P(.115,-.237)}`+
       `C${P(.15,-.245)} ${P(.197,-.216)} ${P(.247,-.179)}`+
       `C${P(.29,-.246)} ${P(.37,-.341)} ${P(.45,-.462)}`+
       `C${P(.515,-.423)} ${P(.535,-.335)} ${P(.548,-.238)}`+
       `C${P(.65,-.252)} ${P(.785,-.161)} ${P(1,0)}`+
       `C${P(.785,.161)} ${P(.65,.252)} ${P(.548,.238)}`+
       `C${P(.535,.335)} ${P(.515,.423)} ${P(.45,.462)}`+
       `C${P(.37,.341)} ${P(.29,.246)} ${P(.247,.179)}`+
       `C${P(.197,.216)} ${P(.15,.245)} ${P(.115,.237)}`+
       `C${P(.105,.145)} ${P(.06,.045)} ${P(0,0)}Z`;
   }

   const sample=(t,side)=>{
     // Each plant has one recognizable outline. Shapes are sampled on a
     // monotone midrib: variations move the shoulders, not individual points.
     const e=bell(t,.76),uneven=1+side*asym*.30;
     let w=0;
     switch(kind){
       case 'holly':{
         // Subtle marginal spines carried by a broad evergreen lamina.
         w=.278*bell(t,.67)*(1.04-.16*t);
         const nodes=side<0?[.25,.51,.76]:[.29,.54,.78];
         w+=.072*nodes.reduce((z,c)=>z+bump(t,c,.023),0);
         w-=.015*[.40,.64].reduce((z,c)=>z+bump(t,c,.052),0);
         break;
       }
       case 'hazel':{
         // Broad ovate/cordate body, gently serrated, rounded shoulders.
         w=.345*bell(t,.58)*(1.18-.26*t)+.027*bump(t,.115,.085);
         w+=.013*bell(t,.7)*teeth(t,11,phase*.05);
         break;
       }
       case 'oak':{
         // Four small rounded oak lobes and shallow protected sinuses.
         w=.143*bell(t,.71)+.146*[.23,.43,.62,.80].reduce((z,c,i)=>
            z+[.76,1.0,.94,.61][i]*bump(t,c+side*asym*.025,.096),0);
         w-=.036*[.33,.53,.72].reduce((z,c)=>z+bump(t,c,.051),0);
         break;
       }
       case 'hawthorn':{
         // Three broad shallow lobes, with small taper toward the apex.
         w=.164*bell(t,.72)+.112*[.27,.50,.72].reduce((z,c,i)=>
            z+[1.05,.90,.62][i]*bump(t,c+side*asym*.03,.107),0);
         break;
       }
       case 'acanthus':{
         // Long, softly incised acanthus lobes, not a zig-zag silhouette.
         w=.177*bell(t,.74)+.117*[.20,.39,.59,.77].reduce((z,c,i)=>
            z+[.79,1.02,.91,.70][i]*bump(t,c+side*asym*.022,.090),0);
         w-=.026*[.30,.49,.69].reduce((z,c)=>z+bump(t,c,.052),0);
         break;
       }
       case 'dogrose':w=.273*bell(t,.72)*(1.09-.15*t)+.0055*e*teeth(t,12,.23);break;
       case 'bramble':w=.294*bell(t,.68)*(1.12-.16*t)+.0075*e*teeth(t,12,.18);break;
       case 'honeysuckle':w=.315*bell(t,.81)*(1.09-.11*t);break;
       case 'fern':w=.125*bell(t,.91);break;
       default:w=.29*e;
     }
     const breathing=1+.017*Math.sin(t*6.4+phase)+.008*Math.sin(t*13.7+edgePhase);
     w=Math.max(0,w*proportion*uneven*breathing*(1+orn*.14));
     // Continuous shallow hand variation, never discontinuous pixel/triangles.
     const tremor=.0026*e*Math.sin(t*15.3+phase+side*.4);
     return {x:len*(t+curl*.42*Math.sin(Math.PI*t)**2),
       y:len*(side*(w+tremor)+lean*.45*Math.sin(Math.PI*t))};
   };
   const N=kind==='holly'?160:kind==='hazel'||kind==='bramble'?144:112;
   const upper=[],lower=[];
   for(let i=0;i<=N;i++){
     const t=i/N;
     upper.push(sample(t,-1));lower.push(sample(t,1));
   }
   // Dense, monotone polylines avoid Bézier overshoot at the sinus. The
   // rendered contour is smooth at normal scale; holly retains visible spines.
   return pathPoints([...upper,...lower.slice(1,-1).reverse()]);
 }
 function leafVeins(kind,size,color,pal,r,s={}){
   const ink=M.mix(color,pal.ink,.57),ochre=M.mix(color,pal.ochre,.38);
   const deep=M.mix(color,pal.ink,.70),lit=M.mix(color,pal.light,.33);
   const ornamental=M.ornamentInfluence?.({leaf:kind},s)||0;
   // Direction and branching respond to each family's morphology.
   const anatomy={
     ivy:{nodes:[.22,.37,.57],reach:.28,tip:.93,dx:.11},
     holly:{nodes:[.18,.39,.61,.80],reach:.21,tip:.96,dx:.08},
     hazel:{nodes:[.16,.29,.42,.55,.69,.81],reach:.32,tip:.91,dx:.12},
     oak:{nodes:[.14,.34,.53,.71],reach:.28,tip:.94,dx:.09},
     hawthorn:{nodes:[.19,.44,.69],reach:.28,tip:.95,dx:.09},
     acanthus:{nodes:[.15,.31,.50,.70,.85],reach:.35,tip:.94,dx:.05},
     dogrose:{nodes:[.17,.31,.45,.59,.72,.83],reach:.21,tip:.96,dx:.13},
     bramble:{nodes:[.16,.29,.43,.56,.69,.81],reach:.28,tip:.93,dx:.10},
     honeysuckle:{nodes:[.23,.38,.53,.69,.82],reach:.24,tip:.94,dx:.12},
     fern:{nodes:[.25,.45,.65,.80],reach:.11,tip:.94,dx:.10}
   }[kind]||{nodes:[.23,.4,.62,.78],reach:.23,tip:.95,dx:.11};
   let out='';
   // Ivy's veins radiate from the petiole into the two lateral lobes rather
   // than borrowing the generic pinnate/fishbone vein diagram.
   if(kind==='ivy'){
     let z=M.path(`M${S(size*.055,0)}Q${S(size*.50,-size*.005)} ${S(size*.91,0)}`,
       deep,Math.max(.35,size*.024),'opacity=".60"');
     for(const sg of [-1,1]){
       z+=M.path(`M${S(size*.075,0)}Q${S(size*.25,sg*size*.17)} ${S(size*.485,sg*size*.445)}`,
         ink,Math.max(.28,size*.016),'opacity=".52"');
       z+=M.path(`M${S(size*.085,0)}Q${S(size*.135,sg*size*.15)} ${S(size*.17,sg*size*.245)}`,
         ink,Math.max(.23,size*.011),'opacity=".39"');
       z+=M.path(`M${S(size*.28,sg*size*.22)}Q${S(size*.38,sg*size*.25)} ${S(size*.49,sg*size*.32)}`,
         ochre,Math.max(.20,size*.009),'opacity=".42"');
     }
     return z;
   }
   // Engraved center vein is weighted at the base, with a fine dry echo.
   out+=M.path(`M${S(size*.055,0)}C${S(size*.27,size*.012)} ${S(size*.60,-size*.013)} ${S(size*anatomy.tip,0)}`,
      deep,Math.max(.33,size*.026),`opacity="${M.n(.55+.10*ornamental)}"`);
   out+=M.path(`M${S(size*.075,-size*.010)}Q${S(size*.35,-size*.013)} ${S(size*.76,0)}`,
      ochre,Math.max(.20,size*.009),`opacity=".55"`);
   anatomy.nodes.forEach((t,i)=>{
     for(const side of [-1,1]){
       const stagger=side===1?(i%2===0?.024:-.018):0;
       const x=size*(t+stagger),swell=Math.sin(Math.PI*t)**.65;
       const reach=size*anatomy.reach*swell*r.between(.78,1.02);
       const tipX=x+size*(anatomy.dx+r.between(-.014,.014));
       const tipY=side*reach;
       if(size>13){
         let ribs='';
         for(let k=1;k<=3;k++){
           const off=size*k*.023;
           ribs+=`M${S(x+off,side*.025*size)}Q${S(x+off+size*.038,tipY*.38)} ${S(tipX+off,tipY*(.97-.08*k))}`;
         }
         out+=M.path(ribs,side>0?deep:pal.light,Math.max(.23,size*.011),'opacity=".53"');
       }
       const d=`M${S(x,0)}Q${S(x+size*.034,side*reach*.36)} ${S(tipX,tipY)}`;
       out+=M.path(d,i%4===1?ochre:ink,Math.max(.22,size*.013),
         `opacity="${M.n(r.between(.36,.62))}"`);
       if(size>19 && i%2===0){
         const jx=.25*x+.5*(x+size*.034)+.25*tipX,jy=.43*tipY;
         out+=M.path(`M${S(jx,jy)}q${S(size*.030,side*size*.016)} ${S(size*.053,side*size*.04)}`,
           deep,Math.max(.14,size*.005),`opacity="${M.n(r.between(.20,.34))}"`);
       }
     }
   });
   // Fine hatch, resembling thin coloured penwork on historic herbals.
   if(size>20){
     const count=Math.round(size*.21);
     for(let i=0;i<count;i++){
       const t=r.between(.18,.86),side=r.sign();
       const y=side*size*r.between(.035,.12)*Math.sin(Math.PI*t);
       out+=M.path(`M${S(size*t,y)}l${S(size*.024,-side*size*.013)}`,
         i%3===0?lit:deep,.20,`opacity="${M.n(r.between(.11,.29))}"`);
     }
   }
   return out;
 }

 // Source specimen paths: oak and holly trace variants, with their original
 // non-affine outline / vein deformation, from the two credited CC0 photos.
 const specimenTraces={"oak":{"species":"Quercus robur","attachment":[0,0],"axis":"negative y","variants":{"0":{"outline":"M0.000 -0.000 C-0.004 -0.001 -0.017 -0.009 -0.020 -0.011 C-0.023 -0.014 -0.026 -0.022 -0.029 -0.023 C-0.032 -0.024 -0.044 -0.019 -0.048 -0.020 C-0.052 -0.022 -0.063 -0.033 -0.067 -0.037 C-0.071 -0.041 -0.083 -0.051 -0.086 -0.055 C-0.089 -0.059 -0.094 -0.071 -0.094 -0.074 C-0.094 -0.077 -0.089 -0.083 -0.085 -0.084 C-0.082 -0.086 -0.062 -0.087 -0.061 -0.089 C-0.059 -0.091 -0.065 -0.101 -0.070 -0.103 C-0.075 -0.106 -0.096 -0.111 -0.104 -0.112 C-0.111 -0.114 -0.132 -0.117 -0.139 -0.118 C-0.145 -0.120 -0.157 -0.125 -0.160 -0.127 C-0.163 -0.128 -0.164 -0.131 -0.163 -0.134 C-0.162 -0.136 -0.157 -0.149 -0.153 -0.152 C-0.149 -0.155 -0.132 -0.161 -0.125 -0.164 C-0.118 -0.166 -0.097 -0.170 -0.092 -0.171 C-0.087 -0.173 -0.081 -0.174 -0.081 -0.177 C-0.082 -0.181 -0.096 -0.198 -0.100 -0.201 C-0.103 -0.204 -0.113 -0.203 -0.118 -0.203 C-0.122 -0.202 -0.136 -0.199 -0.142 -0.200 C-0.148 -0.200 -0.164 -0.203 -0.170 -0.205 C-0.177 -0.207 -0.194 -0.213 -0.200 -0.215 C-0.206 -0.218 -0.217 -0.224 -0.223 -0.226 C-0.229 -0.229 -0.248 -0.232 -0.255 -0.234 C-0.262 -0.236 -0.282 -0.241 -0.289 -0.243 C-0.296 -0.245 -0.312 -0.251 -0.318 -0.254 C-0.324 -0.256 -0.340 -0.263 -0.345 -0.267 C-0.350 -0.271 -0.362 -0.284 -0.365 -0.288 C-0.367 -0.292 -0.369 -0.301 -0.367 -0.305 C-0.365 -0.308 -0.350 -0.317 -0.350 -0.321 C-0.351 -0.325 -0.367 -0.334 -0.372 -0.339 C-0.377 -0.343 -0.393 -0.357 -0.397 -0.362 C-0.400 -0.367 -0.403 -0.381 -0.402 -0.385 C-0.402 -0.390 -0.395 -0.401 -0.391 -0.404 C-0.388 -0.407 -0.376 -0.410 -0.371 -0.411 C-0.365 -0.411 -0.349 -0.411 -0.340 -0.410 C-0.332 -0.408 -0.302 -0.401 -0.293 -0.399 C-0.284 -0.397 -0.266 -0.391 -0.258 -0.389 C-0.250 -0.386 -0.227 -0.379 -0.220 -0.377 C-0.213 -0.376 -0.198 -0.375 -0.195 -0.376 C-0.191 -0.377 -0.187 -0.380 -0.187 -0.382 C-0.187 -0.384 -0.192 -0.393 -0.196 -0.397 C-0.200 -0.400 -0.217 -0.410 -0.223 -0.414 C-0.229 -0.419 -0.246 -0.434 -0.252 -0.439 C-0.259 -0.444 -0.277 -0.456 -0.284 -0.462 C-0.291 -0.467 -0.307 -0.484 -0.314 -0.492 C-0.320 -0.499 -0.337 -0.522 -0.342 -0.530 C-0.348 -0.538 -0.360 -0.559 -0.364 -0.567 C-0.368 -0.575 -0.377 -0.594 -0.379 -0.601 C-0.380 -0.608 -0.382 -0.624 -0.382 -0.631 C-0.381 -0.638 -0.375 -0.656 -0.373 -0.662 C-0.370 -0.668 -0.362 -0.682 -0.358 -0.686 C-0.353 -0.690 -0.339 -0.697 -0.333 -0.699 C-0.328 -0.700 -0.312 -0.700 -0.306 -0.699 C-0.300 -0.698 -0.286 -0.692 -0.279 -0.690 C-0.273 -0.687 -0.252 -0.679 -0.246 -0.677 C-0.241 -0.674 -0.230 -0.669 -0.227 -0.668 C-0.224 -0.668 -0.219 -0.670 -0.219 -0.673 C-0.218 -0.676 -0.222 -0.689 -0.224 -0.695 C-0.226 -0.700 -0.235 -0.714 -0.238 -0.721 C-0.242 -0.728 -0.251 -0.749 -0.254 -0.758 C-0.257 -0.766 -0.263 -0.789 -0.265 -0.797 C-0.267 -0.805 -0.269 -0.823 -0.268 -0.830 C-0.268 -0.837 -0.266 -0.857 -0.264 -0.863 C-0.261 -0.870 -0.250 -0.886 -0.245 -0.891 C-0.240 -0.896 -0.224 -0.904 -0.218 -0.906 C-0.212 -0.908 -0.199 -0.910 -0.193 -0.909 C-0.188 -0.909 -0.175 -0.904 -0.169 -0.901 C-0.164 -0.898 -0.148 -0.887 -0.142 -0.883 C-0.136 -0.880 -0.121 -0.869 -0.117 -0.867 C-0.113 -0.865 -0.108 -0.860 -0.106 -0.864 C-0.104 -0.867 -0.101 -0.890 -0.100 -0.897 C-0.099 -0.904 -0.095 -0.924 -0.094 -0.931 C-0.092 -0.938 -0.087 -0.955 -0.085 -0.962 C-0.082 -0.969 -0.076 -0.989 -0.073 -0.994 C-0.070 -1.000 -0.062 -1.010 -0.059 -1.012 C-0.055 -1.013 -0.045 -1.011 -0.041 -1.010 C-0.037 -1.008 -0.025 -1.000 -0.022 -0.999 C-0.019 -0.998 -0.012 -0.999 -0.010 -1.001 C-0.007 -1.002 -0.001 -1.009 0.002 -1.011 C0.005 -1.013 0.013 -1.017 0.017 -1.016 C0.021 -1.015 0.031 -1.006 0.034 -1.002 C0.038 -0.998 0.046 -0.984 0.050 -0.978 C0.053 -0.973 0.063 -0.955 0.067 -0.952 C0.070 -0.948 0.074 -0.945 0.078 -0.945 C0.082 -0.946 0.098 -0.955 0.104 -0.957 C0.109 -0.958 0.121 -0.959 0.126 -0.958 C0.130 -0.957 0.139 -0.949 0.142 -0.945 C0.144 -0.941 0.150 -0.929 0.151 -0.924 C0.153 -0.918 0.154 -0.901 0.154 -0.894 C0.155 -0.887 0.154 -0.869 0.154 -0.860 C0.153 -0.852 0.150 -0.824 0.149 -0.817 C0.149 -0.811 0.150 -0.804 0.152 -0.801 C0.154 -0.798 0.162 -0.791 0.165 -0.791 C0.168 -0.791 0.177 -0.798 0.181 -0.800 C0.185 -0.802 0.195 -0.809 0.201 -0.812 C0.206 -0.815 0.225 -0.823 0.232 -0.825 C0.239 -0.827 0.258 -0.830 0.265 -0.830 C0.271 -0.830 0.287 -0.826 0.293 -0.823 C0.298 -0.821 0.310 -0.813 0.314 -0.810 C0.318 -0.806 0.326 -0.795 0.329 -0.790 C0.332 -0.785 0.339 -0.771 0.341 -0.766 C0.342 -0.761 0.340 -0.747 0.342 -0.744 C0.343 -0.740 0.351 -0.733 0.354 -0.731 C0.357 -0.728 0.367 -0.723 0.370 -0.720 C0.372 -0.718 0.377 -0.711 0.377 -0.706 C0.378 -0.701 0.375 -0.682 0.372 -0.675 C0.370 -0.668 0.359 -0.652 0.355 -0.645 C0.351 -0.638 0.339 -0.621 0.333 -0.615 C0.328 -0.608 0.311 -0.592 0.305 -0.585 C0.299 -0.579 0.284 -0.562 0.278 -0.556 C0.272 -0.550 0.255 -0.533 0.250 -0.528 C0.245 -0.523 0.234 -0.511 0.231 -0.507 C0.228 -0.504 0.225 -0.496 0.225 -0.493 C0.225 -0.491 0.231 -0.485 0.234 -0.484 C0.237 -0.483 0.245 -0.485 0.252 -0.487 C0.258 -0.488 0.283 -0.496 0.291 -0.499 C0.298 -0.501 0.314 -0.508 0.320 -0.510 C0.327 -0.512 0.343 -0.516 0.349 -0.516 C0.355 -0.517 0.372 -0.515 0.377 -0.514 C0.382 -0.513 0.391 -0.510 0.394 -0.507 C0.397 -0.503 0.403 -0.488 0.404 -0.482 C0.405 -0.477 0.405 -0.461 0.404 -0.455 C0.403 -0.448 0.400 -0.429 0.398 -0.423 C0.396 -0.416 0.389 -0.400 0.386 -0.394 C0.382 -0.388 0.373 -0.373 0.368 -0.367 C0.363 -0.361 0.347 -0.345 0.341 -0.340 C0.335 -0.335 0.321 -0.325 0.314 -0.321 C0.308 -0.317 0.288 -0.307 0.281 -0.303 C0.273 -0.300 0.255 -0.291 0.247 -0.287 C0.240 -0.284 0.221 -0.273 0.214 -0.269 C0.207 -0.265 0.190 -0.257 0.183 -0.253 C0.177 -0.249 0.160 -0.238 0.154 -0.235 C0.148 -0.231 0.132 -0.225 0.128 -0.223 C0.125 -0.221 0.124 -0.218 0.125 -0.216 C0.125 -0.215 0.129 -0.210 0.135 -0.210 C0.140 -0.210 0.166 -0.215 0.173 -0.215 C0.180 -0.215 0.195 -0.212 0.201 -0.210 C0.207 -0.208 0.224 -0.201 0.229 -0.198 C0.234 -0.195 0.245 -0.185 0.247 -0.181 C0.249 -0.177 0.248 -0.167 0.245 -0.163 C0.243 -0.159 0.231 -0.147 0.226 -0.144 C0.221 -0.140 0.207 -0.133 0.202 -0.131 C0.196 -0.129 0.181 -0.126 0.175 -0.124 C0.168 -0.122 0.148 -0.116 0.141 -0.115 C0.134 -0.114 0.116 -0.115 0.112 -0.115 C0.107 -0.114 0.099 -0.110 0.100 -0.108 C0.100 -0.107 0.111 -0.104 0.114 -0.101 C0.116 -0.098 0.123 -0.088 0.123 -0.084 C0.124 -0.080 0.120 -0.068 0.118 -0.064 C0.115 -0.060 0.104 -0.051 0.101 -0.049 C0.097 -0.047 0.087 -0.048 0.084 -0.049 C0.081 -0.050 0.073 -0.057 0.070 -0.058 C0.067 -0.059 0.060 -0.061 0.057 -0.059 C0.055 -0.057 0.049 -0.044 0.046 -0.039 C0.043 -0.034 0.032 -0.019 0.029 -0.016 C0.026 -0.012 0.022 -0.006 0.019 -0.004 C0.016 -0.002 0.004 0.001 0.000 -0.000 Z","veins":["M0.000 -0.000 C0.000 -0.013 0.002 -0.067 0.002 -0.094 C0.003 -0.121 0.003 -0.163 0.003 -0.192 C0.003 -0.221 0.002 -0.266 0.001 -0.297 C0.000 -0.328 -0.002 -0.380 -0.002 -0.410 C-0.002 -0.440 -0.001 -0.478 0.000 -0.507 C0.002 -0.536 0.006 -0.586 0.007 -0.616 C0.008 -0.647 0.006 -0.695 0.006 -0.724 C0.006 -0.753 0.006 -0.792 0.006 -0.819 C0.006 -0.847 0.006 -0.891 0.005 -0.916 C0.004 -0.941 -0.001 -0.984 -0.002 -0.996","M0.004 -0.188 C0.000 -0.190 -0.012 -0.197 -0.019 -0.202 C-0.027 -0.206 -0.040 -0.216 -0.050 -0.221 C-0.060 -0.225 -0.076 -0.228 -0.090 -0.233 C-0.104 -0.238 -0.132 -0.249 -0.149 -0.256 C-0.165 -0.263 -0.193 -0.277 -0.210 -0.284 C-0.227 -0.291 -0.252 -0.300 -0.269 -0.308 C-0.286 -0.316 -0.313 -0.333 -0.328 -0.342 C-0.342 -0.350 -0.365 -0.366 -0.371 -0.371","M0.004 -0.225 C0.008 -0.230 0.024 -0.252 0.035 -0.260 C0.046 -0.269 0.067 -0.279 0.084 -0.288 C0.101 -0.297 0.134 -0.315 0.155 -0.325 C0.176 -0.334 0.210 -0.346 0.232 -0.358 C0.254 -0.371 0.290 -0.398 0.310 -0.413 C0.330 -0.427 0.363 -0.454 0.372 -0.461","M0.002 -0.316 C-0.001 -0.323 -0.016 -0.349 -0.025 -0.362 C-0.035 -0.374 -0.053 -0.392 -0.065 -0.403 C-0.077 -0.415 -0.095 -0.430 -0.109 -0.442 C-0.123 -0.455 -0.146 -0.476 -0.162 -0.491 C-0.178 -0.506 -0.205 -0.530 -0.223 -0.548 C-0.241 -0.566 -0.269 -0.602 -0.288 -0.617 C-0.308 -0.633 -0.349 -0.654 -0.359 -0.660","M0.001 -0.406 C0.005 -0.410 0.018 -0.427 0.027 -0.437 C0.036 -0.446 0.051 -0.462 0.064 -0.475 C0.077 -0.488 0.102 -0.512 0.119 -0.529 C0.136 -0.547 0.167 -0.581 0.186 -0.601 C0.205 -0.622 0.236 -0.653 0.254 -0.675 C0.271 -0.696 0.302 -0.740 0.310 -0.751","M0.001 -0.513 C-0.003 -0.519 -0.021 -0.545 -0.032 -0.560 C-0.043 -0.576 -0.063 -0.604 -0.075 -0.621 C-0.086 -0.638 -0.102 -0.665 -0.113 -0.682 C-0.124 -0.700 -0.140 -0.724 -0.151 -0.743 C-0.163 -0.763 -0.184 -0.800 -0.195 -0.819 C-0.205 -0.839 -0.221 -0.870 -0.226 -0.878","M0.004 -0.731 C0.008 -0.737 0.022 -0.759 0.029 -0.773 C0.037 -0.786 0.050 -0.811 0.058 -0.825 C0.066 -0.840 0.078 -0.860 0.088 -0.876 C0.097 -0.891 0.120 -0.925 0.126 -0.933","M0.007 -0.826 C0.004 -0.833 -0.007 -0.860 -0.013 -0.874 C-0.019 -0.887 -0.029 -0.908 -0.035 -0.920 C-0.041 -0.933 -0.051 -0.959 -0.053 -0.965","M0.009 -0.126 C0.015 -0.130 0.038 -0.144 0.051 -0.150 C0.065 -0.156 0.086 -0.165 0.101 -0.169 C0.117 -0.174 0.141 -0.180 0.159 -0.183 C0.176 -0.185 0.215 -0.185 0.225 -0.185","M-0.052 -0.221 C-0.056 -0.220 -0.072 -0.218 -0.081 -0.216 C-0.090 -0.214 -0.113 -0.210 -0.118 -0.210","M-0.149 -0.256 C-0.153 -0.254 -0.174 -0.246 -0.184 -0.243 C-0.193 -0.239 -0.210 -0.234 -0.215 -0.233","M-0.269 -0.308 C-0.274 -0.306 -0.295 -0.298 -0.304 -0.296 C-0.313 -0.294 -0.329 -0.292 -0.333 -0.291","M0.119 -0.529 C0.122 -0.526 0.130 -0.509 0.140 -0.503 C0.150 -0.498 0.181 -0.492 0.188 -0.490","M0.186 -0.601 C0.193 -0.600 0.217 -0.590 0.230 -0.589 C0.243 -0.588 0.270 -0.594 0.277 -0.595","M0.254 -0.675 C0.259 -0.672 0.280 -0.661 0.291 -0.659 C0.301 -0.656 0.324 -0.657 0.329 -0.657","M-0.223 -0.548 C-0.228 -0.546 -0.248 -0.535 -0.258 -0.531 C-0.268 -0.527 -0.290 -0.522 -0.295 -0.520","M-0.288 -0.617 C-0.293 -0.615 -0.309 -0.602 -0.318 -0.599 C-0.326 -0.596 -0.343 -0.595 -0.348 -0.594","M-0.113 -0.682 C-0.119 -0.681 -0.146 -0.674 -0.158 -0.674 C-0.170 -0.674 -0.193 -0.680 -0.198 -0.681","M-0.151 -0.743 C-0.149 -0.748 -0.139 -0.768 -0.135 -0.777 C-0.132 -0.787 -0.126 -0.803 -0.125 -0.807","M0.094 -0.292 C0.097 -0.289 0.108 -0.279 0.116 -0.274 C0.123 -0.269 0.141 -0.259 0.146 -0.256","M0.232 -0.358 C0.235 -0.355 0.245 -0.342 0.253 -0.338 C0.260 -0.333 0.278 -0.326 0.282 -0.324"],"petiole":"M0.002 0.004 C0.001 0.007 -0.001 0.022 -0.001 0.025"},"1":{"outline":"M0.000 -0.000 C-0.004 -0.001 -0.015 -0.009 -0.018 -0.012 C-0.021 -0.014 -0.023 -0.023 -0.026 -0.024 C-0.029 -0.025 -0.039 -0.020 -0.043 -0.021 C-0.047 -0.023 -0.056 -0.035 -0.060 -0.039 C-0.064 -0.043 -0.074 -0.054 -0.077 -0.058 C-0.080 -0.062 -0.084 -0.074 -0.084 -0.077 C-0.084 -0.081 -0.079 -0.086 -0.076 -0.088 C-0.073 -0.090 -0.056 -0.090 -0.054 -0.092 C-0.052 -0.095 -0.058 -0.105 -0.062 -0.108 C-0.066 -0.110 -0.086 -0.115 -0.092 -0.117 C-0.099 -0.119 -0.118 -0.122 -0.124 -0.124 C-0.129 -0.125 -0.140 -0.131 -0.143 -0.132 C-0.145 -0.134 -0.146 -0.136 -0.146 -0.139 C-0.145 -0.142 -0.140 -0.155 -0.137 -0.159 C-0.133 -0.162 -0.117 -0.168 -0.111 -0.171 C-0.105 -0.173 -0.086 -0.177 -0.081 -0.178 C-0.077 -0.180 -0.071 -0.181 -0.072 -0.185 C-0.072 -0.188 -0.084 -0.207 -0.088 -0.210 C-0.091 -0.212 -0.100 -0.211 -0.104 -0.211 C-0.108 -0.211 -0.121 -0.208 -0.126 -0.208 C-0.132 -0.209 -0.146 -0.212 -0.152 -0.214 C-0.157 -0.216 -0.173 -0.223 -0.178 -0.225 C-0.184 -0.228 -0.193 -0.235 -0.199 -0.237 C-0.204 -0.239 -0.221 -0.243 -0.228 -0.245 C-0.235 -0.247 -0.252 -0.252 -0.259 -0.255 C-0.265 -0.257 -0.280 -0.263 -0.285 -0.266 C-0.291 -0.269 -0.305 -0.276 -0.310 -0.280 C-0.314 -0.284 -0.325 -0.298 -0.327 -0.302 C-0.329 -0.307 -0.331 -0.316 -0.329 -0.320 C-0.328 -0.323 -0.313 -0.332 -0.314 -0.336 C-0.314 -0.340 -0.329 -0.351 -0.333 -0.355 C-0.338 -0.360 -0.353 -0.375 -0.356 -0.380 C-0.359 -0.386 -0.361 -0.400 -0.361 -0.404 C-0.360 -0.409 -0.353 -0.421 -0.350 -0.424 C-0.347 -0.427 -0.337 -0.430 -0.331 -0.431 C-0.326 -0.432 -0.311 -0.431 -0.303 -0.430 C-0.296 -0.428 -0.268 -0.420 -0.260 -0.418 C-0.252 -0.415 -0.235 -0.409 -0.228 -0.407 C-0.221 -0.404 -0.200 -0.396 -0.193 -0.394 C-0.187 -0.393 -0.174 -0.392 -0.171 -0.393 C-0.167 -0.393 -0.163 -0.397 -0.163 -0.399 C-0.163 -0.401 -0.168 -0.411 -0.171 -0.414 C-0.175 -0.418 -0.190 -0.428 -0.196 -0.433 C-0.201 -0.438 -0.216 -0.454 -0.222 -0.459 C-0.228 -0.465 -0.244 -0.477 -0.250 -0.483 C-0.256 -0.490 -0.271 -0.507 -0.277 -0.515 C-0.282 -0.523 -0.297 -0.547 -0.302 -0.556 C-0.307 -0.564 -0.317 -0.587 -0.321 -0.595 C-0.324 -0.603 -0.331 -0.623 -0.333 -0.631 C-0.334 -0.638 -0.336 -0.655 -0.335 -0.662 C-0.334 -0.669 -0.328 -0.688 -0.325 -0.695 C-0.322 -0.701 -0.314 -0.716 -0.310 -0.720 C-0.305 -0.724 -0.292 -0.731 -0.286 -0.733 C-0.281 -0.734 -0.266 -0.734 -0.260 -0.733 C-0.255 -0.731 -0.242 -0.725 -0.236 -0.722 C-0.230 -0.720 -0.211 -0.710 -0.206 -0.708 C-0.201 -0.705 -0.191 -0.699 -0.188 -0.699 C-0.185 -0.698 -0.180 -0.700 -0.180 -0.703 C-0.180 -0.707 -0.182 -0.721 -0.184 -0.726 C-0.186 -0.732 -0.193 -0.747 -0.195 -0.755 C-0.198 -0.762 -0.206 -0.784 -0.208 -0.793 C-0.210 -0.802 -0.215 -0.826 -0.216 -0.834 C-0.217 -0.843 -0.217 -0.861 -0.217 -0.869 C-0.216 -0.876 -0.213 -0.897 -0.210 -0.904 C-0.207 -0.911 -0.194 -0.927 -0.189 -0.932 C-0.184 -0.937 -0.168 -0.946 -0.163 -0.948 C-0.157 -0.950 -0.144 -0.951 -0.139 -0.950 C-0.134 -0.949 -0.122 -0.944 -0.117 -0.941 C-0.112 -0.938 -0.097 -0.926 -0.092 -0.922 C-0.087 -0.918 -0.074 -0.907 -0.070 -0.904 C-0.067 -0.902 -0.062 -0.897 -0.060 -0.900 C-0.058 -0.904 -0.053 -0.928 -0.051 -0.935 C-0.049 -0.943 -0.044 -0.963 -0.042 -0.970 C-0.040 -0.977 -0.033 -0.995 -0.030 -1.002 C-0.027 -1.009 -0.019 -1.030 -0.016 -1.036 C-0.012 -1.041 -0.005 -1.052 -0.001 -1.053 C0.002 -1.055 0.012 -1.053 0.016 -1.051 C0.020 -1.050 0.030 -1.040 0.034 -1.039 C0.037 -1.038 0.043 -1.040 0.046 -1.041 C0.048 -1.042 0.054 -1.050 0.057 -1.052 C0.060 -1.053 0.068 -1.058 0.071 -1.057 C0.075 -1.056 0.085 -1.047 0.088 -1.043 C0.091 -1.039 0.097 -1.024 0.100 -1.019 C0.103 -1.013 0.111 -0.995 0.113 -0.991 C0.116 -0.988 0.120 -0.984 0.124 -0.985 C0.128 -0.986 0.144 -0.996 0.149 -0.997 C0.155 -0.999 0.167 -1.001 0.171 -0.999 C0.174 -0.998 0.182 -0.990 0.184 -0.986 C0.187 -0.983 0.191 -0.970 0.191 -0.964 C0.192 -0.958 0.191 -0.940 0.191 -0.933 C0.191 -0.925 0.188 -0.907 0.187 -0.898 C0.185 -0.889 0.179 -0.860 0.178 -0.853 C0.177 -0.846 0.178 -0.839 0.179 -0.836 C0.180 -0.833 0.187 -0.826 0.190 -0.826 C0.193 -0.825 0.202 -0.833 0.206 -0.836 C0.210 -0.838 0.221 -0.846 0.227 -0.849 C0.232 -0.852 0.250 -0.861 0.257 -0.863 C0.264 -0.865 0.283 -0.869 0.289 -0.869 C0.295 -0.869 0.310 -0.865 0.315 -0.862 C0.320 -0.860 0.330 -0.852 0.334 -0.848 C0.337 -0.845 0.343 -0.833 0.346 -0.828 C0.348 -0.823 0.353 -0.808 0.354 -0.803 C0.354 -0.797 0.352 -0.784 0.353 -0.780 C0.353 -0.776 0.360 -0.769 0.362 -0.766 C0.365 -0.764 0.374 -0.759 0.376 -0.756 C0.378 -0.753 0.382 -0.746 0.382 -0.741 C0.382 -0.735 0.377 -0.715 0.374 -0.708 C0.371 -0.701 0.359 -0.684 0.355 -0.677 C0.350 -0.669 0.338 -0.651 0.332 -0.644 C0.326 -0.637 0.309 -0.620 0.303 -0.613 C0.296 -0.606 0.281 -0.589 0.275 -0.582 C0.269 -0.575 0.253 -0.558 0.247 -0.552 C0.242 -0.547 0.231 -0.535 0.228 -0.531 C0.225 -0.527 0.221 -0.518 0.221 -0.516 C0.221 -0.513 0.226 -0.507 0.229 -0.506 C0.231 -0.506 0.240 -0.507 0.245 -0.509 C0.251 -0.511 0.275 -0.519 0.283 -0.522 C0.290 -0.525 0.305 -0.533 0.311 -0.535 C0.317 -0.537 0.332 -0.541 0.338 -0.541 C0.344 -0.542 0.359 -0.540 0.364 -0.539 C0.368 -0.538 0.376 -0.535 0.379 -0.532 C0.381 -0.528 0.385 -0.512 0.386 -0.506 C0.386 -0.500 0.385 -0.484 0.384 -0.477 C0.383 -0.471 0.378 -0.451 0.376 -0.444 C0.373 -0.437 0.366 -0.420 0.362 -0.414 C0.359 -0.407 0.349 -0.391 0.344 -0.385 C0.340 -0.379 0.323 -0.362 0.318 -0.357 C0.312 -0.351 0.299 -0.340 0.292 -0.336 C0.286 -0.332 0.268 -0.322 0.261 -0.318 C0.254 -0.314 0.237 -0.305 0.230 -0.301 C0.223 -0.297 0.205 -0.285 0.198 -0.281 C0.192 -0.277 0.176 -0.268 0.170 -0.264 C0.164 -0.260 0.148 -0.248 0.143 -0.245 C0.137 -0.242 0.122 -0.235 0.119 -0.233 C0.116 -0.231 0.115 -0.227 0.115 -0.226 C0.116 -0.224 0.120 -0.219 0.124 -0.219 C0.129 -0.219 0.153 -0.225 0.159 -0.225 C0.166 -0.225 0.179 -0.221 0.184 -0.219 C0.190 -0.218 0.205 -0.210 0.210 -0.207 C0.214 -0.204 0.223 -0.193 0.225 -0.189 C0.226 -0.185 0.225 -0.175 0.223 -0.171 C0.220 -0.166 0.209 -0.154 0.204 -0.150 C0.200 -0.147 0.188 -0.140 0.182 -0.137 C0.177 -0.135 0.164 -0.132 0.158 -0.130 C0.152 -0.128 0.133 -0.121 0.127 -0.120 C0.121 -0.119 0.105 -0.120 0.101 -0.120 C0.097 -0.119 0.090 -0.115 0.090 -0.113 C0.090 -0.111 0.100 -0.108 0.103 -0.105 C0.105 -0.102 0.111 -0.091 0.111 -0.087 C0.111 -0.083 0.108 -0.071 0.105 -0.067 C0.103 -0.063 0.093 -0.053 0.090 -0.051 C0.087 -0.049 0.078 -0.050 0.075 -0.051 C0.072 -0.053 0.065 -0.060 0.062 -0.061 C0.060 -0.062 0.054 -0.063 0.051 -0.061 C0.049 -0.059 0.044 -0.045 0.041 -0.040 C0.038 -0.035 0.029 -0.020 0.026 -0.016 C0.024 -0.012 0.020 -0.006 0.017 -0.004 C0.014 -0.002 0.004 0.001 0.000 -0.000 Z","veins":["M0.000 -0.000 C0.000 -0.014 0.002 -0.070 0.003 -0.098 C0.003 -0.126 0.005 -0.170 0.005 -0.200 C0.005 -0.230 0.005 -0.277 0.006 -0.309 C0.006 -0.341 0.006 -0.396 0.007 -0.427 C0.009 -0.457 0.012 -0.497 0.014 -0.527 C0.017 -0.558 0.025 -0.609 0.028 -0.641 C0.031 -0.673 0.033 -0.723 0.035 -0.753 C0.037 -0.783 0.040 -0.824 0.042 -0.852 C0.045 -0.881 0.050 -0.927 0.051 -0.953 C0.053 -0.979 0.052 -1.024 0.052 -1.036","M0.005 -0.196 C0.002 -0.198 -0.009 -0.205 -0.015 -0.210 C-0.022 -0.215 -0.033 -0.225 -0.042 -0.230 C-0.051 -0.234 -0.066 -0.238 -0.079 -0.243 C-0.092 -0.248 -0.116 -0.260 -0.131 -0.267 C-0.146 -0.275 -0.171 -0.289 -0.186 -0.297 C-0.202 -0.305 -0.225 -0.314 -0.240 -0.322 C-0.255 -0.331 -0.280 -0.349 -0.293 -0.358 C-0.306 -0.367 -0.327 -0.384 -0.332 -0.389","M0.006 -0.234 C0.010 -0.240 0.025 -0.262 0.035 -0.271 C0.046 -0.280 0.065 -0.291 0.081 -0.301 C0.097 -0.310 0.128 -0.328 0.147 -0.339 C0.167 -0.349 0.198 -0.361 0.219 -0.375 C0.240 -0.388 0.275 -0.417 0.294 -0.433 C0.313 -0.448 0.346 -0.476 0.355 -0.484","M0.008 -0.329 C0.004 -0.336 -0.008 -0.363 -0.016 -0.376 C-0.024 -0.389 -0.040 -0.408 -0.051 -0.420 C-0.061 -0.432 -0.078 -0.448 -0.090 -0.461 C-0.102 -0.474 -0.122 -0.497 -0.136 -0.513 C-0.151 -0.529 -0.175 -0.554 -0.191 -0.573 C-0.207 -0.592 -0.231 -0.630 -0.248 -0.647 C-0.265 -0.663 -0.303 -0.686 -0.312 -0.692","M0.010 -0.422 C0.014 -0.427 0.026 -0.444 0.035 -0.455 C0.044 -0.465 0.059 -0.481 0.072 -0.495 C0.085 -0.509 0.109 -0.533 0.126 -0.552 C0.143 -0.571 0.174 -0.606 0.194 -0.628 C0.213 -0.650 0.244 -0.683 0.263 -0.706 C0.281 -0.728 0.314 -0.776 0.323 -0.787","M0.016 -0.533 C0.012 -0.540 -0.003 -0.567 -0.013 -0.583 C-0.022 -0.599 -0.039 -0.629 -0.048 -0.647 C-0.058 -0.665 -0.071 -0.693 -0.080 -0.711 C-0.089 -0.730 -0.103 -0.755 -0.112 -0.776 C-0.122 -0.796 -0.139 -0.836 -0.147 -0.856 C-0.156 -0.876 -0.169 -0.910 -0.172 -0.918","M0.033 -0.760 C0.037 -0.766 0.052 -0.790 0.061 -0.804 C0.069 -0.818 0.083 -0.844 0.092 -0.860 C0.102 -0.875 0.115 -0.896 0.126 -0.913 C0.136 -0.929 0.162 -0.965 0.168 -0.973","M0.044 -0.860 C0.042 -0.867 0.034 -0.895 0.030 -0.909 C0.025 -0.923 0.017 -0.944 0.013 -0.958 C0.009 -0.972 0.002 -0.998 0.000 -1.005","M0.009 -0.131 C0.014 -0.135 0.036 -0.149 0.048 -0.156 C0.060 -0.162 0.079 -0.172 0.093 -0.176 C0.107 -0.181 0.129 -0.188 0.145 -0.191 C0.161 -0.193 0.196 -0.193 0.205 -0.194","M-0.045 -0.230 C-0.048 -0.229 -0.062 -0.227 -0.071 -0.225 C-0.079 -0.223 -0.100 -0.219 -0.104 -0.219","M-0.131 -0.267 C-0.136 -0.265 -0.155 -0.257 -0.163 -0.254 C-0.172 -0.250 -0.188 -0.245 -0.192 -0.243","M-0.240 -0.322 C-0.245 -0.321 -0.264 -0.312 -0.272 -0.310 C-0.281 -0.308 -0.295 -0.306 -0.299 -0.306","M0.126 -0.552 C0.128 -0.548 0.135 -0.531 0.143 -0.525 C0.152 -0.519 0.181 -0.513 0.187 -0.511","M0.194 -0.628 C0.199 -0.626 0.221 -0.617 0.233 -0.616 C0.245 -0.615 0.271 -0.621 0.277 -0.622","M0.263 -0.706 C0.267 -0.704 0.286 -0.692 0.296 -0.690 C0.306 -0.688 0.327 -0.689 0.332 -0.689","M-0.191 -0.573 C-0.195 -0.571 -0.214 -0.560 -0.224 -0.556 C-0.233 -0.552 -0.253 -0.546 -0.258 -0.545","M-0.248 -0.647 C-0.252 -0.644 -0.268 -0.631 -0.276 -0.628 C-0.284 -0.624 -0.301 -0.624 -0.305 -0.623","M-0.080 -0.711 C-0.086 -0.710 -0.112 -0.703 -0.123 -0.704 C-0.134 -0.704 -0.155 -0.711 -0.161 -0.712","M-0.112 -0.776 C-0.110 -0.781 -0.099 -0.802 -0.095 -0.811 C-0.090 -0.821 -0.084 -0.838 -0.082 -0.842","M0.090 -0.304 C0.093 -0.301 0.103 -0.291 0.109 -0.285 C0.116 -0.280 0.132 -0.270 0.136 -0.267","M0.219 -0.375 C0.222 -0.372 0.231 -0.358 0.237 -0.353 C0.243 -0.348 0.260 -0.341 0.263 -0.339"],"petiole":"M0.001 0.004 C0.001 0.007 -0.001 0.023 -0.001 0.026"},"2":{"outline":"M0.000 -0.000 C-0.005 -0.001 -0.018 -0.008 -0.022 -0.010 C-0.025 -0.013 -0.028 -0.020 -0.031 -0.021 C-0.035 -0.022 -0.048 -0.017 -0.052 -0.019 C-0.057 -0.020 -0.068 -0.031 -0.073 -0.034 C-0.077 -0.038 -0.090 -0.048 -0.093 -0.051 C-0.096 -0.055 -0.102 -0.066 -0.102 -0.069 C-0.102 -0.072 -0.096 -0.077 -0.092 -0.078 C-0.088 -0.080 -0.067 -0.080 -0.066 -0.082 C-0.064 -0.084 -0.071 -0.093 -0.076 -0.096 C-0.081 -0.098 -0.104 -0.103 -0.112 -0.104 C-0.120 -0.106 -0.143 -0.109 -0.149 -0.110 C-0.156 -0.112 -0.169 -0.117 -0.172 -0.118 C-0.175 -0.120 -0.176 -0.122 -0.176 -0.125 C-0.175 -0.127 -0.170 -0.139 -0.165 -0.142 C-0.161 -0.145 -0.142 -0.150 -0.135 -0.152 C-0.128 -0.154 -0.105 -0.157 -0.100 -0.159 C-0.095 -0.160 -0.088 -0.161 -0.089 -0.164 C-0.089 -0.167 -0.104 -0.184 -0.108 -0.187 C-0.112 -0.189 -0.122 -0.188 -0.127 -0.188 C-0.132 -0.188 -0.148 -0.186 -0.154 -0.186 C-0.160 -0.186 -0.177 -0.190 -0.184 -0.191 C-0.191 -0.193 -0.209 -0.199 -0.216 -0.202 C-0.222 -0.204 -0.234 -0.210 -0.240 -0.212 C-0.246 -0.214 -0.267 -0.218 -0.274 -0.220 C-0.282 -0.222 -0.303 -0.227 -0.311 -0.229 C-0.318 -0.231 -0.336 -0.237 -0.342 -0.240 C-0.349 -0.242 -0.366 -0.250 -0.371 -0.253 C-0.377 -0.257 -0.389 -0.270 -0.392 -0.273 C-0.394 -0.277 -0.396 -0.286 -0.394 -0.289 C-0.393 -0.292 -0.376 -0.301 -0.377 -0.304 C-0.377 -0.308 -0.394 -0.317 -0.400 -0.322 C-0.405 -0.326 -0.423 -0.340 -0.427 -0.345 C-0.430 -0.350 -0.433 -0.362 -0.433 -0.367 C-0.432 -0.371 -0.425 -0.382 -0.421 -0.384 C-0.417 -0.387 -0.406 -0.390 -0.400 -0.390 C-0.394 -0.390 -0.376 -0.390 -0.367 -0.388 C-0.358 -0.387 -0.326 -0.379 -0.317 -0.376 C-0.307 -0.374 -0.288 -0.368 -0.279 -0.366 C-0.271 -0.363 -0.246 -0.355 -0.239 -0.354 C-0.231 -0.352 -0.216 -0.351 -0.212 -0.352 C-0.208 -0.352 -0.204 -0.355 -0.204 -0.357 C-0.204 -0.359 -0.210 -0.368 -0.214 -0.371 C-0.218 -0.375 -0.237 -0.384 -0.243 -0.389 C-0.250 -0.393 -0.268 -0.407 -0.275 -0.412 C-0.282 -0.418 -0.302 -0.429 -0.309 -0.435 C-0.316 -0.441 -0.334 -0.457 -0.341 -0.465 C-0.348 -0.472 -0.366 -0.494 -0.372 -0.502 C-0.378 -0.510 -0.391 -0.531 -0.396 -0.538 C-0.400 -0.546 -0.410 -0.564 -0.412 -0.571 C-0.414 -0.578 -0.417 -0.593 -0.416 -0.600 C-0.416 -0.606 -0.410 -0.623 -0.408 -0.629 C-0.405 -0.634 -0.397 -0.647 -0.393 -0.651 C-0.388 -0.655 -0.374 -0.661 -0.368 -0.662 C-0.362 -0.663 -0.346 -0.662 -0.339 -0.660 C-0.333 -0.659 -0.318 -0.653 -0.311 -0.650 C-0.304 -0.647 -0.282 -0.638 -0.276 -0.636 C-0.270 -0.633 -0.258 -0.627 -0.255 -0.627 C-0.252 -0.626 -0.247 -0.628 -0.247 -0.631 C-0.247 -0.634 -0.251 -0.646 -0.254 -0.652 C-0.256 -0.657 -0.266 -0.671 -0.269 -0.677 C-0.273 -0.684 -0.284 -0.704 -0.288 -0.712 C-0.291 -0.720 -0.299 -0.743 -0.301 -0.750 C-0.303 -0.758 -0.306 -0.775 -0.306 -0.781 C-0.307 -0.788 -0.305 -0.806 -0.303 -0.813 C-0.301 -0.819 -0.290 -0.833 -0.285 -0.837 C-0.280 -0.841 -0.264 -0.848 -0.258 -0.850 C-0.253 -0.851 -0.239 -0.852 -0.233 -0.851 C-0.227 -0.850 -0.214 -0.844 -0.208 -0.841 C-0.202 -0.838 -0.184 -0.827 -0.178 -0.823 C-0.172 -0.819 -0.156 -0.808 -0.152 -0.806 C-0.148 -0.803 -0.142 -0.799 -0.140 -0.802 C-0.138 -0.805 -0.137 -0.826 -0.136 -0.833 C-0.135 -0.839 -0.133 -0.857 -0.132 -0.863 C-0.130 -0.870 -0.126 -0.885 -0.124 -0.891 C-0.122 -0.897 -0.117 -0.915 -0.115 -0.920 C-0.112 -0.925 -0.104 -0.934 -0.100 -0.935 C-0.097 -0.937 -0.086 -0.934 -0.082 -0.932 C-0.078 -0.931 -0.066 -0.922 -0.063 -0.920 C-0.059 -0.919 -0.053 -0.920 -0.050 -0.921 C-0.047 -0.923 -0.041 -0.929 -0.038 -0.930 C-0.035 -0.932 -0.026 -0.937 -0.023 -0.936 C-0.019 -0.936 -0.008 -0.928 -0.005 -0.925 C-0.001 -0.921 0.009 -0.909 0.013 -0.904 C0.017 -0.899 0.029 -0.884 0.032 -0.881 C0.036 -0.877 0.041 -0.875 0.045 -0.876 C0.049 -0.877 0.065 -0.886 0.070 -0.888 C0.076 -0.890 0.088 -0.892 0.093 -0.891 C0.097 -0.890 0.107 -0.884 0.110 -0.880 C0.114 -0.877 0.120 -0.866 0.122 -0.861 C0.124 -0.856 0.127 -0.840 0.128 -0.833 C0.129 -0.827 0.130 -0.810 0.130 -0.802 C0.130 -0.794 0.128 -0.768 0.129 -0.762 C0.129 -0.756 0.130 -0.749 0.132 -0.747 C0.134 -0.744 0.143 -0.738 0.147 -0.738 C0.150 -0.738 0.159 -0.745 0.163 -0.748 C0.167 -0.750 0.177 -0.757 0.182 -0.760 C0.188 -0.763 0.206 -0.772 0.214 -0.774 C0.221 -0.777 0.240 -0.781 0.247 -0.781 C0.254 -0.781 0.271 -0.779 0.277 -0.777 C0.283 -0.775 0.296 -0.768 0.301 -0.765 C0.305 -0.762 0.314 -0.752 0.318 -0.747 C0.321 -0.743 0.329 -0.730 0.331 -0.725 C0.333 -0.721 0.333 -0.708 0.334 -0.704 C0.336 -0.701 0.344 -0.695 0.348 -0.693 C0.351 -0.691 0.362 -0.687 0.365 -0.684 C0.368 -0.682 0.374 -0.675 0.374 -0.671 C0.375 -0.666 0.373 -0.648 0.371 -0.641 C0.369 -0.635 0.359 -0.618 0.355 -0.612 C0.351 -0.605 0.340 -0.588 0.335 -0.582 C0.329 -0.575 0.313 -0.559 0.307 -0.553 C0.301 -0.546 0.286 -0.530 0.280 -0.524 C0.274 -0.518 0.258 -0.502 0.253 -0.496 C0.247 -0.491 0.236 -0.480 0.233 -0.476 C0.230 -0.473 0.227 -0.465 0.228 -0.463 C0.228 -0.460 0.234 -0.455 0.237 -0.454 C0.241 -0.454 0.250 -0.456 0.256 -0.457 C0.263 -0.459 0.289 -0.468 0.297 -0.470 C0.305 -0.473 0.321 -0.480 0.328 -0.483 C0.334 -0.485 0.351 -0.489 0.357 -0.489 C0.364 -0.490 0.382 -0.489 0.387 -0.488 C0.392 -0.487 0.402 -0.485 0.405 -0.482 C0.409 -0.479 0.415 -0.465 0.417 -0.459 C0.418 -0.454 0.419 -0.439 0.419 -0.433 C0.419 -0.427 0.416 -0.409 0.414 -0.402 C0.412 -0.396 0.406 -0.381 0.403 -0.375 C0.400 -0.369 0.390 -0.354 0.385 -0.348 C0.380 -0.342 0.364 -0.327 0.358 -0.322 C0.352 -0.317 0.337 -0.307 0.330 -0.303 C0.323 -0.299 0.303 -0.290 0.295 -0.286 C0.288 -0.282 0.268 -0.274 0.260 -0.270 C0.253 -0.266 0.233 -0.256 0.225 -0.252 C0.218 -0.248 0.200 -0.240 0.193 -0.237 C0.186 -0.233 0.169 -0.222 0.162 -0.219 C0.156 -0.216 0.139 -0.210 0.135 -0.208 C0.132 -0.206 0.131 -0.203 0.131 -0.201 C0.132 -0.200 0.137 -0.196 0.142 -0.195 C0.148 -0.195 0.175 -0.201 0.183 -0.201 C0.191 -0.201 0.207 -0.198 0.213 -0.197 C0.220 -0.195 0.238 -0.189 0.244 -0.186 C0.249 -0.183 0.261 -0.174 0.263 -0.170 C0.265 -0.167 0.264 -0.157 0.262 -0.153 C0.260 -0.149 0.247 -0.138 0.241 -0.135 C0.236 -0.132 0.222 -0.125 0.216 -0.123 C0.210 -0.121 0.194 -0.118 0.187 -0.116 C0.180 -0.114 0.158 -0.108 0.151 -0.107 C0.143 -0.106 0.124 -0.107 0.119 -0.107 C0.115 -0.106 0.106 -0.102 0.107 -0.101 C0.107 -0.099 0.119 -0.096 0.122 -0.094 C0.125 -0.091 0.132 -0.082 0.132 -0.078 C0.133 -0.074 0.129 -0.063 0.126 -0.059 C0.124 -0.056 0.112 -0.047 0.108 -0.046 C0.104 -0.044 0.094 -0.045 0.090 -0.046 C0.087 -0.047 0.078 -0.053 0.075 -0.054 C0.072 -0.055 0.064 -0.056 0.061 -0.054 C0.059 -0.052 0.053 -0.040 0.049 -0.036 C0.046 -0.031 0.035 -0.018 0.032 -0.014 C0.029 -0.011 0.024 -0.005 0.021 -0.004 C0.017 -0.002 0.005 0.001 0.000 -0.000 Z","veins":["M0.000 -0.000 C0.000 -0.012 0.002 -0.062 0.002 -0.087 C0.003 -0.112 0.003 -0.150 0.002 -0.177 C0.001 -0.203 -0.001 -0.245 -0.003 -0.273 C-0.004 -0.302 -0.008 -0.350 -0.009 -0.377 C-0.010 -0.405 -0.010 -0.439 -0.010 -0.466 C-0.010 -0.493 -0.007 -0.539 -0.008 -0.568 C-0.008 -0.596 -0.013 -0.640 -0.015 -0.667 C-0.017 -0.693 -0.019 -0.729 -0.021 -0.754 C-0.023 -0.779 -0.025 -0.820 -0.028 -0.843 C-0.031 -0.866 -0.040 -0.906 -0.042 -0.916","M0.002 -0.173 C-0.001 -0.175 -0.014 -0.182 -0.022 -0.186 C-0.031 -0.190 -0.044 -0.200 -0.055 -0.204 C-0.066 -0.208 -0.084 -0.211 -0.099 -0.216 C-0.114 -0.221 -0.143 -0.231 -0.161 -0.239 C-0.179 -0.246 -0.208 -0.259 -0.227 -0.266 C-0.245 -0.273 -0.272 -0.282 -0.290 -0.290 C-0.308 -0.298 -0.338 -0.314 -0.353 -0.323 C-0.369 -0.332 -0.393 -0.348 -0.399 -0.352","M0.002 -0.207 C0.007 -0.212 0.023 -0.232 0.035 -0.240 C0.046 -0.249 0.069 -0.258 0.086 -0.267 C0.104 -0.276 0.139 -0.293 0.161 -0.303 C0.183 -0.312 0.218 -0.324 0.241 -0.336 C0.264 -0.349 0.301 -0.376 0.322 -0.390 C0.342 -0.404 0.376 -0.431 0.385 -0.438","M-0.001 -0.291 C-0.006 -0.297 -0.022 -0.322 -0.032 -0.333 C-0.043 -0.345 -0.063 -0.362 -0.076 -0.373 C-0.088 -0.384 -0.108 -0.399 -0.123 -0.411 C-0.138 -0.423 -0.163 -0.444 -0.180 -0.458 C-0.198 -0.473 -0.228 -0.497 -0.247 -0.514 C-0.267 -0.532 -0.297 -0.566 -0.318 -0.582 C-0.338 -0.598 -0.382 -0.620 -0.393 -0.626","M-0.006 -0.374 C-0.002 -0.378 0.012 -0.393 0.021 -0.403 C0.030 -0.412 0.046 -0.427 0.059 -0.439 C0.072 -0.452 0.097 -0.475 0.114 -0.492 C0.131 -0.510 0.162 -0.542 0.181 -0.562 C0.200 -0.582 0.230 -0.613 0.247 -0.634 C0.264 -0.655 0.293 -0.699 0.300 -0.710","M-0.009 -0.472 C-0.014 -0.478 -0.034 -0.502 -0.046 -0.517 C-0.058 -0.531 -0.081 -0.559 -0.094 -0.575 C-0.106 -0.592 -0.124 -0.617 -0.137 -0.634 C-0.149 -0.650 -0.167 -0.674 -0.180 -0.693 C-0.193 -0.712 -0.217 -0.748 -0.229 -0.767 C-0.241 -0.785 -0.260 -0.816 -0.265 -0.824","M-0.017 -0.673 C-0.014 -0.678 -0.000 -0.700 0.007 -0.713 C0.014 -0.725 0.025 -0.749 0.033 -0.763 C0.040 -0.777 0.052 -0.797 0.060 -0.812 C0.069 -0.827 0.090 -0.860 0.095 -0.868","M-0.020 -0.761 C-0.024 -0.767 -0.037 -0.792 -0.044 -0.805 C-0.051 -0.817 -0.063 -0.837 -0.070 -0.849 C-0.077 -0.862 -0.089 -0.886 -0.092 -0.892","M0.009 -0.116 C0.015 -0.119 0.040 -0.132 0.054 -0.138 C0.068 -0.144 0.091 -0.153 0.107 -0.157 C0.124 -0.162 0.150 -0.168 0.168 -0.170 C0.187 -0.173 0.229 -0.173 0.239 -0.174","M-0.058 -0.204 C-0.062 -0.203 -0.079 -0.201 -0.089 -0.200 C-0.098 -0.199 -0.122 -0.195 -0.128 -0.195","M-0.161 -0.239 C-0.166 -0.237 -0.188 -0.230 -0.198 -0.227 C-0.208 -0.224 -0.227 -0.219 -0.232 -0.218","M-0.290 -0.290 C-0.296 -0.288 -0.318 -0.282 -0.328 -0.280 C-0.337 -0.278 -0.354 -0.276 -0.358 -0.276","M0.114 -0.492 C0.117 -0.489 0.127 -0.473 0.138 -0.469 C0.148 -0.464 0.181 -0.459 0.189 -0.458","M0.181 -0.562 C0.188 -0.561 0.214 -0.553 0.228 -0.553 C0.241 -0.552 0.269 -0.559 0.276 -0.560","M0.247 -0.634 C0.253 -0.633 0.275 -0.623 0.287 -0.622 C0.298 -0.620 0.322 -0.622 0.328 -0.622","M-0.247 -0.514 C-0.252 -0.512 -0.273 -0.503 -0.283 -0.499 C-0.294 -0.496 -0.316 -0.492 -0.322 -0.491","M-0.318 -0.582 C-0.322 -0.580 -0.339 -0.569 -0.348 -0.566 C-0.357 -0.564 -0.375 -0.564 -0.379 -0.563","M-0.137 -0.634 C-0.143 -0.633 -0.171 -0.628 -0.183 -0.628 C-0.196 -0.629 -0.220 -0.636 -0.226 -0.637","M-0.180 -0.693 C-0.178 -0.697 -0.168 -0.716 -0.165 -0.724 C-0.162 -0.732 -0.157 -0.747 -0.156 -0.751","M0.096 -0.271 C0.100 -0.268 0.112 -0.259 0.120 -0.254 C0.128 -0.250 0.148 -0.241 0.153 -0.239","M0.241 -0.336 C0.244 -0.334 0.256 -0.322 0.264 -0.317 C0.272 -0.313 0.292 -0.307 0.296 -0.306"],"petiole":"M0.002 0.004 C0.001 0.006 -0.001 0.020 -0.001 0.023"},"3":{"outline":"M0.000 -0.000 C-0.004 -0.001 -0.016 -0.009 -0.019 -0.011 C-0.022 -0.014 -0.024 -0.022 -0.027 -0.023 C-0.030 -0.024 -0.042 -0.019 -0.046 -0.020 C-0.050 -0.022 -0.060 -0.033 -0.064 -0.037 C-0.068 -0.041 -0.079 -0.051 -0.081 -0.055 C-0.084 -0.059 -0.089 -0.071 -0.088 -0.074 C-0.088 -0.077 -0.083 -0.082 -0.079 -0.084 C-0.075 -0.086 -0.056 -0.086 -0.054 -0.088 C-0.052 -0.091 -0.058 -0.100 -0.062 -0.103 C-0.067 -0.106 -0.088 -0.110 -0.096 -0.112 C-0.103 -0.113 -0.125 -0.116 -0.131 -0.117 C-0.137 -0.119 -0.149 -0.124 -0.152 -0.126 C-0.155 -0.127 -0.156 -0.129 -0.155 -0.132 C-0.154 -0.135 -0.149 -0.147 -0.144 -0.151 C-0.140 -0.154 -0.122 -0.160 -0.115 -0.162 C-0.108 -0.164 -0.086 -0.169 -0.081 -0.170 C-0.076 -0.172 -0.069 -0.173 -0.070 -0.176 C-0.071 -0.180 -0.084 -0.197 -0.087 -0.200 C-0.091 -0.203 -0.101 -0.201 -0.106 -0.201 C-0.111 -0.201 -0.125 -0.198 -0.131 -0.198 C-0.137 -0.198 -0.153 -0.201 -0.160 -0.203 C-0.166 -0.204 -0.184 -0.211 -0.190 -0.213 C-0.196 -0.215 -0.207 -0.222 -0.213 -0.223 C-0.220 -0.225 -0.239 -0.229 -0.247 -0.231 C-0.254 -0.232 -0.274 -0.237 -0.281 -0.239 C-0.289 -0.241 -0.306 -0.246 -0.312 -0.249 C-0.319 -0.251 -0.335 -0.258 -0.340 -0.262 C-0.346 -0.265 -0.358 -0.278 -0.361 -0.282 C-0.363 -0.286 -0.365 -0.294 -0.363 -0.298 C-0.362 -0.301 -0.345 -0.310 -0.346 -0.314 C-0.346 -0.318 -0.363 -0.327 -0.369 -0.331 C-0.374 -0.336 -0.391 -0.349 -0.395 -0.353 C-0.399 -0.358 -0.402 -0.371 -0.401 -0.376 C-0.400 -0.380 -0.393 -0.392 -0.389 -0.394 C-0.386 -0.397 -0.374 -0.401 -0.368 -0.402 C-0.362 -0.402 -0.345 -0.402 -0.336 -0.401 C-0.327 -0.400 -0.295 -0.394 -0.285 -0.392 C-0.276 -0.390 -0.257 -0.385 -0.248 -0.383 C-0.240 -0.381 -0.216 -0.373 -0.208 -0.372 C-0.201 -0.371 -0.186 -0.371 -0.182 -0.372 C-0.178 -0.372 -0.173 -0.376 -0.174 -0.378 C-0.174 -0.380 -0.179 -0.389 -0.183 -0.392 C-0.187 -0.395 -0.205 -0.404 -0.212 -0.409 C-0.218 -0.413 -0.236 -0.427 -0.243 -0.432 C-0.250 -0.437 -0.269 -0.448 -0.276 -0.454 C-0.283 -0.459 -0.301 -0.475 -0.308 -0.482 C-0.314 -0.489 -0.332 -0.511 -0.338 -0.519 C-0.344 -0.527 -0.357 -0.547 -0.361 -0.555 C-0.365 -0.562 -0.374 -0.580 -0.376 -0.587 C-0.378 -0.594 -0.380 -0.610 -0.379 -0.617 C-0.378 -0.623 -0.372 -0.641 -0.369 -0.647 C-0.367 -0.653 -0.358 -0.667 -0.353 -0.672 C-0.349 -0.676 -0.334 -0.683 -0.328 -0.685 C-0.322 -0.687 -0.306 -0.687 -0.299 -0.686 C-0.293 -0.686 -0.278 -0.680 -0.271 -0.678 C-0.264 -0.676 -0.243 -0.669 -0.237 -0.667 C-0.231 -0.665 -0.219 -0.659 -0.216 -0.659 C-0.213 -0.659 -0.208 -0.661 -0.208 -0.664 C-0.208 -0.667 -0.212 -0.680 -0.214 -0.685 C-0.216 -0.690 -0.225 -0.704 -0.229 -0.711 C-0.232 -0.718 -0.243 -0.738 -0.246 -0.746 C-0.249 -0.754 -0.256 -0.777 -0.257 -0.784 C-0.259 -0.792 -0.261 -0.809 -0.261 -0.817 C-0.261 -0.824 -0.259 -0.843 -0.257 -0.850 C-0.254 -0.857 -0.243 -0.873 -0.238 -0.878 C-0.233 -0.883 -0.217 -0.892 -0.211 -0.894 C-0.206 -0.897 -0.192 -0.899 -0.187 -0.899 C-0.181 -0.898 -0.168 -0.894 -0.162 -0.892 C-0.157 -0.889 -0.140 -0.879 -0.134 -0.876 C-0.128 -0.873 -0.113 -0.863 -0.109 -0.861 C-0.105 -0.859 -0.099 -0.855 -0.097 -0.858 C-0.095 -0.861 -0.094 -0.884 -0.093 -0.892 C-0.092 -0.899 -0.089 -0.918 -0.088 -0.925 C-0.087 -0.933 -0.083 -0.950 -0.081 -0.957 C-0.079 -0.964 -0.074 -0.984 -0.071 -0.990 C-0.068 -0.995 -0.061 -1.006 -0.058 -1.008 C-0.054 -1.010 -0.044 -1.009 -0.040 -1.007 C-0.036 -1.006 -0.025 -0.998 -0.021 -0.997 C-0.018 -0.997 -0.012 -0.999 -0.010 -1.000 C-0.007 -1.002 -0.001 -1.009 0.002 -1.011 C0.005 -1.013 0.013 -1.018 0.017 -1.017 C0.020 -1.016 0.030 -1.008 0.034 -1.004 C0.037 -1.000 0.047 -0.987 0.051 -0.981 C0.055 -0.976 0.066 -0.959 0.070 -0.955 C0.073 -0.952 0.078 -0.949 0.082 -0.950 C0.086 -0.951 0.101 -0.961 0.106 -0.963 C0.111 -0.964 0.123 -0.966 0.128 -0.965 C0.132 -0.964 0.142 -0.957 0.145 -0.953 C0.148 -0.950 0.155 -0.938 0.157 -0.932 C0.159 -0.926 0.163 -0.909 0.164 -0.902 C0.165 -0.895 0.166 -0.877 0.166 -0.868 C0.167 -0.860 0.166 -0.831 0.167 -0.825 C0.167 -0.818 0.169 -0.811 0.171 -0.808 C0.173 -0.805 0.182 -0.798 0.185 -0.798 C0.188 -0.799 0.197 -0.806 0.201 -0.809 C0.204 -0.811 0.214 -0.819 0.220 -0.822 C0.225 -0.825 0.243 -0.834 0.250 -0.837 C0.257 -0.839 0.276 -0.843 0.283 -0.843 C0.290 -0.843 0.307 -0.840 0.312 -0.838 C0.318 -0.836 0.332 -0.828 0.336 -0.825 C0.341 -0.821 0.351 -0.810 0.354 -0.805 C0.358 -0.801 0.367 -0.786 0.369 -0.781 C0.371 -0.776 0.371 -0.763 0.373 -0.759 C0.375 -0.755 0.383 -0.749 0.387 -0.746 C0.390 -0.744 0.401 -0.739 0.404 -0.736 C0.407 -0.734 0.413 -0.727 0.414 -0.722 C0.415 -0.717 0.414 -0.697 0.412 -0.690 C0.410 -0.683 0.400 -0.666 0.396 -0.659 C0.392 -0.652 0.380 -0.634 0.375 -0.627 C0.370 -0.620 0.353 -0.603 0.346 -0.596 C0.340 -0.589 0.325 -0.572 0.319 -0.565 C0.312 -0.559 0.296 -0.541 0.290 -0.536 C0.285 -0.530 0.273 -0.518 0.270 -0.514 C0.267 -0.511 0.263 -0.503 0.263 -0.500 C0.264 -0.497 0.270 -0.492 0.273 -0.491 C0.276 -0.490 0.285 -0.492 0.292 -0.494 C0.298 -0.496 0.325 -0.505 0.333 -0.507 C0.341 -0.510 0.358 -0.518 0.365 -0.520 C0.371 -0.522 0.388 -0.526 0.395 -0.527 C0.402 -0.528 0.419 -0.526 0.424 -0.525 C0.430 -0.524 0.439 -0.522 0.443 -0.519 C0.446 -0.515 0.452 -0.500 0.453 -0.494 C0.454 -0.488 0.454 -0.472 0.453 -0.466 C0.452 -0.459 0.447 -0.439 0.445 -0.433 C0.443 -0.426 0.435 -0.410 0.431 -0.403 C0.427 -0.397 0.416 -0.381 0.410 -0.375 C0.405 -0.369 0.386 -0.352 0.380 -0.347 C0.373 -0.342 0.358 -0.331 0.350 -0.327 C0.343 -0.322 0.322 -0.312 0.314 -0.308 C0.306 -0.305 0.286 -0.296 0.278 -0.292 C0.270 -0.288 0.249 -0.276 0.241 -0.272 C0.233 -0.268 0.215 -0.260 0.208 -0.256 C0.201 -0.252 0.182 -0.240 0.176 -0.237 C0.169 -0.233 0.152 -0.227 0.149 -0.225 C0.145 -0.223 0.144 -0.219 0.144 -0.218 C0.145 -0.216 0.148 -0.212 0.154 -0.212 C0.159 -0.212 0.186 -0.217 0.194 -0.217 C0.201 -0.218 0.216 -0.214 0.222 -0.213 C0.228 -0.211 0.245 -0.204 0.250 -0.201 C0.255 -0.198 0.265 -0.188 0.266 -0.184 C0.268 -0.180 0.265 -0.170 0.262 -0.165 C0.259 -0.161 0.245 -0.149 0.240 -0.146 C0.235 -0.142 0.220 -0.135 0.214 -0.133 C0.208 -0.131 0.193 -0.127 0.186 -0.125 C0.179 -0.124 0.158 -0.117 0.151 -0.116 C0.144 -0.115 0.126 -0.116 0.121 -0.115 C0.117 -0.115 0.109 -0.111 0.109 -0.109 C0.109 -0.108 0.120 -0.104 0.122 -0.102 C0.125 -0.099 0.130 -0.088 0.130 -0.084 C0.130 -0.080 0.125 -0.068 0.122 -0.064 C0.119 -0.061 0.107 -0.051 0.104 -0.049 C0.100 -0.048 0.090 -0.049 0.087 -0.050 C0.084 -0.051 0.077 -0.057 0.074 -0.058 C0.071 -0.059 0.064 -0.061 0.061 -0.059 C0.059 -0.057 0.052 -0.044 0.048 -0.039 C0.045 -0.034 0.033 -0.020 0.030 -0.016 C0.027 -0.012 0.022 -0.006 0.019 -0.004 C0.016 -0.002 0.004 0.001 0.000 -0.000 Z","veins":["M0.000 -0.000 C0.001 -0.013 0.007 -0.067 0.010 -0.094 C0.012 -0.121 0.016 -0.163 0.018 -0.192 C0.019 -0.221 0.020 -0.266 0.021 -0.297 C0.022 -0.328 0.021 -0.380 0.022 -0.410 C0.022 -0.440 0.024 -0.478 0.025 -0.507 C0.027 -0.536 0.031 -0.586 0.031 -0.617 C0.031 -0.648 0.027 -0.696 0.025 -0.724 C0.024 -0.753 0.021 -0.793 0.019 -0.820 C0.017 -0.847 0.015 -0.891 0.012 -0.916 C0.009 -0.941 -0.000 -0.984 -0.002 -0.996","M0.018 -0.188 C0.014 -0.190 0.002 -0.197 -0.005 -0.202 C-0.013 -0.206 -0.025 -0.216 -0.035 -0.220 C-0.045 -0.224 -0.062 -0.227 -0.077 -0.232 C-0.091 -0.237 -0.119 -0.247 -0.136 -0.254 C-0.153 -0.261 -0.181 -0.273 -0.199 -0.280 C-0.217 -0.287 -0.243 -0.295 -0.261 -0.303 C-0.278 -0.311 -0.307 -0.326 -0.322 -0.335 C-0.338 -0.343 -0.362 -0.358 -0.368 -0.362","M0.020 -0.225 C0.025 -0.230 0.042 -0.252 0.055 -0.261 C0.067 -0.270 0.089 -0.280 0.108 -0.290 C0.126 -0.299 0.161 -0.317 0.184 -0.328 C0.207 -0.338 0.243 -0.350 0.267 -0.363 C0.290 -0.376 0.330 -0.405 0.352 -0.421 C0.373 -0.436 0.409 -0.464 0.419 -0.471","M0.024 -0.316 C0.020 -0.323 0.006 -0.349 -0.004 -0.361 C-0.014 -0.373 -0.033 -0.391 -0.045 -0.402 C-0.057 -0.413 -0.076 -0.427 -0.091 -0.439 C-0.105 -0.451 -0.129 -0.472 -0.146 -0.487 C-0.164 -0.501 -0.193 -0.524 -0.212 -0.541 C-0.231 -0.558 -0.261 -0.592 -0.281 -0.607 C-0.301 -0.622 -0.344 -0.640 -0.355 -0.646","M0.025 -0.406 C0.029 -0.411 0.043 -0.427 0.053 -0.437 C0.062 -0.447 0.079 -0.463 0.093 -0.477 C0.107 -0.490 0.133 -0.515 0.151 -0.533 C0.169 -0.552 0.201 -0.587 0.221 -0.608 C0.240 -0.630 0.271 -0.663 0.287 -0.685 C0.304 -0.707 0.331 -0.754 0.339 -0.765","M0.026 -0.513 C0.021 -0.519 0.002 -0.544 -0.009 -0.559 C-0.021 -0.574 -0.043 -0.601 -0.055 -0.618 C-0.068 -0.635 -0.085 -0.661 -0.097 -0.678 C-0.109 -0.694 -0.126 -0.718 -0.139 -0.737 C-0.151 -0.755 -0.174 -0.791 -0.186 -0.810 C-0.197 -0.828 -0.214 -0.858 -0.219 -0.866","M0.023 -0.731 C0.026 -0.737 0.040 -0.760 0.047 -0.774 C0.054 -0.788 0.065 -0.813 0.072 -0.828 C0.079 -0.843 0.090 -0.864 0.098 -0.880 C0.107 -0.896 0.126 -0.932 0.130 -0.940","M0.020 -0.827 C0.016 -0.833 0.004 -0.860 -0.003 -0.873 C-0.010 -0.886 -0.022 -0.906 -0.029 -0.919 C-0.035 -0.931 -0.047 -0.956 -0.050 -0.962","M0.018 -0.126 C0.025 -0.130 0.050 -0.144 0.064 -0.150 C0.077 -0.156 0.100 -0.165 0.116 -0.170 C0.132 -0.175 0.158 -0.182 0.176 -0.184 C0.194 -0.187 0.234 -0.187 0.244 -0.188","M-0.038 -0.220 C-0.042 -0.219 -0.058 -0.217 -0.068 -0.215 C-0.078 -0.213 -0.101 -0.209 -0.106 -0.208","M-0.136 -0.254 C-0.141 -0.252 -0.163 -0.243 -0.173 -0.240 C-0.183 -0.237 -0.201 -0.231 -0.205 -0.230","M-0.261 -0.303 C-0.266 -0.301 -0.288 -0.293 -0.298 -0.291 C-0.307 -0.288 -0.323 -0.286 -0.328 -0.286","M0.151 -0.533 C0.154 -0.530 0.163 -0.513 0.173 -0.507 C0.184 -0.502 0.217 -0.497 0.224 -0.495","M0.221 -0.608 C0.227 -0.607 0.254 -0.598 0.267 -0.597 C0.281 -0.596 0.309 -0.603 0.316 -0.604","M0.287 -0.685 C0.293 -0.683 0.316 -0.673 0.327 -0.670 C0.339 -0.668 0.362 -0.670 0.368 -0.670","M-0.212 -0.541 C-0.217 -0.538 -0.238 -0.527 -0.249 -0.523 C-0.259 -0.518 -0.282 -0.513 -0.287 -0.511","M-0.281 -0.607 C-0.285 -0.604 -0.303 -0.591 -0.312 -0.588 C-0.321 -0.584 -0.339 -0.583 -0.343 -0.582","M-0.097 -0.678 C-0.104 -0.676 -0.131 -0.668 -0.144 -0.668 C-0.157 -0.667 -0.181 -0.672 -0.187 -0.673","M-0.139 -0.737 C-0.137 -0.742 -0.127 -0.762 -0.124 -0.771 C-0.120 -0.780 -0.115 -0.797 -0.114 -0.801","M0.118 -0.293 C0.121 -0.291 0.132 -0.281 0.139 -0.276 C0.147 -0.271 0.165 -0.261 0.169 -0.259","M0.267 -0.363 C0.269 -0.360 0.280 -0.347 0.287 -0.343 C0.294 -0.338 0.313 -0.332 0.317 -0.330"],"petiole":"M0.002 0.004 C0.001 0.007 -0.001 0.022 -0.001 0.025"}}},"holly":{"species":"Ilex aquifolium","attachment":[0,0],"axis":"negative y","variants":{"0":{"outline":"M0.000 -0.000 C-0.010 0.003 -0.036 -0.012 -0.044 -0.017 C-0.052 -0.021 -0.065 -0.038 -0.072 -0.045 C-0.079 -0.052 -0.096 -0.073 -0.107 -0.077 C-0.117 -0.081 -0.157 -0.082 -0.170 -0.081 C-0.182 -0.080 -0.219 -0.070 -0.223 -0.069 C-0.218 -0.071 -0.167 -0.089 -0.159 -0.094 C-0.152 -0.100 -0.150 -0.115 -0.154 -0.120 C-0.159 -0.125 -0.184 -0.138 -0.200 -0.141 C-0.215 -0.145 -0.286 -0.151 -0.294 -0.152 C-0.288 -0.152 -0.237 -0.153 -0.222 -0.158 C-0.208 -0.163 -0.171 -0.188 -0.165 -0.198 C-0.158 -0.208 -0.162 -0.237 -0.165 -0.246 C-0.168 -0.255 -0.191 -0.272 -0.194 -0.280 C-0.198 -0.288 -0.195 -0.307 -0.198 -0.319 C-0.201 -0.331 -0.214 -0.375 -0.220 -0.389 C-0.227 -0.404 -0.247 -0.440 -0.257 -0.453 C-0.266 -0.467 -0.292 -0.500 -0.303 -0.515 C-0.315 -0.530 -0.356 -0.582 -0.361 -0.588 C-0.356 -0.585 -0.311 -0.558 -0.299 -0.554 C-0.286 -0.549 -0.255 -0.546 -0.246 -0.547 C-0.237 -0.548 -0.222 -0.559 -0.218 -0.565 C-0.214 -0.570 -0.211 -0.591 -0.213 -0.601 C-0.215 -0.610 -0.226 -0.639 -0.233 -0.650 C-0.239 -0.661 -0.264 -0.689 -0.274 -0.699 C-0.283 -0.710 -0.316 -0.742 -0.319 -0.745 C-0.314 -0.743 -0.268 -0.718 -0.255 -0.712 C-0.243 -0.706 -0.215 -0.687 -0.207 -0.688 C-0.198 -0.690 -0.180 -0.716 -0.175 -0.725 C-0.170 -0.735 -0.164 -0.766 -0.163 -0.776 C-0.161 -0.787 -0.163 -0.821 -0.163 -0.825 C-0.160 -0.822 -0.133 -0.794 -0.126 -0.793 C-0.119 -0.792 -0.107 -0.809 -0.100 -0.818 C-0.092 -0.827 -0.066 -0.866 -0.058 -0.879 C-0.049 -0.892 -0.031 -0.919 -0.025 -0.932 C-0.018 -0.946 -0.002 -0.995 0.000 -1.000 C-0.001 -0.995 -0.008 -0.951 -0.007 -0.939 C-0.007 -0.927 -0.001 -0.895 0.003 -0.893 C0.008 -0.892 0.030 -0.919 0.036 -0.928 C0.042 -0.936 0.055 -0.956 0.059 -0.968 C0.062 -0.980 0.065 -1.034 0.066 -1.040 C0.069 -1.036 0.098 -1.004 0.107 -0.993 C0.115 -0.981 0.135 -0.948 0.144 -0.937 C0.153 -0.925 0.180 -0.897 0.190 -0.889 C0.200 -0.880 0.228 -0.865 0.237 -0.862 C0.246 -0.859 0.264 -0.858 0.272 -0.859 C0.280 -0.860 0.307 -0.870 0.310 -0.871 C0.307 -0.867 0.282 -0.834 0.275 -0.822 C0.269 -0.811 0.256 -0.779 0.251 -0.766 C0.246 -0.753 0.232 -0.716 0.228 -0.704 C0.223 -0.692 0.213 -0.666 0.210 -0.654 C0.207 -0.642 0.200 -0.608 0.199 -0.598 C0.198 -0.587 0.194 -0.567 0.197 -0.560 C0.200 -0.553 0.216 -0.540 0.225 -0.534 C0.233 -0.528 0.264 -0.508 0.277 -0.506 C0.290 -0.503 0.340 -0.513 0.345 -0.513 C0.341 -0.511 0.301 -0.494 0.289 -0.487 C0.278 -0.480 0.245 -0.462 0.238 -0.454 C0.231 -0.445 0.221 -0.419 0.223 -0.412 C0.226 -0.405 0.255 -0.394 0.264 -0.390 C0.272 -0.385 0.297 -0.373 0.300 -0.371 C0.297 -0.372 0.263 -0.379 0.253 -0.376 C0.244 -0.374 0.221 -0.355 0.215 -0.346 C0.208 -0.337 0.196 -0.303 0.195 -0.293 C0.193 -0.283 0.197 -0.261 0.201 -0.254 C0.206 -0.247 0.222 -0.235 0.233 -0.232 C0.245 -0.229 0.297 -0.225 0.302 -0.224 C0.296 -0.223 0.242 -0.215 0.227 -0.212 C0.213 -0.209 0.182 -0.202 0.172 -0.196 C0.162 -0.191 0.146 -0.170 0.140 -0.162 C0.133 -0.153 0.120 -0.128 0.115 -0.118 C0.110 -0.109 0.100 -0.084 0.093 -0.075 C0.085 -0.067 0.059 -0.052 0.049 -0.044 C0.039 -0.035 0.010 -0.003 0.000 -0.000 Z","veins":["M0.000 -0.000 C-0.001 -0.015 -0.004 -0.075 -0.006 -0.106 C-0.008 -0.137 -0.013 -0.187 -0.014 -0.220 C-0.014 -0.253 -0.011 -0.305 -0.009 -0.339 C-0.008 -0.374 -0.009 -0.428 -0.006 -0.464 C-0.004 -0.499 0.006 -0.557 0.010 -0.591 C0.013 -0.625 0.019 -0.671 0.021 -0.704 C0.022 -0.737 0.022 -0.791 0.020 -0.822 C0.018 -0.853 0.010 -0.898 0.007 -0.924 C0.004 -0.949 0.001 -0.989 0.000 -1.000","M-0.009 -0.339 C-0.006 -0.349 0.002 -0.388 0.014 -0.409 C0.027 -0.431 0.063 -0.473 0.079 -0.492 C0.095 -0.510 0.120 -0.531 0.127 -0.538","M-0.006 -0.464 C-0.011 -0.472 -0.028 -0.505 -0.041 -0.520 C-0.054 -0.535 -0.090 -0.562 -0.098 -0.568","M0.021 -0.704 C0.016 -0.712 0.001 -0.745 -0.011 -0.758 C-0.022 -0.772 -0.053 -0.792 -0.060 -0.798"],"petiole":"M0.000 -0.000 C0.000 0.003 0.003 0.023 0.003 0.026"},"1":{"outline":"M0.000 -0.000 C-0.009 0.003 -0.032 -0.012 -0.039 -0.017 C-0.046 -0.022 -0.058 -0.040 -0.064 -0.047 C-0.071 -0.054 -0.086 -0.076 -0.095 -0.080 C-0.105 -0.085 -0.140 -0.086 -0.152 -0.085 C-0.163 -0.084 -0.196 -0.073 -0.199 -0.072 C-0.195 -0.074 -0.149 -0.093 -0.142 -0.099 C-0.135 -0.104 -0.134 -0.120 -0.138 -0.125 C-0.142 -0.130 -0.165 -0.144 -0.179 -0.148 C-0.192 -0.152 -0.256 -0.158 -0.263 -0.159 C-0.258 -0.159 -0.212 -0.160 -0.199 -0.165 C-0.186 -0.170 -0.152 -0.197 -0.147 -0.207 C-0.141 -0.217 -0.144 -0.248 -0.146 -0.257 C-0.149 -0.267 -0.169 -0.284 -0.173 -0.292 C-0.176 -0.301 -0.173 -0.321 -0.175 -0.334 C-0.178 -0.346 -0.188 -0.392 -0.194 -0.407 C-0.199 -0.423 -0.217 -0.460 -0.225 -0.474 C-0.233 -0.489 -0.256 -0.524 -0.266 -0.540 C-0.276 -0.555 -0.313 -0.610 -0.317 -0.617 C-0.312 -0.614 -0.272 -0.585 -0.261 -0.580 C-0.249 -0.575 -0.220 -0.571 -0.212 -0.573 C-0.204 -0.574 -0.189 -0.584 -0.185 -0.590 C-0.181 -0.596 -0.178 -0.618 -0.179 -0.628 C-0.180 -0.638 -0.189 -0.668 -0.194 -0.680 C-0.200 -0.691 -0.222 -0.721 -0.230 -0.732 C-0.239 -0.743 -0.267 -0.777 -0.270 -0.781 C-0.266 -0.778 -0.223 -0.752 -0.212 -0.745 C-0.201 -0.738 -0.176 -0.718 -0.168 -0.719 C-0.159 -0.721 -0.141 -0.747 -0.136 -0.757 C-0.130 -0.767 -0.123 -0.799 -0.121 -0.811 C-0.119 -0.822 -0.118 -0.857 -0.117 -0.861 C-0.115 -0.858 -0.091 -0.828 -0.085 -0.827 C-0.078 -0.826 -0.066 -0.843 -0.058 -0.853 C-0.050 -0.862 -0.021 -0.902 -0.012 -0.915 C-0.003 -0.928 0.017 -0.957 0.024 -0.970 C0.032 -0.984 0.053 -1.034 0.055 -1.040 C0.054 -1.035 0.042 -0.989 0.042 -0.977 C0.041 -0.965 0.043 -0.930 0.047 -0.929 C0.052 -0.928 0.075 -0.957 0.081 -0.966 C0.088 -0.974 0.104 -0.995 0.108 -1.008 C0.112 -1.021 0.118 -1.077 0.118 -1.083 C0.121 -1.079 0.149 -1.047 0.156 -1.035 C0.164 -1.023 0.178 -0.989 0.186 -0.978 C0.193 -0.966 0.216 -0.937 0.224 -0.928 C0.233 -0.920 0.257 -0.905 0.266 -0.901 C0.274 -0.898 0.291 -0.898 0.299 -0.900 C0.307 -0.901 0.333 -0.911 0.336 -0.912 C0.333 -0.908 0.306 -0.873 0.298 -0.861 C0.291 -0.849 0.275 -0.815 0.269 -0.801 C0.263 -0.787 0.247 -0.749 0.241 -0.736 C0.236 -0.723 0.224 -0.696 0.220 -0.684 C0.216 -0.671 0.207 -0.635 0.205 -0.624 C0.203 -0.614 0.198 -0.592 0.200 -0.585 C0.202 -0.577 0.216 -0.564 0.224 -0.558 C0.232 -0.552 0.258 -0.532 0.270 -0.529 C0.282 -0.527 0.329 -0.538 0.334 -0.538 C0.330 -0.536 0.292 -0.517 0.280 -0.510 C0.269 -0.503 0.238 -0.483 0.231 -0.474 C0.223 -0.466 0.213 -0.439 0.215 -0.431 C0.217 -0.424 0.243 -0.412 0.250 -0.408 C0.258 -0.403 0.280 -0.390 0.283 -0.389 C0.279 -0.389 0.249 -0.397 0.240 -0.394 C0.231 -0.391 0.209 -0.371 0.203 -0.362 C0.197 -0.352 0.184 -0.317 0.182 -0.306 C0.180 -0.295 0.183 -0.272 0.186 -0.266 C0.190 -0.259 0.205 -0.246 0.214 -0.243 C0.224 -0.239 0.272 -0.235 0.277 -0.235 C0.271 -0.234 0.221 -0.225 0.208 -0.221 C0.195 -0.218 0.166 -0.211 0.157 -0.205 C0.149 -0.199 0.133 -0.178 0.127 -0.169 C0.121 -0.160 0.109 -0.133 0.104 -0.123 C0.099 -0.113 0.090 -0.087 0.083 -0.079 C0.077 -0.070 0.053 -0.054 0.044 -0.046 C0.035 -0.037 0.009 -0.003 0.000 -0.000 Z","veins":["M0.000 -0.000 C-0.001 -0.016 -0.003 -0.078 -0.005 -0.110 C-0.006 -0.143 -0.010 -0.194 -0.010 -0.229 C-0.009 -0.263 -0.005 -0.317 -0.002 -0.353 C-0.000 -0.389 0.002 -0.445 0.006 -0.482 C0.010 -0.519 0.022 -0.579 0.028 -0.615 C0.034 -0.650 0.043 -0.698 0.047 -0.732 C0.051 -0.766 0.055 -0.823 0.056 -0.855 C0.057 -0.888 0.054 -0.935 0.054 -0.961 C0.054 -0.987 0.055 -1.029 0.055 -1.040","M-0.002 -0.353 C0.001 -0.363 0.010 -0.403 0.023 -0.426 C0.035 -0.448 0.070 -0.493 0.086 -0.512 C0.102 -0.531 0.127 -0.554 0.134 -0.561","M0.006 -0.482 C0.002 -0.491 -0.012 -0.526 -0.023 -0.541 C-0.034 -0.557 -0.066 -0.585 -0.073 -0.593","M0.047 -0.732 C0.043 -0.740 0.031 -0.775 0.022 -0.789 C0.012 -0.803 -0.016 -0.825 -0.022 -0.831"],"petiole":"M0.000 -0.000 C0.000 0.004 0.003 0.024 0.003 0.027"},"2":{"outline":"M0.000 -0.000 C-0.011 0.003 -0.039 -0.011 -0.048 -0.015 C-0.056 -0.020 -0.071 -0.035 -0.078 -0.042 C-0.085 -0.048 -0.104 -0.068 -0.115 -0.072 C-0.127 -0.075 -0.169 -0.077 -0.183 -0.076 C-0.196 -0.075 -0.236 -0.065 -0.240 -0.065 C-0.235 -0.066 -0.180 -0.083 -0.172 -0.088 C-0.163 -0.093 -0.162 -0.107 -0.166 -0.112 C-0.171 -0.117 -0.199 -0.129 -0.215 -0.132 C-0.232 -0.136 -0.308 -0.142 -0.316 -0.143 C-0.310 -0.144 -0.255 -0.143 -0.239 -0.148 C-0.224 -0.152 -0.184 -0.176 -0.178 -0.185 C-0.171 -0.194 -0.175 -0.221 -0.179 -0.230 C-0.182 -0.238 -0.206 -0.254 -0.210 -0.262 C-0.214 -0.269 -0.212 -0.287 -0.215 -0.299 C-0.218 -0.310 -0.232 -0.351 -0.239 -0.365 C-0.247 -0.379 -0.270 -0.413 -0.280 -0.426 C-0.290 -0.440 -0.318 -0.472 -0.330 -0.486 C-0.343 -0.501 -0.388 -0.552 -0.393 -0.558 C-0.387 -0.555 -0.340 -0.527 -0.327 -0.523 C-0.313 -0.518 -0.281 -0.514 -0.271 -0.514 C-0.262 -0.515 -0.246 -0.524 -0.242 -0.529 C-0.238 -0.535 -0.236 -0.554 -0.238 -0.563 C-0.240 -0.572 -0.253 -0.599 -0.261 -0.610 C-0.268 -0.621 -0.295 -0.648 -0.306 -0.659 C-0.316 -0.669 -0.351 -0.701 -0.355 -0.705 C-0.350 -0.702 -0.300 -0.676 -0.287 -0.669 C-0.274 -0.663 -0.244 -0.644 -0.235 -0.645 C-0.226 -0.645 -0.208 -0.669 -0.204 -0.677 C-0.199 -0.686 -0.194 -0.714 -0.194 -0.724 C-0.193 -0.735 -0.197 -0.766 -0.197 -0.770 C-0.194 -0.767 -0.164 -0.739 -0.157 -0.738 C-0.149 -0.736 -0.138 -0.751 -0.131 -0.759 C-0.123 -0.767 -0.098 -0.802 -0.091 -0.813 C-0.083 -0.824 -0.066 -0.848 -0.060 -0.860 C-0.055 -0.871 -0.042 -0.915 -0.040 -0.920 C-0.040 -0.916 -0.044 -0.875 -0.043 -0.865 C-0.042 -0.854 -0.033 -0.823 -0.028 -0.822 C-0.023 -0.821 -0.003 -0.848 0.002 -0.856 C0.008 -0.864 0.020 -0.883 0.023 -0.895 C0.026 -0.907 0.028 -0.957 0.028 -0.962 C0.031 -0.959 0.061 -0.932 0.070 -0.922 C0.080 -0.912 0.103 -0.883 0.113 -0.873 C0.124 -0.863 0.154 -0.838 0.165 -0.831 C0.176 -0.824 0.206 -0.812 0.216 -0.809 C0.225 -0.807 0.244 -0.808 0.253 -0.809 C0.261 -0.811 0.288 -0.822 0.291 -0.823 C0.288 -0.819 0.265 -0.786 0.259 -0.775 C0.253 -0.763 0.243 -0.732 0.238 -0.720 C0.234 -0.707 0.222 -0.672 0.218 -0.660 C0.214 -0.649 0.205 -0.624 0.203 -0.613 C0.200 -0.601 0.196 -0.569 0.195 -0.559 C0.194 -0.550 0.191 -0.530 0.195 -0.524 C0.198 -0.517 0.216 -0.506 0.225 -0.501 C0.235 -0.495 0.268 -0.478 0.282 -0.476 C0.296 -0.475 0.347 -0.486 0.353 -0.487 C0.349 -0.484 0.308 -0.466 0.296 -0.459 C0.284 -0.453 0.251 -0.434 0.243 -0.426 C0.236 -0.418 0.227 -0.393 0.230 -0.387 C0.233 -0.380 0.264 -0.371 0.274 -0.367 C0.283 -0.363 0.310 -0.352 0.313 -0.351 C0.309 -0.351 0.273 -0.357 0.263 -0.354 C0.253 -0.351 0.230 -0.333 0.223 -0.324 C0.217 -0.315 0.205 -0.284 0.204 -0.274 C0.203 -0.265 0.208 -0.244 0.212 -0.238 C0.217 -0.232 0.235 -0.221 0.247 -0.218 C0.259 -0.215 0.315 -0.212 0.321 -0.211 C0.315 -0.210 0.257 -0.202 0.241 -0.199 C0.226 -0.196 0.193 -0.188 0.182 -0.183 C0.172 -0.178 0.155 -0.159 0.149 -0.151 C0.142 -0.142 0.128 -0.119 0.123 -0.110 C0.117 -0.101 0.107 -0.078 0.099 -0.070 C0.092 -0.062 0.064 -0.048 0.053 -0.040 C0.042 -0.033 0.011 -0.003 0.000 -0.000 Z","veins":["M0.000 -0.000 C-0.001 -0.014 -0.005 -0.069 -0.007 -0.098 C-0.009 -0.126 -0.016 -0.172 -0.017 -0.203 C-0.018 -0.233 -0.015 -0.281 -0.015 -0.312 C-0.014 -0.344 -0.017 -0.394 -0.015 -0.427 C-0.014 -0.460 -0.006 -0.513 -0.004 -0.544 C-0.001 -0.576 0.002 -0.618 0.002 -0.649 C0.002 -0.679 -0.002 -0.729 -0.006 -0.757 C-0.010 -0.786 -0.022 -0.827 -0.027 -0.850 C-0.032 -0.873 -0.038 -0.910 -0.040 -0.920","M-0.015 -0.312 C-0.011 -0.321 -0.004 -0.357 0.009 -0.377 C0.021 -0.397 0.057 -0.438 0.073 -0.455 C0.089 -0.473 0.115 -0.494 0.122 -0.500","M-0.015 -0.427 C-0.021 -0.434 -0.040 -0.466 -0.054 -0.480 C-0.068 -0.494 -0.107 -0.521 -0.116 -0.527","M0.002 -0.649 C-0.003 -0.656 -0.021 -0.686 -0.034 -0.698 C-0.047 -0.711 -0.080 -0.732 -0.088 -0.738"],"petiole":"M0.000 -0.000 C0.000 0.003 0.003 0.021 0.004 0.024"},"3":{"outline":"M0.000 -0.000 C-0.010 0.003 -0.035 -0.012 -0.042 -0.017 C-0.050 -0.021 -0.062 -0.038 -0.068 -0.045 C-0.075 -0.051 -0.090 -0.073 -0.101 -0.077 C-0.111 -0.081 -0.150 -0.081 -0.163 -0.080 C-0.176 -0.080 -0.213 -0.069 -0.217 -0.068 C-0.212 -0.070 -0.160 -0.088 -0.152 -0.094 C-0.145 -0.099 -0.142 -0.114 -0.147 -0.119 C-0.151 -0.124 -0.176 -0.136 -0.192 -0.140 C-0.207 -0.143 -0.279 -0.148 -0.287 -0.149 C-0.281 -0.150 -0.229 -0.150 -0.214 -0.156 C-0.200 -0.161 -0.161 -0.186 -0.154 -0.196 C-0.148 -0.206 -0.150 -0.235 -0.154 -0.244 C-0.157 -0.253 -0.180 -0.269 -0.183 -0.277 C-0.187 -0.284 -0.184 -0.304 -0.187 -0.315 C-0.189 -0.327 -0.202 -0.370 -0.209 -0.384 C-0.215 -0.399 -0.237 -0.433 -0.247 -0.446 C-0.257 -0.460 -0.284 -0.492 -0.296 -0.506 C-0.309 -0.520 -0.352 -0.569 -0.357 -0.575 C-0.352 -0.573 -0.305 -0.548 -0.292 -0.544 C-0.279 -0.540 -0.246 -0.538 -0.236 -0.539 C-0.227 -0.541 -0.210 -0.551 -0.206 -0.557 C-0.202 -0.563 -0.199 -0.584 -0.201 -0.593 C-0.203 -0.602 -0.215 -0.630 -0.222 -0.641 C-0.229 -0.651 -0.256 -0.678 -0.266 -0.688 C-0.276 -0.698 -0.310 -0.727 -0.313 -0.731 C-0.308 -0.729 -0.259 -0.707 -0.246 -0.701 C-0.233 -0.695 -0.205 -0.678 -0.195 -0.680 C-0.186 -0.682 -0.168 -0.708 -0.163 -0.718 C-0.158 -0.727 -0.153 -0.758 -0.152 -0.769 C-0.151 -0.780 -0.154 -0.813 -0.154 -0.817 C-0.151 -0.814 -0.122 -0.787 -0.115 -0.787 C-0.108 -0.787 -0.096 -0.803 -0.089 -0.813 C-0.081 -0.823 -0.057 -0.863 -0.049 -0.876 C-0.041 -0.889 -0.025 -0.917 -0.019 -0.931 C-0.014 -0.945 -0.002 -0.994 0.000 -1.000 C-0.000 -0.995 -0.004 -0.950 -0.002 -0.939 C-0.001 -0.927 0.007 -0.894 0.012 -0.893 C0.017 -0.892 0.036 -0.921 0.041 -0.930 C0.047 -0.938 0.058 -0.959 0.060 -0.971 C0.063 -0.984 0.064 -1.038 0.065 -1.044 C0.068 -1.040 0.096 -1.010 0.105 -0.999 C0.114 -0.988 0.138 -0.956 0.148 -0.945 C0.159 -0.934 0.189 -0.906 0.200 -0.899 C0.211 -0.891 0.241 -0.877 0.250 -0.874 C0.260 -0.871 0.279 -0.872 0.287 -0.873 C0.295 -0.875 0.320 -0.886 0.323 -0.887 C0.321 -0.883 0.300 -0.848 0.295 -0.836 C0.290 -0.824 0.280 -0.791 0.276 -0.777 C0.272 -0.764 0.262 -0.726 0.258 -0.713 C0.254 -0.701 0.245 -0.674 0.243 -0.662 C0.240 -0.650 0.235 -0.615 0.234 -0.605 C0.233 -0.594 0.230 -0.573 0.233 -0.566 C0.236 -0.559 0.253 -0.547 0.263 -0.541 C0.272 -0.535 0.304 -0.516 0.319 -0.514 C0.333 -0.512 0.385 -0.523 0.391 -0.524 C0.386 -0.522 0.344 -0.503 0.332 -0.495 C0.319 -0.488 0.285 -0.469 0.277 -0.460 C0.269 -0.451 0.257 -0.425 0.260 -0.418 C0.263 -0.411 0.293 -0.400 0.302 -0.396 C0.310 -0.391 0.336 -0.379 0.339 -0.378 C0.335 -0.378 0.300 -0.385 0.290 -0.382 C0.280 -0.379 0.255 -0.360 0.248 -0.350 C0.240 -0.341 0.226 -0.307 0.223 -0.296 C0.221 -0.286 0.223 -0.264 0.227 -0.257 C0.231 -0.250 0.247 -0.238 0.258 -0.235 C0.269 -0.232 0.323 -0.229 0.328 -0.228 C0.322 -0.227 0.265 -0.218 0.249 -0.215 C0.234 -0.211 0.201 -0.204 0.191 -0.198 C0.180 -0.192 0.162 -0.172 0.154 -0.163 C0.147 -0.154 0.131 -0.129 0.125 -0.119 C0.119 -0.109 0.106 -0.084 0.098 -0.076 C0.090 -0.068 0.063 -0.052 0.052 -0.044 C0.041 -0.035 0.010 -0.003 0.000 -0.000 Z","veins":["M0.000 -0.000 C0.000 -0.015 0.002 -0.075 0.002 -0.106 C0.002 -0.137 0.000 -0.187 0.002 -0.220 C0.003 -0.253 0.010 -0.304 0.012 -0.339 C0.014 -0.374 0.015 -0.428 0.018 -0.463 C0.021 -0.499 0.031 -0.557 0.034 -0.591 C0.038 -0.625 0.042 -0.672 0.042 -0.705 C0.042 -0.738 0.038 -0.792 0.034 -0.823 C0.030 -0.854 0.018 -0.899 0.013 -0.924 C0.008 -0.949 0.002 -0.989 0.000 -1.000","M0.012 -0.339 C0.016 -0.349 0.026 -0.388 0.039 -0.410 C0.053 -0.432 0.091 -0.475 0.108 -0.494 C0.125 -0.513 0.152 -0.535 0.159 -0.542","M0.018 -0.463 C0.013 -0.471 -0.005 -0.504 -0.018 -0.519 C-0.032 -0.533 -0.071 -0.559 -0.079 -0.565","M0.042 -0.705 C0.037 -0.712 0.019 -0.745 0.006 -0.758 C-0.006 -0.771 -0.040 -0.790 -0.047 -0.795"],"petiole":"M0.000 -0.000 C0.000 0.003 0.003 0.023 0.003 0.026"}}},"ivy":{"species":"Hedera sp. (scanned specimens; exact species not independently confirmed)","source":"Andrikkos, Hedera_leaves.png, 2014-05-19, public domain, https://commons.wikimedia.org/wiki/File:Hedera_leaves.png","sourceSHA1":"38477a25b492326a5068125c29615426609bf537","attachment":[0,0],"axis":"negative y","variants":{"0":{"outline":"M0.007 0.055 L0.022 -0.004 L0.195 -0.012 L0.304 -0.055 L0.387 -0.140 L0.411 -0.221 L0.389 -0.322 L0.340 -0.452 L0.206 -0.717 L0.054 -0.879 L0.053 -0.932 L0.031 -1.004 L0.013 -1.004 L-0.065 -0.929 L-0.160 -0.802 L-0.285 -0.714 L-0.423 -0.559 L-0.476 -0.446 L-0.492 -0.328 L-0.482 -0.252 L-0.458 -0.183 L-0.388 -0.090 L-0.322 -0.050 L-0.236 -0.017 L-0.148 -0.003 L-0.030 -0.004 L-0.019 0.046 Z","veins":["M0.000 -0.000 L-0.005 -0.248 L-0.003 -0.551 L0.000 -1.000","M0.000 -0.000 L-0.228 -0.174 L-0.421 -0.320","M0.000 -0.000 L0.198 -0.102 L0.364 -0.238","M-0.016 -0.296 L0.119 -0.547 L0.210 -0.658"],"petiole":"M0.000 0.000"},"1":{"outline":"M-0.543 0.342 L-0.431 0.393 L-0.358 0.401 L-0.315 0.397 L-0.201 0.357 L-0.138 0.313 L-0.064 0.210 L-0.038 0.153 L-0.011 0.025 L0.026 0.118 L0.057 0.116 L0.080 0.253 L0.124 0.285 L0.111 0.225 L0.207 0.286 L0.297 0.307 L0.351 0.303 L0.444 0.269 L0.494 0.201 L0.514 0.153 L0.555 0.122 L0.582 0.069 L0.666 -0.034 L0.710 -0.116 L0.755 -0.275 L0.802 -0.357 L0.796 -0.374 L0.778 -0.382 L0.685 -0.400 L0.560 -0.461 L0.466 -0.477 L0.425 -0.496 L0.348 -0.646 L0.298 -0.711 L0.110 -0.861 L0.065 -0.917 L0.020 -1.011 L0.009 -1.015 L-0.011 -0.999 L-0.073 -0.902 L-0.152 -0.805 L-0.382 -0.606 L-0.433 -0.517 L-0.455 -0.439 L-0.478 -0.411 L-0.512 -0.399 L-0.598 -0.396 L-0.709 -0.358 L-0.794 -0.315 L-0.833 -0.272 L-0.818 -0.233 L-0.760 -0.153 L-0.734 -0.082 L-0.668 0.039 L-0.613 0.215 Z","veins":["M0.000 -0.000 L-0.006 -0.291 L0.002 -0.574 L-0.000 -1.000","M0.000 -0.000 L-0.339 -0.069 L-0.644 -0.221 L-0.828 -0.276","M0.000 -0.000 L0.284 -0.123 L0.654 -0.271 L0.782 -0.373","M0.000 -0.000 L-0.273 0.189 L-0.503 0.259"],"petiole":"M0.000 0.000"},"2":{"outline":"M0.009 -1.012 L-0.002 -1.010 L-0.031 -0.970 L-0.095 -0.844 L-0.136 -0.731 L-0.150 -0.659 L-0.148 -0.615 L-0.176 -0.478 L-0.178 -0.350 L-0.203 -0.302 L-0.275 -0.293 L-0.507 -0.306 L-0.631 -0.272 L-0.674 -0.245 L-0.679 -0.230 L-0.595 -0.082 L-0.545 -0.020 L-0.478 0.035 L-0.396 0.067 L-0.349 0.096 L-0.389 0.182 L-0.407 0.263 L-0.403 0.299 L-0.373 0.340 L-0.329 0.341 L-0.237 0.318 L-0.121 0.251 L-0.077 0.206 L-0.035 0.046 L0.010 0.057 L-0.008 0.140 L-0.007 0.163 L0.022 0.224 L0.107 0.299 L0.174 0.317 L0.262 0.373 L0.297 0.379 L0.337 0.368 L0.361 0.343 L0.371 0.279 L0.365 0.225 L0.325 0.135 L0.330 0.118 L0.369 0.086 L0.506 0.051 L0.558 0.012 L0.657 -0.121 L0.686 -0.180 L0.699 -0.238 L0.686 -0.275 L0.482 -0.343 L0.385 -0.340 L0.305 -0.306 L0.227 -0.298 L0.239 -0.422 L0.209 -0.597 L0.143 -0.763 L0.094 -0.851 L0.047 -0.964 L0.027 -1.002 Z","veins":["M0.000 -0.000 L-0.002 -0.201 L0.017 -0.470 L-0.000 -1.000","M0.000 -0.000 L0.234 -0.061 L0.459 -0.186 L0.692 -0.243","M0.000 -0.000 L-0.264 -0.123 L-0.553 -0.218 L-0.644 -0.239","M0.000 -0.000 L0.098 0.156 L0.274 0.326","M0.000 -0.000 L-0.144 0.149 L-0.344 0.289"],"petiole":"M0.000 0.000"},"3":{"outline":"M0.004 -1.008 L-0.014 -1.005 L-0.087 -0.891 L-0.241 -0.706 L-0.315 -0.574 L-0.366 -0.504 L-0.405 -0.432 L-0.429 -0.357 L-0.440 -0.244 L-0.427 -0.168 L-0.399 -0.096 L-0.355 -0.041 L-0.307 -0.010 L-0.208 0.016 L-0.022 -0.007 L0.002 0.015 L0.034 -0.005 L0.083 -0.027 L0.181 -0.042 L0.261 -0.065 L0.336 -0.101 L0.402 -0.148 L0.453 -0.219 L0.477 -0.306 L0.480 -0.372 L0.451 -0.481 L0.388 -0.590 L0.313 -0.670 L0.206 -0.808 L0.042 -0.949 Z","veins":["M0.000 -0.000 L-0.008 -0.257 L-0.016 -0.637 L-0.000 -1.000","M0.000 -0.000 L0.226 -0.174 L0.408 -0.239","M0.000 -0.000 L-0.186 -0.156 L-0.345 -0.368","M-0.010 -0.420 L0.184 -0.540 L0.349 -0.611"],"petiole":"M0.000 0.000"}}}};
 function specimenLeaf(kind,size,color,pal,s,id){
   if(!['traced','traced-growth'].includes(s.leafForm)||s.species!==kind||!Object.hasOwn(specimenTraces,kind)||(kind==='ivy'&&s.ivyTraceStudy!==true))return null;
   const variant=(M.childSeed(Number(s.seed)>>>0||1,Number(id.slice(5))||1)>>>0)%4;
   const source=specimenTraces[kind].variants[String(variant)];
   // The stored source trace points from its exact attachment (0,0) along -y.
   // The existing growth engine expects blades along +x; use its true size and
   // the ornamental study's uniform species scaling. Do not invent new lobes.
   // Keep broad mature ivy blades within the existing leaf allocation.
   // Uniform scale preserves measured specimen proportions; no affine reshaping.
   const length=size*(kind==='oak'?.72:kind==='ivy'?[.92,.60,.70,.92][variant]:.92);
   const transform=path=>path.replace(/(-?\d+\.\d+) (-?\d+\.\d+)/g,
     (_,x,y)=>n(-Number(y)*length)+' '+n(Number(x)*length));
   const outline=transform(source.outline),clip='specimen-clip-'+id;
   const ink=M.mix(color,pal.ink,.69),dark=M.mix(color,pal.ink,.36),pale=M.mix(color,pal.light,.62);
   const border=Math.max(.38,length*.016);
   const side=variant%2?1:-1;
   const xy=(x,y)=>n(x*length)+' '+n(y*length);
   const half='M'+xy(0,0)+' Q'+xy(.35,.02*side)+' '+xy(.72,.025*side)+' L'+xy(1.14,0)+' L'+xy(1.17,.81*side)+' L'+xy(-.08,.81*side)+' Z';
   let art='<g data-specimen="'+kind+'" data-variant="'+variant+'"><defs><clipPath id="'+clip+'"><path d="'+outline+'"/></clipPath></defs>';
   art+=M.shape(outline,color,'stroke="'+ink+'" stroke-width="'+n(border)+'" stroke-linejoin="round"');
   art+='<g clip-path="url(#'+clip+')">'+(kind==='ivy'?'':M.shape(half,dark,'opacity=".48"'));
   art+='<rect x="'+n(-length*.14)+'" y="'+n(-length*.90)+'" width="'+n(length*1.36)+'" height="'+n(length*1.80)+'" fill="url(#micro-grain)" opacity=".45"/>';
   source.veins.forEach((d,i)=>{art+=M.path(transform(d),pale,Math.max(.19,length*(i===0?.008:i<7?.0045:.0026)),'opacity="'+(i<7?'.78':'.50')+'"');});
   art+='</g></g>';
   return art;
 }
 function simpleLeaf(sp,size,season,pal,r,kindOverride,s={registration:0,pigment:40,wear:20}){
   const kind=kindOverride||sp.leaf,d=blade(kind,size,r,s),
     color=M.leafPigment(sp,season,pal,r,s),id=`leaf-${r.int(10000,999999999)}`;
   // A printmaker does not engrave every background leaflet as a full plate.
   // Distant/compound leaflets use a single ink impression. This drastically
   // reduces SVG filters, makes the foreground leaves read, and keeps mobile fast.
   if(size < 20){
     const dark=M.mix(color,pal.ink,.58);
     let small=M.shape(d,color,`stroke="${dark}" stroke-width="${n(Math.max(.55,size*.025))}" stroke-linejoin="round"`);
     small+=M.shape(d,'url(#micro-grain)',`opacity=".43"`);
     small+=M.path(`M${S(size*.09,0)}Q${S(size*.47,size*.01)} ${S(size*.91,0)}`,
       dark,Math.max(.22,size*.018),`opacity=".69"`);
     if(size>12){
       const side=((Number(s.seed)>>>0)&1)?1:-1;
       small+=M.path(`M${S(size*.22,side*size*.034)}q${S(size*.13,side*size*.092)} ${S(size*.40,side*size*.11)}`,
         M.mix(color,pal.ink,.75),Math.max(.24,size*.029),`opacity=".32"`);
       small+=M.path(`M${S(size*.27,-side*size*.028)}q${S(size*.12,-side*size*.05)} ${S(size*.27,-side*size*.07)}`,
         pal.light,Math.max(.24,size*.019),`opacity=".47"`);
     }
     return specimenLeaf(kind,size,color,pal,s,id)??small;
   }
   let art=M.leafFinish(id,d,size,color,pal,s,r);
   const clipId=`leaf-clip-${id}`;
   const veins=leafVeins(kind,size,color,pal,r,s);
   const ornament=M.ornamentLeafInterior?M.ornamentLeafInterior(sp,size,color,pal,r,s):'';
   const patch=M.ornamentColorPatch?M.ornamentColorPatch(sp,size,pal,r,s):'';
   // Plate-maker's restraint: use the natural leaf as the ornament.
   // No tiny printed diamonds, shields or pasted heraldic glyphs on each blade.
   const level=M.clamp(Number(s.ornament||0)/100,0,1);
   const future=s.palette==='future';
   let medievalInlay='';
   const ink=M.mix(color,pal.ink,.66);
   const faded=M.mix(color,pal.light,.65);
   // Half-tone wash sits INSIDE the leaf, like an uneven hand-coloured woodcut.
   if(size>14){
     const side=r.sign(),depth=.10+r.between(0,.15);
     const wash=`M${S(size*.08,0)}Q${S(size*.29,side*size*.26)} ${S(size*.65,side*size*.25)}`+
       `Q${S(size*.88,side*size*.12)} ${S(size*.97,0)}`+
       `Q${S(size*.55,side*size*.055)} ${S(size*.08,0)}Z`;
     medievalInlay+=M.shape(wash,ink,`opacity="${n(depth)}"`);
     const narrow=`M${S(size*.12,0)}Q${S(size*.49,side*size*.075)} ${S(size*.86,side*size*.03)}`;
     medievalInlay+=M.path(narrow,faded,Math.max(.22,size*.014),`opacity="${n(r.between(.40,.73))}"`);
   }
   let plateMarks='';
   if(size>15){
     const shadow=M.mix(color,pal.ink,.78), warm=M.mix(color,pal.ochre,.68);
     const light=M.mix(pal.light,color,.06);
     // The plate has ONE cutting direction. All leaves belong to the same edition;
     // tiny seeded variation is reserved for line pressure, not random patterns.
     const edition=M.childSeed(Number(s.seed)>>>0||1,331)%3;
     const side=((Number(s.seed)>>>0)&1)?1:-1;
     const sweep=r.between(.62,.88),s0=side*size*.028;
     const shade=`M${S(size*.13,s0)}Q${S(size*.37,side*size*.19)} ${S(size*sweep,side*size*.20)}`+
       `Q${S(size*.75,side*size*.092)} ${S(size*.24,side*size*.008)}Z`;
     plateMarks+=M.shape(shade,shadow,`opacity="${n(r.between(edition===2?.26:edition===1?.20:.16,edition===2?.43:edition===1?.33:.29))}"`);
     // Carved relief: broad paper cuts and two or three deliberate gouges.
     const nCuts=size>27?(edition===0?3:edition===1?4:5):2;
     for(let i=0;i<nCuts;i++){
       const u=.21+i*(.52/nCuts)+r.between(-.012,.028);
       const x=size*u,y=side*size*(.055+.02*Math.sin(u*6));
       const dx=size*r.between(.075,.135),dy=side*size*r.between(.026,.055);
       const cut=`M${S(x,y)}Q${S(x+dx*.48,y+dy*.16)} ${S(x+dx,y+dy)}`;
       plateMarks+=M.path(cut,i===0?warm:light,
          Math.max(.42,size*(i===0?.023:.015)),`opacity="${n(r.between(.44,.78))}"`);
     }
     // A short run of period-style hatch lines, never an all-over texture grid.
     const hatchCount=size>27?Math.round(size*(edition===1?.17:.10)):2;
     const hatchSide=-side;
     const drift=((Number(s.seed)>>>0)%29)/100;
     for(let i=0;i<hatchCount;i++){
       const u=.24+i*.43/Math.max(1,hatchCount-1)+r.between(-.011,.015),x=size*u;
       const y=hatchSide*size*(.065+.019*Math.sin(u*4+drift));
       plateMarks+=M.path(`M${S(x,y)}l${S(size*r.between(.017,.036),hatchSide*size*r.between(.03,.060))}`,
          shadow,Math.max(.24,size*.009),`opacity="${n(r.between(.24,.49))}"`);
     }
     // A rare interrupted ink mark. No pasted-on shape or random pixel sprite.
     if(r.chance(.20)){
       const u=r.between(.31,.77),y=side*size*r.between(.02,.09);
       plateMarks+=M.path(`M${S(size*u,y)}l${S(size*.046,side*size*.022)}`,
          pal.light,Math.max(.35,size*.024),`opacity="${n(r.between(.45,.72))}"`);
     }
   }
   art+=`<g clip-path="url(#${clipId})">${veins}${plateMarks}${patch}${ornament}${medievalInlay}</g>`;
   // Keep the legacy RNG stream and existing branch/organ construction.
   return specimenLeaf(kind,size,color,pal,s,id)??art;
 }
 function compound(sp,size,season,pal,r,s){
   const rose=sp.leaf==='dogrose',pairs=rose?(r.chance(.58)?3:2):(r.chance(.65)?2:1);
   const shaft=M.mix(sp.bark,sp.tint,.28),last=pairs===3?.86:.79;
   let z=M.path(`M0 0 Q${S(size*.35,-size*.025)} ${S(size*.98,0)}`,shaft,Math.max(.48,size*.022));
   for(let i=0;i<pairs;i++){
     const t=.19+i*(pairs===3?.22:.31),x=size*t;
     for(const side of [-1,1]){
       const len=size*(rose?.47:.48)*r.between(.85,1.16)*(1-.035*i);
       const a=side*(rose?1.02:.99)+r.between(-.09,.09);
       z+=`<g transform="translate(${S(x,0)}) rotate(${M.n(a*180/Math.PI)})">`+
         simpleLeaf(sp,len,season,pal,r,sp.leaf,s)+'</g>';
     }
   }
   z+=`<g transform="translate(${S(size*last,0)})">`+
     simpleLeaf(sp,size*(rose?.44:.43),season,pal,r,sp.leaf,s)+'</g>';
   return z;
 }
 function pinnateRose(sp,size,season,pal,r,s){
   // Rosa canina has 2–3 pairs of serrated leaflets along a common
   // rachis, with a terminal leaflet. Each pair has its own short stalks.
   // https://naturescalendar.woodlandtrust.org.uk/what-we-record-and-why/species-we-record/shrubs/dog-rose/
   const pairs=r.chance(.58)?3:2,reach=size*.78;
   const shaft=M.mix(sp.bark,sp.tint,.40),width=Math.max(.48,size*.020);
   const bend={x:reach*.5,y:size*r.between(-.085,.015)},tip={x:reach,y:0};
   let stems=M.path(`M0 0 Q${S(bend.x,bend.y)} ${S(tip.x,tip.y)}`,shaft,width,'data-dogrose-rachis="true"'),blades='';
   const nodes=pairs===3?[.18,.49,.79]:[.25,.67];
   for(let i=0;i<pairs;i++){
     const t=nodes[i],u=1-t;
     const base={x:2*u*t*bend.x+t*t*tip.x,y:2*u*t*bend.y};
     for(const side of [-1,1]){
       const a=side*(1.21-.045*i)+r.between(-.045,.045);
       const len=size*(pairs===3?[.29,.35,.29][i]:[.40,.36][i])*r.between(.94,1.05);
       const stalk=size*r.between(.065,.083);
       const x=base.x+Math.cos(a)*stalk,y=base.y+Math.sin(a)*stalk;
       stems+=M.path(`M${S(base.x,base.y)} L${S(x,y)}`,shaft,width*.72,'data-dogrose-petiolule="true"');
       blades+=`<g data-dogrose-leaflet="lateral" transform="translate(${S(x,y)}) rotate(${M.n(a*180/Math.PI)})">`+
         simpleLeaf(sp,len,season,pal,r,'dogrose',s)+'</g>';
     }
   }
   blades+=`<g data-dogrose-leaflet="terminal" transform="translate(${S(tip.x,tip.y)}) rotate(${M.n(Math.atan2(tip.y-bend.y,tip.x-bend.x)*180/Math.PI)})">`+
       simpleLeaf(sp,size*.46,season,pal,r,'dogrose',s)+'</g>';
   return `<g data-dogrose-pinnate="${pairs*2+1}">${stems}${blades}</g>`;
 }
 function palmateBramble(sp,size,season,pal,r,s){
   // Rubus fruticosus agg.: three or five short-stalked serrated leaflets
   // radiate from one junction, unlike the pinnate dog rose.
   // https://naturescalendar.woodlandtrust.org.uk/what-we-record-and-why/species-we-record/shrubs/bramble/
   // Reuse the existing serrated bramble blade; this is anatomical layout,
   // not a newly traced specimen silhouette.
   const five=r.chance(.68),hub=size*.32;
   const shaft=M.mix(sp.bark,sp.tint,.36),width=Math.max(.48,size*.022);
   const fan=five?[-126,-63,0,63,126]:[-76,0,76];
   let stems=M.path(`M0 0 L${S(hub,0)}`,shaft,width),blades='';
   for(const nominal of fan){
     const a=(nominal+r.between(-4,4))*Math.PI/180;
     const magnitude=Math.abs(nominal);
     const length=size*(magnitude===0?.72:magnitude>100?.35:.53)*r.between(.92,1.06);
     const stalk=size*(magnitude===0?.105:magnitude>100?.12:.14);
     const x=hub+Math.cos(a)*stalk,y=Math.sin(a)*stalk;
     stems+=M.path(`M${S(hub,0)} L${S(x,y)}`,shaft,width*.72,'data-petiolule="true"');
     blades+=`<g data-bramble-leaflet="true" transform="translate(${S(x,y)}) rotate(${M.n(a*180/Math.PI)})">`+
       simpleLeaf(sp,length,season,pal,r,'bramble',s)+'</g>';
   }
   return `<g data-bramble-palmate="${fan.length}">${stems}${blades}</g>`;
 }
 function fernFrond(sp,size,season,pal,r,s){
   const shaft=M.mix(sp.tint,pal.ink,.34);
   let z=M.path(`M0 0 Q${S(size*.44,-size*.075)} ${S(size*.99,0)}`,shaft,Math.max(.65,size*.023));
   const pairs=Math.max(7,Math.round(size/7));
   for(let i=0;i<pairs;i++){
     const t=.10+i*.82/pairs,span=size*.24*Math.pow(Math.sin(Math.PI*t),.92)*(1-.25*t),x=size*t;
     for(const side of [-1,1]){
       const len=span*(1+r.between(-.07,.07));
       const a=side*(.95+.18*t);
       z+=`<g transform="translate(${S(x,0)}) rotate(${M.n(a*180/Math.PI)})">`+
          simpleLeaf(sp,len,season,pal,r,'honeysuckle',s)+'</g>';
     }
   }
   return z;
 }
 M.plantLeaf=(sp,at,angle,size,season,pal,r,s={registration:0,pigment:40,wear:20})=>{
   if(season==='winter'&&!sp.evergreen && r.chance(sp.leaf==='fern'?.96:.95))return '';
   size*=r.between(.96,1.055);
   const leaf=sp.leaf==='fern'?fernFrond(sp,size,season,pal,r,s):sp.leaf==='bramble'&&s.anatomyStudy===true&&s.leafForm!=='previous'?palmateBramble(sp,size,season,pal,r,s):sp.leaf==='dogrose'&&s.anatomyStudy===true&&s.leafForm!=='previous'?pinnateRose(sp,size,season,pal,r,s):['dogrose','bramble'].includes(sp.leaf)?compound(sp,size,season,pal,r,s):simpleLeaf(sp,size,season,pal,r,undefined,s);
   // Larger illuminated leaves appear as the transformation increases.
   const ornamental=M.ornamentInfluence?M.ornamentInfluence(sp,s):0;
   const petiole=Math.min(9,Math.max(2.2,size*.11));
   const stem=M.path(`M0 0 L${V(petiole,0)}`,M.wood(sp,pal,'new',r),Math.max(.46,size*.033),s.petioleSemanticStudy===true?'data-botany-organ="petiole"':'');
   const magnify=1+ornamental*.08;
   const delay=-r.between(0,18),duration=r.between(14,24),flutter=r.between(.16,.42);
   // Only a minority of blades make their own tiny gesture; all other leaves already
   // participate in the parent shoot's motion. Keep painted SVG performant and natural.
   const flexes=r.chance(.22);
   return `<g data-species="${sp.name}" transform="translate(${V(at.x,at.y)}) rotate(${n(angle*180/Math.PI)})">`+
     `<g ${flexes?`class="leaf-breath" style="--leaf-delay:${n(delay)}s;--leaf-duration:${n(duration)}s;--leaf-amplitude:${n(flutter)}deg"`:''}>`+
     `${stem}<g transform="translate(${V(petiole,0)}) scale(${n(magnify)})">${leaf}</g></g></g>`;
 };
 // Species organs use illustrated morphology: a five-petalled rose is not a
 // colored dot, a blackberry consists of individual drupelets, and acorns have
 // visible cups. Motifs attach at a real shoot terminal.
 const pt=(at,a,d)=>({x:at.x+Math.cos(a)*d,y:at.y+Math.sin(a)*d});
 function blossom(at,scale,pal,r,kind='hawthorn'){
   let z='';
   const petals=kind==='dogrose'?5:kind==='bramble'?5:5;
   const angle0=r.between(-1.8,1.8),base=kind==='dogrose'?'#b84962':
      kind==='bramble'?'#e7d9bb':'#eee0ca';
   const flowerColor=M.mix(base,kind==='dogrose'?pal.vermillion:pal.light,.25);
   const dark=M.mix(pal.ink,flowerColor,.28);
   // A ring of uneven sepals is visible behind the hand-cut petals.
   for(let i=0;i<5;i++){
     const a=angle0+i*Math.PI*2/5,pt1=pt(at,a,scale*.69),left=pt(at,a-.24,scale*.20),right=pt(at,a+.27,scale*.23);
     z+=M.shape(`M${S(at.x,at.y)}Q${S(left.x,left.y)} ${S(pt1.x,pt1.y)}Q${S(right.x,right.y)} ${S(at.x,at.y)}Z`,
       M.mix(pal.green,pal.ink,.14),`stroke="${pal.ink}" stroke-width=".35"`);
   }
   for(let i=0;i<petals;i++){
     const a=angle0+i*2*Math.PI/petals+r.between(-.14,.14);
     // Project a cupped petal about the same calyx. No additional random draws.
     const opening=(.53+.68*M.bloom)*(1-.21*Math.cos(a-angle0*.52)), turn=M.curl*.27;
     const L=scale*r.between(.77,1.22)*opening,W=scale*r.between(.51,.69)*opening*opening;
     const tip=pt(at,a+turn-.095,L),left=pt(at,a-.64,W),right=pt(at,a+.69,W*.94);
     const shoulder1=pt(at,a-.52+turn*.55,L*.98),shoulder2=pt(at,a+.51+turn*.55,L*.97);
     const notch=pt(at,a+.027+turn,L*(.81-.08*M.curl)),lip=pt(at,a+.15+turn,L*.99);
     // Each outer petal has a rolled, two-lobed rim: no straight radial triangles.
     const d=`M${S(at.x,at.y)}C${S(left.x,left.y)} ${S(shoulder1.x,shoulder1.y)} ${S(tip.x,tip.y)}`+
       `Q${S(notch.x,notch.y)} ${S(lip.x,lip.y)}`+
       `C${S(shoulder2.x,shoulder2.y)} ${S(right.x,right.y)} ${S(at.x,at.y)}Z`;
     const col=M.mix(flowerColor,i%3===0?pal.vermillion:pal.light,i%3===0?r.between(.04,.18):r.between(.03,.21));
     z+=M.shape(d,col,`stroke="${dark}" stroke-width="${M.n(Math.max(.55,scale*.043))}" stroke-linejoin="round"`);
     // Raised lip and tapered cuts follow the curved petal. Use the petal
     // outline as a clip so even a tightly cupped flower keeps a clean edge.
     let cuts='';
     for(let j=-4;j<=4;j++){
       const u=j/4,f=pt(at,a+u*.30,L*.16),mid=pt(at,a+turn*.4+u*.50,L*.49);
       const end=pt(at,a+turn+u*.245,L*(.84-.13*Math.abs(u)+.045*Math.sin(i+j)));
       const back=pt(at,a+turn*.4+u*.50+.047,L*.46);
       cuts+=M.shape(`M${S(f.x,f.y)}Q${S(mid.x,mid.y)} ${S(end.x,end.y)}Q${S(back.x,back.y)} ${S(f.x,f.y)}Z`,j%3?dark:pal.light,'opacity=".54"');
     }
     const uid='fold-'+(++M.foldId);
     const rim=pt(at,a+turn,L*.79);
     const under=pt(at,a+turn+.36,L*.74);
     cuts+=M.shape(`M${S(at.x,at.y)}Q${S(under.x,under.y)} ${S(lip.x,lip.y)}Q${S(rim.x,rim.y)} ${S(at.x,at.y)}Z`,dark,'opacity=".32"');
     z+=`<defs><clipPath id="${uid}"><path d="${d}"/></clipPath></defs><g clip-path="url(#${uid})">${cuts}`;
     const shadow=pt(at,a+.23,L*.40),tip2=pt(at,a+.08+turn,L*.76);
     z+=M.path(`M${S(at.x,at.y)}Q${S(shadow.x,shadow.y)} ${S(tip2.x,tip2.y)}`,
       M.mix(col,pal.vermillion,.54),Math.max(.35,scale*.043),`opacity=".64"`);
     const cut=pt(at,a-.21,L*.58);
     z+=M.path(`M${S(at.x,at.y)}Q${S(cut.x,cut.y)} ${S(shoulder1.x,shoulder1.y)}`,
       M.mix(col,pal.light,.64),Math.max(.30,scale*.035),`opacity=".68"`);
     z+="</g>";
     if(i%2===0){
       const q=pt(at,a-.21,L*.60);
       z+=M.path(`M${S(q.x,q.y)}l${S(Math.cos(a+1.02)*scale*.16,Math.sin(a+1.02)*scale*.16)}`,
         dark,Math.max(.24,scale*.026),'opacity=".32"');
     }
   }
   // Small dispersed stamens, never a perfectly circular yellow button.
   z+=M.shape(`M${S(at.x-scale*.19,at.y)}Q${S(at.x-scale*.20,at.y-scale*.25)} ${S(at.x+scale*.13,at.y-scale*.15)}`+
      `Q${S(at.x+scale*.29,at.y+scale*.16)} ${S(at.x-scale*.19,at.y)}Z`,
      M.mix(pal.ochre,pal.ink,.18),`stroke="${dark}" stroke-width=".42"`);
   for(let i=0;i<7;i++){
     const a=i*2.399+r.between(-.19,.19),p1=pt(at,a,scale*r.between(.19,.35));
     z+=M.path(`M${S(at.x,at.y)}L${S(p1.x,p1.y)}`,pal.ochre,.38);
     z+=M.circle(p1.x,p1.y,r.between(.30,.60),i%3===0?pal.vermillion:pal.ink);
   }
   return z;
 }
 function berry(sp,at,size,pal,r,type){
   const shadow=M.mix(pal.ink,type==='blackberry'?'#532d50':pal.vermillion,.47);
   if(type==='blackberry'){
     let z='';
     // Blackberry cross-section: small dark drupelets taper into a cone.
     for(let row=0;row<3;row++){
       const count=4-row;
       for(let j=0;j<count;j++){
         const x=at.x+(j-(count-1)/2)*size*.34,y=at.y+(row-1)*size*.30;
         const col=r.choose(['#302333','#4b2e47','#673449','#261e29']);
         z+=M.circle(x,y,size*.19,col,`stroke="${pal.ink}" stroke-width=".38" data-pixel-organ="1"`);
         z+=M.circle(x-size*.05,y-size*.05,Math.max(.26,size*.045),M.mix(col,pal.light,.36),'opacity=".66"');
       }
     }
     z+=M.path(`M${S(at.x-size*.43,at.y-size*.45)}Q${S(at.x,at.y-size*.65)} ${S(at.x+size*.43,at.y-size*.45)}`,sp.tint,.6);
     return z;
   }
   if(type==='hip'){
     const d=`M${S(at.x-size*.20,at.y-size*.45)}Q${S(at.x-size*.65,at.y)} ${S(at.x-size*.19,at.y+size*.65)}Q${S(at.x+size*.22,at.y+size*.72)} ${S(at.x+size*.40,at.y)}Q${S(at.x+size*.28,at.y-size*.42)} ${S(at.x-size*.20,at.y-size*.45)}Z`;
     return M.shape(d,pal.vermillion,`stroke="${pal.ink}" stroke-width=".56" data-pixel-organ="1"`)+
       M.path(`M${S(at.x,at.y-size*.31)}l${S(-size*.14,-size*.22)}m${S(size*.14,size*.22)}l${S(size*.17,-size*.20)}`,sp.tint,.59);
   }
   if(type==='nut'){
     const point=(x,y)=>S(at.x+x*size,at.y+y*size);
     return M.shape('M'+point(0,-.55)+' Q'+point(-.72,-.12)+' '+point(-.36,.32)+' Q'+point(0,.58)+' '+point(.36,.32)+' Q'+point(.72,-.12)+' '+point(0,-.55)+'Z',pal.ochre,'stroke="'+pal.ink+'" stroke-width=".62"')+
       M.shape('M'+point(-.41,-.27)+' L'+point(0,.05)+' '+point(.38,-.34)+' Q'+point(.46,.69)+' '+point(-.35,.41)+'Z',sp.tint);
   }
   if(type==='acorn'){
     const d=`M${S(at.x-size*.35,at.y-size*.22)}Q${S(at.x-size*.46,at.y+size*.36)} ${S(at.x,at.y+size*.78)}Q${S(at.x+size*.46,at.y+size*.36)} ${S(at.x+size*.35,at.y-size*.22)}Z`;
     const cap=`M${S(at.x-size*.45,at.y)}Q${S(at.x,at.y-size*.61)} ${S(at.x+size*.45,at.y)}Q${S(at.x,at.y+size*.18)} ${S(at.x-size*.45,at.y)}Z`;
     return M.shape(d,M.mix(pal.ochre,sp.bark,.36),`stroke="${pal.ink}" stroke-width=".56" data-pixel-organ="1"`)+
       M.shape(cap,M.mix(sp.tint,sp.bark,.46),`stroke="${pal.ink}" stroke-width=".46"`)+
       M.path(`M${S(at.x-size*.25,at.y-.8)}l${S(size*.5,.3)}`,pal.ochre,.45);
   }
   const color=type==='ivy'?'#283e55':pal.vermillion;
   return M.circle(at.x,at.y,size*.49,color,`stroke="${pal.ink}" stroke-width=".55" data-pixel-organ="1"`)+
     M.circle(at.x,at.y,size*.47,'url(#micro-grain)',`opacity=".50" data-pixel-organ="1"`)+
     M.circle(at.x-size*.14,at.y-size*.16,size*.12,M.mix(color,pal.light,.38),'opacity=".54"');
 }
 function fruitCluster(sp,at,a,scale,pal,r,type,count){
   let z='';const L=Math.max(6,scale);
   // Weld each fruiting stalk slightly back into its parent axis so berry and
   // hip clusters never appear to float a few pixels off the branch.
   const socket=pt(at,a+Math.PI,Math.max(.9,scale*.16));
   for(let i=0;i<count;i++){
     const dir=(['nut','acorn','hip'].includes(type)?Math.PI*.5+.20*Math.cos(a):a)+(i-(count-1)/2)*.62+r.between(-.07,.07),tip=pt(at,dir,L*(.58+r.between(.05,.28)));
     const c1={x:socket.x+(at.x-socket.x)*.38+(tip.x-at.x)*.10,y:socket.y+(at.y-socket.y)*.38+(tip.y-at.y)*.10};
     z+=M.path(`M${S(socket.x,socket.y)}Q${S(c1.x,c1.y)} ${S(tip.x,tip.y)}`,
        M.mix(sp.tint,sp.bark,.42),Math.max(.91,scale*.087));
     z+=berry(sp,tip,scale*(type==='blackberry'?.79:type==='hip'?.65:type==='acorn'?.72:.47),pal,r,type);
   }
   return z;
 }
 function rawOrgan(sp,at,angle,season,pal,r,scale=8){
   const name=sp.leaf,tip=pt(at,angle,scale*.94);
   if(name==='holly')return ['winter','autumn'].includes(season)?fruitCluster(sp,tip,angle,scale,pal,r,'red',3):season==='spring'?blossom(tip,scale*.53,pal,r,name):'';
   if(name==='hazel'){
     if(season==='winter'||season==='spring'){
       let z='';for(let i=0;i<2;i++){
         const p=pt(tip,angle+(i?-.42:.32),scale*.40);
         z+=M.path(`M${S(tip.x,tip.y)}Q${S(p.x,p.y+scale*.50)} ${S(p.x+scale*.24,p.y+scale*1.2)}`,sp.bark,.68);
         for(let j=0;j<5;j++){
           const q={x:p.x+scale*.14+Math.sin(j*1.2)*scale*.05,y:p.y+scale*.36+j*scale*.17};
           z+=M.shape(`M${S(q.x-scale*.23,q.y-scale*.10)}Q${S(q.x,q.y-scale*.26)} ${S(q.x+scale*.23,q.y-scale*.10)}Q${S(q.x,q.y+scale*.20)} ${S(q.x-scale*.23,q.y-scale*.10)}Z`,pal.ochre,`stroke="${pal.ink}" stroke-width=".34"`);
         }
       }return z;
     }
     return season==='autumn'?fruitCluster(sp,tip,angle,scale,pal,r,'nut',2):'';
   }
   if(name==='ivy')return season==='winter'?fruitCluster(sp,tip,angle,scale,pal,r,'ivy',4):'';
   if(name==='hawthorn')return season==='spring'?blossom(tip,scale*1.12,pal,r,name):season==='autumn'||season==='winter'?fruitCluster(sp,tip,angle,scale,pal,r,'red',3):'';
   if(name==='oak')return season==='autumn'?fruitCluster(sp,tip,angle,scale,pal,r,'acorn',2):'';
   if(name==='dogrose')return season==='spring'||season==='summer'?blossom(tip,scale*1.34,pal,r,name):fruitCluster(sp,tip,angle,scale,pal,r,'hip',1);
   if(name==='honeysuckle'){
     if(season==='spring'||season==='summer'){
       let z='';
       const count=r.chance(.65)?3:2;
       for(let i=0;i<count;i++){
         const dir=angle+(i-(count-1)/2)*r.between(.24,.34),
           bend=dir+r.between(-.12,.12),base=pt(tip,dir,scale*.18),
           throat=pt(base,bend,scale*r.between(.48,.68)),
           head=pt(throat,bend-r.between(-.15,.15),scale*.24),
           nrm=bend+Math.PI/2;
         const p=(a,d)=>pt(throat,a,d);
         const sh1=pt(base,nrm,scale*.095),sh2=pt(base,nrm+Math.PI,scale*.095);
         const mouth1=p(nrm,scale*.18),mouth2=p(nrm+Math.PI,scale*.21);
         const tip1=pt(head,bend-.47,scale*.38),tip2=pt(head,bend+.51,scale*.29);
         const tube=`M${S(sh1.x,sh1.y)}Q${S(throat.x-Math.cos(nrm)*scale*.20,throat.y-Math.sin(nrm)*scale*.20)} ${S(mouth1.x,mouth1.y)}`+
           `Q${S(tip1.x,tip1.y)} ${S(head.x,head.y)}Q${S(tip2.x,tip2.y)} ${S(mouth2.x,mouth2.y)}`+
           `Q${S(throat.x+Math.cos(nrm)*scale*.08,throat.y+Math.sin(nrm)*scale*.08)} ${S(sh2.x,sh2.y)}Z`;
         const col=M.mix(pal.vermillion,i%2?pal.ochre:pal.light,i%2?.12:.07);
         const stemBase=pt(tip,dir+Math.PI,Math.max(.55,scale*.10));
         z+=M.path(`M${S(stemBase.x,stemBase.y)}Q${S(base.x,base.y)} ${S(throat.x,throat.y)}`,
           M.mix(sp.bark,pal.green,.24),Math.max(.48,scale*.052));
         z+=M.shape(tube,col,`stroke="${M.mix(pal.ink,pal.vermillion,.24)}" stroke-width="${M.n(Math.max(.43,scale*.047))}" stroke-linejoin="round"`);
         z+=M.path(`M${S(sh1.x,sh1.y)}Q${S(throat.x,throat.y)} ${S(head.x,head.y)}`,
           M.mix(col,pal.light,.72),Math.max(.34,scale*.048),`opacity=".71"`);
         // Only two flexed stamens. Their irregularity is botanical, not a firework.
         for(let k=0;k<2;k++){
           const a=bend+(k?-.29:.22),from=head,to=pt(head,a,scale*r.between(.48,.72));
           z+=M.path(`M${S(from.x,from.y)}Q${S(from.x+Math.cos(a+.28)*scale*.28,from.y+Math.sin(a+.28)*scale*.28)} ${S(to.x,to.y)}`,
              pal.ochre,Math.max(.55,scale*.032));
           z+=M.circle(to.x,to.y,Math.max(.30,scale*.045),pal.vermillion);
         }
       }
       return z;
     }
     return season==='autumn'?fruitCluster(sp,tip,angle,scale,pal,r,'red',2):'';
   }
   if(name==='bramble')return season==='spring'?blossom(tip,scale*1.29,pal,r,name):season==='summer'||season==='autumn'?fruitCluster(sp,tip,angle,scale,pal,r,'blackberry',1):'';
   if(name==='fern')return season==='spring'?M.path(`M${S(at.x,at.y)}q${S(scale,-scale)} ${S(scale*.4,-scale*1.1)}`,sp.tint,1.2):'';
   if(name==='acanthus'){
     if(season==='winter')return '';
     // Acanthus makes a bracted flower spike, not a rose-like open blossom.
     // Two ranks of small hooded flowers attach to one shared rachis.
     let z='',axis=angle-.05;
     const spikeTip=pt(tip,axis,scale*1.48);
     z+=M.path(`M${S(tip.x,tip.y)}Q${S(pt(tip,axis+.10,scale*.65).x,pt(tip,axis+.10,scale*.65).y)} ${S(spikeTip.x,spikeTip.y)}`,
       M.mix(sp.tint,pal.ink,.28),Math.max(.75,scale*.078));
     for(let i=0;i<5;i++){
       const t=.16+i*.165,origin=pt(tip,axis,scale*1.48*t),side=i%2?1:-1;
       const a=axis+side*1.09,end=pt(origin,a,scale*(.36+.13*(1-t)));
       const p1=pt(origin,a-side*.47,scale*.20),p2=pt(origin,a+side*.43,scale*.19);
       const d=`M${S(origin.x,origin.y)}Q${S(p1.x,p1.y)} ${S(end.x,end.y)}`+
         `Q${S(p2.x,p2.y)} ${S(origin.x,origin.y)}Z`;
       z+=M.shape(d,i%3===0?M.mix(sp.tint,pal.ochre,.23):sp.tint,
         `stroke="${pal.ink}" stroke-width=".44"`);
       if(season==='summer'){
         const flower=pt(origin,a,scale*.31);
         z+=M.shape(`M${S(flower.x,flower.y)}l${S(side*scale*.17,-scale*.10)} `+
            `l${S(side*scale*.12,scale*.16)}Z`,
           i%3===0?pal.lapis:M.mix(pal.light,pal.vermillion,.30),
           `stroke="${pal.ink}" stroke-width=".32"`);
       }
     }
     return z;
   }
   return '';
 }
 // Layered life-cycle states. Only the selected-season final is exported or
 // shown when still; preview animation reveals a stalk-attached bud, then a
 // blossom, and finally the season's organ (berries, hips, nut, catkin, etc.).
 M.plantOrgan=(sp,at,angle,season,pal,r,scale=8,s={ornament:0})=>{
   const snapshot=(stage)=>M.rng(M.childSeed((Math.round(at.x*111+at.y*331+scale*17)>>>0),stage));
   const final=rawOrgan(sp,at,angle,season,pal,snapshot(43),scale);
   if(!final)return '';
   const tip=sum(at,Q(angle,scale*.94));
   // Begin the organ stalk slightly inside the parent shoot so blossoms,
   // berries and catkins visually weld to the branch instead of hovering.
   const root=sum(at,Q(angle+Math.PI,Math.max(.45,scale*.12)));
   const base=M.path(`M${V(root.x,root.y)} Q${V(at.x+Math.cos(angle-.14)*scale*.44,at.y+Math.sin(angle-.14)*scale*.44)} ${V(tip.x,tip.y)}`,
     M.wood(sp,pal,'new',snapshot(15)),Math.max(1.18,scale*.106));
   const finalStage = (season==='spring'||season==='summer') &&
     ['dogrose','honeysuckle','acanthus'].includes(sp.leaf) ||
     season==='spring' && ['holly','hawthorn','bramble'].includes(sp.leaf)
       ? 'flower' :
     ['fern','hazel'].includes(sp.leaf) && (season==='winter'||season==='spring')
       ? 'catkin' : 'fruit';
   const calyx=M.manuscriptCalyx ? M.manuscriptCalyx(sp,tip,angle,scale,pal,snapshot(77),s,season) : '';
   return `<g class="growth-organ" data-life="${M.escape(sp.leaf)}" data-final-stage="${finalStage}" data-life-origin="${V(tip.x,tip.y)}">${base}`+
     `<g class="life-final">${final}${calyx}</g></g>`;
 };
})(window.MS);

// ornament

/* Pass D: manuscript inflection grown from real plant anatomy.
   Every accent is attached to a node, petiole, or stem. Neither detached
   filigree nor a decorative border is added to the botanical illustration. */
window.MS=window.MS||{};
((M)=>{
 'use strict';
 const V=M.vec,n=M.n,clamp=M.clamp;
 const P=(x,y)=>({x,y});
 const q=(at,a,d)=>P(at.x+Math.cos(a)*d,at.y+Math.sin(a)*d);
 const bias={acanthus:1.13,ivy:1.04,honeysuckle:1.05,fern:.71,holly:.91,
   oak:.77,hazel:.91,bramble:.96,hawthorn:.94,dogrose:1.01};
 M.ornamentLevel=s=>clamp(Number(s?.ornament||0)/100,0,1);
 M.ornamentInfluence=(sp,s)=>clamp(Math.pow(M.ornamentLevel(s),1.05)*(bias[sp?.leaf]||1),0,1);
 // Botanically recognisable outlines are maintained even at 100 ornament.
 M.ornamentWidth=(kind,t,w,amount,phase=0)=>{
   const e=Math.sin(Math.PI*t)**.88;
   const lobes=kind==='acanthus'?5:kind==='ivy'?3:kind==='oak'?4:2;
   // Keep source anatomy authoritative: no repeated serration added by the slider.
  return w*(1+.045*amount)*(1+.025*amount*e*Math.sin(2*Math.PI*lobes*t+phase));
 };
 M.ornamentPoint=(x,y,t,amount,len,phase)=>P(
   x+amount*len*.023*Math.sin(Math.PI*t)*Math.sin(t*5.2+phase),
   y+amount*len*.035*Math.sin(Math.PI*t)*Math.sin(t*4+phase*.4));

 // Fine engraved midrib, paired foliate penwork and occasional shell-gold
 // terminal points. All drawing is clipped to the leaf silhouette upstream.
 M.ornamentLeafInterior=(sp,len,col,pal,r,s)=>{
   const lev=M.ornamentInfluence(sp,s);
   const future=s.palette==='future';
   if(lev<.13||len<13)return '';
   const contrast=M.mix(pal.ink,pal.ochre,.28+.35*lev);
   const gold=M.mix(pal.ochre,pal.light,.09);
   const cobalt=M.mix(pal.lapis,pal.ink,.12);
   const cinnabar=M.mix(pal.vermillion,pal.ink,.10);
   let z=M.path(`M${V(len*.11,0)}Q${V(len*.55,-len*.012)} ${V(len*.91,0)}`,
      contrast,Math.max(.30,len*.020),`opacity="${n((future?.24:.15)+.48*lev)}"`);
   const veins=lev>.35?(lev>.73?4:3):2;
   for(const side of [-1,1])for(let k=0;k<veins;k++){
     const t=.20+k*(.57/Math.max(veins-1,1)),x=len*t;
     const rise=side*len*(.085+.042*lev)*Math.sin(Math.PI*t);
     z+=M.path(`M${V(x,0)}Q${V(x+len*.043,rise*.45)} ${V(x+len*.105,rise)}`,
        k%2?gold:contrast,Math.max(.25,len*.008),`opacity="${n((future?.18:.15)+.40*lev)}"`);
   }
   if(lev>.30){
     const arches=future?3:2;
     for(let i=0;i<arches;i++){
       const x=len*(.28+i*.16),y=(i%2?-1:1)*len*(.040+.025*lev),w=len*.040,h=len*(.050+.025*lev);
       z+=M.shape(`M${V(x-w,y)}Q${V(x,y-h)} ${V(x+w,y)}Q${V(x,y-h*.38)} ${V(x-w,y)}Z`,
         i%2?cobalt:gold,`opacity="${n((future?.30:.18)+.26*lev)}"`);
     }
   }
   if(lev>.48){
     const count=lev>.89?4:2;
     for(let k=0;k<count;k++){
       const t=.29+k*.47/Math.max(1,count-1),x=len*t;
       const side=k%2?-1:1,y=side*len*(.061+.017*(k%2))*Math.sin(Math.PI*t);
       const rad=Math.max(.31,len*.014);
       z+=M.circle(x,y,rad,gold,`stroke="${contrast}" stroke-width=".25" opacity="${n((future?.12:0)+(lev-.40)*.7)}"`);
       if(future&&lev>.66){
         z+=M.shape(`M${V(x-rad*1.7,y)}L${V(x,y-rad*1.9)}L${V(x+rad*1.7,y)}L${V(x,y+rad*1.9)}Z`, k%2?cinnabar:cobalt, `opacity="${n(.20+.22*lev)}"`);
       }
     }
   }
   if(future&&lev>.56){
     const pxCount=2+(lev>.82?2:1);
     for(let i=0;i<pxCount;i++){
       const x=len*(.34+i*.08), y=(i%2?-1:1)*len*(.016+.01*i);
       for(let j=0;j<3;j++){
         const s2=len*.015;
         z+=M.shape(`M${V(x+j*s2*1.2,y-s2)}L${V(x+j*s2*1.2+s2,y-s2)}L${V(x+j*s2*1.2+s2,y)}L${V(x+j*s2*1.2,y)}Z`, j%2?cinnabar:cobalt, `opacity="${n(.22+.22*lev)}"`);
       }
     }
   }
   return z;
 };
 // Chromatic under-painting follows a band of the leaf, not an isolated badge.
 M.ornamentColorPatch=(sp,len,pal,r,s)=>{
   const lev=M.ornamentInfluence(sp,s);
   const future=s.palette==='future';
   if(lev<(future?.18:.58)||len<15||!r.chance(future?(.34+.38*lev):((lev-.45)*.31)))return '';
   const col=future?r.choose([pal.lapis,pal.vermillion,pal.ochre]):
     M.mix(pal.green,r.choose([pal.ochre,pal.lapis,pal.vermillion]),r.between(.35,.58));
   const start=len*r.between(.24,.50),length=len*r.between(.16,.29);
   const side=r.sign(),h=side*len*r.between(.09,.15);
   if(future){
     // Retouching follows the vein and ends softly in the body of the leaf.
     const d=`M${V(start,0)}Q${V(start+length*.31,h*.58)} ${V(start+length,h*.46)}`+
       `Q${V(start+length*.73,h*.11)} ${V(start+length*.08,0)}Z`;
     return M.shape(d,col,`opacity="${n(.13+.16*lev)}"`);
   }
   const d=`M${V(start,0)}Q${V(start+length*.38,h*.64)} ${V(start+length,h)}`+
     `Q${V(start+length*.81,h*.26)} ${V(start+length*.18,0)}Z`;
   return M.shape(d,col,`opacity="${n((lev-.3)*.24)}"`);
 };
 const stemCol=(pal)=>M.mix(pal.ink,pal.green,.56);
 const path=(a,b,c)=>`M${V(a.x,a.y)}Q${V(b.x,b.y)} ${V(c.x,c.y)}`;
 function sepalBud(at,angle,size,pal,r){
   const tip=q(at,angle,size*1.03),base=q(at,angle,size*.30);
   const left=q(base,angle-.58,size*.46),right=q(base,angle+.57,size*.41);
   const leaf=`M${V(at.x,at.y)}Q${V(left.x,left.y)} ${V(tip.x,tip.y)}`+
     `Q${V(right.x,right.y)} ${V(at.x,at.y)}Z`;
   let z=M.path(path(at,q(at,angle+.09,size*.21),base),stemCol(pal),.65);
   z+=M.shape(leaf,M.mix(pal.green,pal.ochre,.18),`stroke="${pal.ink}" stroke-width=".42"`);
   z+=M.path(path(base,q(base,angle,size*.42),tip),pal.ochre,.40,'opacity=".65"');
   return z;
 }
 function manuscriptFlower(at,angle,size,pal,r,lev){
   const center=q(at,angle,size*.54),color=r.choose([pal.vermillion,pal.lapis,pal.ochre]);
   const other=M.mix(color,pal.light,.51),count=r.choose([5,5,6]);
   let z=M.path(path(at,q(at,angle+.10,size*.3),center),stemCol(pal),.72);
   for(let i=0;i<count;i++){
     const a=angle*.10+i*2*Math.PI/count+r.between(-.055,.055);
     const near=q(center,a,size*.14),outer=q(center,a,size*r.between(.32,.44));
     const l=q(near,a-.62,size*.16),rr=q(near,a+.62,size*.16);
     const d=`M${V(center.x,center.y)}Q${V(l.x,l.y)} ${V(outer.x,outer.y)}`+
         `Q${V(rr.x,rr.y)} ${V(center.x,center.y)}Z`;
     z+=M.shape(d,i%3===0?other:color,`stroke="${pal.ink}" stroke-width=".43"`);
     const mid=q(center,a,size*.31);
     z+=M.path(`M${V(center.x,center.y)}L${V(mid.x,mid.y)}`,pal.ochre,.32,'opacity=".68"');
   }
   z+=M.circle(center.x,center.y,Math.max(.9,size*.095),pal.ochre,`stroke="${pal.ink}" stroke-width=".4"`);
   return z;
 }
 // A rare foliate seed-case with two engraved seed chambers. At reading
 // size it suggests a manuscript grotesque without inserting a loose face.
 function foliateSeedCase(at,angle,size,pal,r){
   const center=q(at,angle,size*.65);
   const edge=q(center,angle,size*.54);
   let z=M.path(path(at,q(at,angle+.10,size*.37),center),stemCol(pal),.79);
   const tip=q(center,angle,size*.52),left=q(center,angle-1.6,size*.44),right=q(center,angle+1.6,size*.44);
   const d=`M${V(center.x,center.y)}Q${V(left.x,left.y)} ${V(tip.x,tip.y)}`+
     `Q${V(right.x,right.y)} ${V(center.x,center.y)}Z`;
   z+=M.shape(d,M.mix(pal.green,pal.lapis,.36),`stroke="${pal.ink}" stroke-width=".58"`);
   for(const side of [-1,1]){
     const dot=q(center,angle+side*.57,size*.22);
     z+=M.circle(dot.x,dot.y,Math.max(.49,size*.06),pal.ochre,
         `stroke="${pal.ink}" stroke-width=".25"`);
   }
   z+=M.path(path(q(center,angle+Math.PI/2,size*.15),q(center,angle,size*.32),q(center,angle-Math.PI/2,size*.15)),
        pal.ochre,.42,'opacity=".7"');
   return z;
 }
 function seedhead(at,angle,size,pal,r){
   const center=q(at,angle,size*.52);
   let z=M.path(path(at,q(at,angle+.09,size*.31),center),stemCol(pal),.70);
   // Three to five attached seed capsules, with short calyces and dry stipple.
   const count=r.int(3,5);
   for(let i=0;i<count;i++){
     const a=angle+(i-(count-1)/2)*.31,tip=q(center,a,size*.27);
     z+=M.path(`M${V(center.x,center.y)}L${V(tip.x,tip.y)}`,stemCol(pal),.43);
     z+=M.circle(tip.x,tip.y,size*.088,pal.ochre,`stroke="${pal.ink}" stroke-width=".40"`);
     z+=M.circle(tip.x-size*.023,tip.y-size*.016,size*.024,pal.ink,'opacity=".5"');
   }
   return z;
 }
 // A fixed budget of rare ornaments per entire specimen. No uncontrolled
 // repeated curls, floating symbol fields or bloom clusters in winter.
 function allowedMotif(p,r){return p.x>r&&p.y>r&&p.x<850-r&&p.y<1000-r}
 function permit(plan,at,size){
   if(!plan)return true;
   plan.manuscriptMarks=plan.manuscriptMarks||[];
   const maximum=plan.stems?.length>2?5:3;
   if(plan.manuscriptMarks.length>=maximum)return false;
   if(!M.inBounds(at,plan.bounds,Math.max(14,size)))return false;
   if(plan.manuscriptMarks.some(p=>M.distance(p,at)<size*3.3))return false;
   plan.manuscriptMarks.push(at);
   return true;
 }
 function motif(sp,at,angle,size,pal,r,season,lev,layout='single'){
   const woody=['oak','hazel','holly','hawthorn'].includes(sp.leaf);
   if(season==='winter'||(woody&&season==='autumn'))return seedhead(at,angle,size,pal,r);
   // The composition selects a restrained family of terminal marks:
   // foliate buds on upright forms, coronals on radiating forms, and more
   // unusual capsules along winding manuscript growth.
   if(lev>.83 && ['acanthus','ivy','honeysuckle'].includes(sp.leaf) &&
       ['meander','diagonal','crescent'].includes(layout) && r.chance(.32))
     return foliateSeedCase(at,angle,size,pal,r);
   const flowerLikelihood=['radiating','cluster'].includes(layout)?.80:
     layout==='single'?.38:.63;
   if(lev>.72 && r.chance(flowerLikelihood))return manuscriptFlower(at,angle,size,pal,r,lev);
   return sepalBud(at,angle,size,pal,r);
 }
 M.ornamentJunction=(sp,at,angle,size,pal,r,s,plan,role='joint')=>{
   const lev=M.ornamentInfluence(sp,s);
   if(!r.chance(.15))return '';
   const length=clamp(size*r.between(.84,1.19),7,17);
   const direction=angle+r.between(-.17,.17);
   const center=q(at,direction,length*.48);
   if(!allowedMotif(center,length))return '';
   return `<g class="growth-manuscript" opacity="${lev*lev}" data-manuscript="junction">`+
     motif(sp,at,direction,length,pal,r,s.season,lev,plan?.layout)+'</g>';
 };
 // An especially high transformation subtly engraves bracts at the base of
 // an existing flowering terminal. One botanical connection, not an icon.
 M.manuscriptCalyx=(sp,at,angle,size,pal,r,s,season)=>{
   const lev=M.ornamentInfluence(sp,s);
   if(!lev)return '';
   const green=M.mix(sp.tint,pal.ochre,.28);
   let z='';
   for(const side of [-1,1]){
     const a=angle+side*(.67+.19*lev),tip=q(at,a,size*(.25+.15*lev));
     const c=q(at,a+side*.21,size*.16);
     const d=`M${V(at.x,at.y)}Q${V(c.x,c.y)} ${V(tip.x,tip.y)}`+
        `Q${V(q(at,a-side*.29,size*.16).x,q(at,a-side*.29,size*.16).y)} ${V(at.x,at.y)}Z`;
     z+=M.shape(d,green,`stroke="${pal.ink}" stroke-width=".32"`);
   }
   return z;
 };
})(window.MS);


// botany

/* Pass 1 visual anatomy: species-specific woody gesture, phyllotaxis and organs.
   Keeps all existing geometry, seed, export and growth interactions. */
window.MS=window.MS||{};
((M)=>{
 'use strict';
 const P=(x,y)=>({x,y}), add=(a,b,k=1)=>P(a.x+b.x*k,a.y+b.y*k), polar=(a,d)=>P(Math.cos(a)*d,Math.sin(a)*d), V=p=>M.vec(p.x,p.y), n=M.n;
 const angle=p=>Math.atan2(p.y,p.x), norm=p=>M.normal(p), clamp=M.clamp;
 function allowed(p,plan,margin=0){return M.inBounds(p,plan.bounds,margin);}
 function widthAt(w,t,tip=.18){
   t=clamp(t,0,1);
   const taper=Math.pow(1-t,.82)*(1-.13*Math.sin(Math.PI*t));
   const shoulder=.075*w*Math.exp(-Math.pow((t-.115)/.105,2));
   return tip+(w-tip)*taper+shoulder;
 }
 function wavy(samples,r,motion,habit){
   // Curves should feel hand-led rather than mathematically clean. A slow body
   // sway carries the plant, while a finer hand tremor only appears away from
   // the root. This keeps the silhouette authored instead of clip-art smooth.
   const amp=Math.max(0,motion)*(habit==='heavy'?.42:habit==='climbing'?.66:habit==='twining'?.62:.56);
   const phaseA=r.between(-Math.PI,Math.PI),phaseB=r.between(-Math.PI,Math.PI),phaseC=r.between(-Math.PI,Math.PI);
   const hand=r.between(.18,.42),lean=r.between(-.22,.22);
   const out=samples.map(v=>{
     const normal=norm(v.tng),t=v.t;
     const body=Math.pow(Math.sin(Math.PI*t),1.25);
     const rootHold=Math.pow(Math.min(1,t/.14),1.12);
     const tipFlex=.82+.18*Math.sin(Math.PI*t*.95+.4);
     const macro=.74*Math.sin(Math.PI*t*1.16+phaseA)+.24*Math.sin(Math.PI*t*2.18-phaseB*.45);
     const micro=.46*Math.sin(t*7.6+phaseC)+.21*Math.sin(t*16.2+phaseA*.6);
     const delta=amp*body*(macro*tipFlex + micro*hand)*rootHold;
     const drift=amp*.10*body*(t-.5)*lean;
     return {...v,x:v.x+normal.x*delta+v.tng.x*drift,y:v.y+normal.y*delta+v.tng.y*drift};
   });
   for(let i=0;i<out.length;i++){
     const a=out[Math.max(0,i-2)],b=out[Math.min(out.length-1,i+2)];
     out[i].tng=M.unit(P(b.x-a.x,b.y-a.y));
   }
   return out;
 }
 function silhouette(points,base,tip=.12,rooted=false){
   const left=[],right=[],seed=base*.711;
   for(const p of points){
     const t=clamp(p.t,0,1),v=norm(p.tng);
     const joint=rooted?1:(.64+.36*Math.min(1,t/.085));
     const width=Math.max(rooted?1.34:1.06,widthAt(base,t,tip)*joint);
     // Different ink edges, shared centerline. Gentle fluctuations are not
     // block noise and become smaller at the branch end.
     const slow=Math.sin(t*9.4+seed)*.035+Math.sin(t*19.2+seed*1.31)*.016;
     const thin=Math.sin(t*29.4+seed*2.1)*.006;
     left.push(add(p,v,width*.5*(1+slow+thin)));
     right.push(add(p,v,-width*.5*(1-slow*.55+thin*.6)));
   }
   // Each outline is interpolated independently. A single closed spline
   // across both margins used to bulge at terminal joins.
   const trace=(arr,starting=true)=>{
     let d=starting?`M${V(arr[0])}`:'';
     for(let i=0;i<arr.length-1;i++){
       const p0=arr[Math.max(0,i-1)],a=arr[i],b=arr[i+1],p3=arr[Math.min(arr.length-1,i+2)];
       d+=`C${V(P(a.x+(b.x-p0.x)/6,a.y+(b.y-p0.y)/6))} `+
         `${V(P(b.x-(p3.x-a.x)/6,b.y-(p3.y-a.y)/6))} ${V(b)}`;
     }
     return d;
   };
   const rev=[...right].reverse();
   return trace(left)+`L${V(rev[0])}`+trace(rev,false)+`Z`;
 }
 function spine(a,b,c,d,count,r,motion,habit){return wavy(M.wave(a,b,c,d,count),r,motion,habit);}
 function frames(path){
   path.forEach((p,j)=>{
     const a=path[Math.max(0,j-2)],b=path[Math.min(path.length-1,j+2)];
     p.tng=M.unit(P(b.x-a.x,b.y-a.y));
   });
   return path;
 }
 function project(stem,plan,s){
   const rest=stem.rest,guide=stem.guidePoints||rest,k=plan.structure,f=stem.guidePoints?s.conform/100:0;
   const radial=k==='gothic-radial',coil=k==='celtic-double-spiral';
   const parent=stem.parent,idx=stem.socket||0;
   const root=parent?parent.drawnPoints[idx]:radial?M.pt(rest[0],guide[0],f):rest[0];
   const strong=['ogee','gothic-pointed','anglo-fret','gothic-quatrefoil'].includes(k)||coil;
   const posed=rest.map((p,j)=>{
     const t=j/100;
     if(coil&&parent&&idx>4){
       const pos=idx+(100-idx)*t*.87,i=Math.floor(pos),path=parent.drawnPoints;
       const q=M.pt(path[i],path[Math.min(i+1,100)],pos-i);
       const side=rest[100].x>rest[0].x?1:-1,a=t*4.1;
       const span=Math.min(128,Math.max(65,M.distance(rest[0],rest[100])*.36));
       return {...p,...M.pt(p,P(q.x+side*span*(1-Math.cos(a)+.8*Math.sin(a)),q.y-.76*span*Math.sin(a)),f)};
     }
     const q=guide[Math.round(((idx>4?idx:0)*(1-t)+j)*(guide.length-1)/100)];
     const g=f*(strong?.93:radial?.92:k==='celtic-scroll'?.18:.38);
     const base=M.pt(p,q,g),offset=M.pt(rest[0],guide[Math.round(idx*(guide.length-1)/100)],g);
     const hold=(1-t)**2;
     return {...p,x:base.x+(root.x-offset.x)*hold,y:base.y+(root.y-offset.y)*hold};
   });
   for(let pass=0;pass<4;pass++){
     const src=posed.slice();
     for(let j=1;j<100;j++)posed[j]={...src[j],...M.pt(src[j],M.pt(src[Math.max(0,j-2)],src[Math.min(100,j+2)],.5),.44*f)};
   }
   let heading=Math.atan2(posed[1].y-root.y,posed[1].x-root.x);
   const target=posed.map(p=>P(p.x,p.y));
   for(let j=1;j<=100;j++){
     const a=target[j-1],b=target[j],p=posed[j-1],d=Math.atan2(b.y-a.y,b.x-a.x)-heading;
     heading+=clamp(Math.atan2(Math.sin(d),Math.cos(d)),-.19,.19);
     const len=Math.max(.65,M.distance(a,b));
     posed[j].x=p.x+len*Math.cos(heading);posed[j].y=p.y+len*Math.sin(heading);
   }
   return frames(posed);
 }
 function poseMap(a,b,study=false){
   const cross=a.tng.x*b.tng.y-a.tng.y*b.tng.x,dot=a.tng.x*b.tng.x+a.tng.y*b.tng.y;
   const angle=study?Math.atan2(cross,dot):.84*cross;
   const ca=Math.cos(angle),sa=Math.sin(angle);
   return {svg:'translate('+V(b)+') rotate('+(angle*180/Math.PI)+') translate('+n(-a.x)+' '+n(-a.y)+')',
     point:p=>P(b.x+(p.x-a.x)*ca-(p.y-a.y)*sa,b.y+(p.x-a.x)*sa+(p.y-a.y)*ca)};
 }
 function carry(a,b){
   const angle=.84*(a.tng.x*b.tng.y-a.tng.y*b.tng.x);
   return 'translate('+V(b)+') rotate('+(angle*180/Math.PI)+') translate('+n(-a.x)+' '+n(-a.y)+')';
 }
 function stemInk(points,w,color,pal,r,s,major=false,sp=null){
   const d=silhouette(points,w,major?.09:.16,major);
   const trace=major?`stem-${r.int(1000,999999999)}`:`shoot-${r.int(1000,999999999)}`;
   const xs=points.map(p=>p.x),ys=points.map(p=>p.y),pad=w+8;
   const bounds={x:Math.min(...xs)-pad,y:Math.min(...ys)-pad,w:Math.max(...xs)-Math.min(...xs)+2*pad,h:Math.max(...ys)-Math.min(...ys)+2*pad};
   let out=M.painted(trace,d,color,bounds,s,r,{stroke:major?.65:.45,lightweight:true,bark:true});
   // Pass 2: bark has its own ink, not the same grain as leaves. Interrupted
   // lengthwise mineral deposits follow the actual wood axis and are clipped
   // to the illustrated trunk so they never float into the paper.
   if(w>1.5){
     const uid=`wood-grain-${trace}`;
     const salt=(Number(trace.match(/\d+/)?.[0])||7181)^0x6f3a71;
     const grainR=M.rng(M.childSeed(Number(s.seed)>>>0||1,salt));
     let strokes='';
     for(let i=5;i<points.length-3;i+=major?5:7){
       const pt=points[i],t=pt.t,tan=pt.tng,perp=norm(tan);
       const current=Math.max(.3,widthAt(w,t,.15));
       const offset=grainR.between(-.32,.32)*current;
       const a=add(pt,perp,offset),len=Math.min(8,current*grainR.between(.8,1.8));
       const b=add(a,tan,len),c=add(b,perp,grainR.between(-.33,.33));
       const shade=grainR.chance(.53)?M.mix(color,pal.ink,.48):M.mix(color,pal.light,.43);
       strokes+=M.path(`M${V(a)}Q${V(b)} ${V(c)}`,shade,
         Math.max(.22,Math.min(.69,current*.16)),`opacity="${n(grainR.between(.22,.50))}"`);
     }
     if(strokes)out+=`<defs><clipPath id="${uid}"><path d="${d}"/></clipPath></defs><g clip-path="url(#${uid})">${strokes}</g>`;
   }
   if(major){
     const stroke=points.filter((_,i)=>i%3===0).map((p,i)=>{
       const off=norm(p.tng),vv=add(p,off,w*.09);return `${i?'L':'M'}${V(vv)}`;
     }).join('');
     out+=M.path(stroke,M.mix(color,pal.light,.27),.52,'opacity=".43"');
     // Bark is illustrated *on the plant*: interrupted fissures on oak,
     // fine lenticels on hazel, sparse rings on ivy. No random floating marks.
     if(sp){
       const step=sp.leaf==='oak'?6:sp.leaf==='hazel'?9:sp.leaf==='holly'?12:15;
       for(let i=step;i<points.length-step;i+=step){
         const p=points[i],t=p.t,normal=norm(p.tng),radius=widthAt(w,t,.09)*.39;
         const offset=r.between(-.28,.28)*radius;
         const start=add(p,normal,offset),direction=r.sign();
         const q=add(start,normal,direction*r.between(1.5,Math.max(2,radius*.62)));
         const col=M.mix(color,r.chance(.72)?pal.ink:pal.light,r.between(.22,.4));
         out+=M.path(`M${V(start)}Q${V(add(start,p.tng,r.between(1,3)))} ${V(q)}`,
           col,sp.leaf==='oak'?.76:.43,`opacity="${n(r.between(.26,.55))}"`);
       }
     }
   } else if(w>2.3){
     // A single interrupted highlight helps the lateral taper read as wood
     // instead of a mathematically perfect filled ribbon.
     const stripe=points.filter((_,i)=>i%3===0).slice(2,-2).map((p,i)=>{
       const q=add(p,norm(p.tng),widthAt(w,p.t,.16)*.13);return `${i?'L':'M'}${V(q)}`;
     }).join('');
     if(stripe)out+=M.path(stripe,M.mix(color,pal.light,.28),.38,'opacity=".31"');
   }
   // Burin-like cuts and discontinuous bark shadows. Unlike random pixel bars,
   // each impression follows the tangent and stays physically on a wooden axis.
   if(w>1.7){
     const burin=M.rng(M.childSeed(Number(s.seed)>>>0||1,Math.round(points[0].x*7+points[0].y*11+w*100)));
     const dark=M.mix(color,pal.ink,.67),pale=M.mix(color,pal.light,.65);
     for(let i=7;i<points.length-5;i+=major?3:5){
       const pt=points[i];if(!burin.chance(major?.70:.43))continue;
       const radius=widthAt(w,pt.t,major?.09:.16)*.46;
       const per=norm(pt.tng),off=burin.between(-.68,.68)*radius;
       const a=add(pt,per,off),length=burin.between(1.4,major?5.8:3.6);
       const tip=add(add(a,pt.tng,length),per,burin.between(-.5,.5));
       out+=M.path(`M${V(a)}Q${V(add(a,pt.tng,length*.4))} ${V(tip)}`,
         burin.chance(.63)?dark:pale,Math.max(.19,major?.53:.32),
         `opacity="${n(burin.between(.22,.65))}"`);
     }
   }
   return out;
 }
 function anchored(point,side,width,advance=.8){return add(add(point,norm(point.tng),side*width*.29),point.tng,advance);}
 function petioleLeaf(p,a,size,sp,season,pal,r,plan,s,t=.5){
   // Keep real petiole attachment and reduce the finished blade size BEFORE
   // collision testing. Previously a giant compound leaf was checked as a
   // tiny circle, which produced impossible stacks of foliage.
   const max={holly:s._clusterStudy?115:s._directNode?72:39,hazel:44,ivy:40,hawthorn:32,oak:s._clusterStudy?115:s._directNode?72:53,dogrose:39,
      honeysuckle:37,bramble:39,acanthus:46,fern:31}[sp.leaf]||36;
   size=clamp(size*1.60,18,max*1.42)*r.between(.78,1.23);
   const variants=[
     [0,1,0],[.24,.94,0],[-.25,.91,0],[.39,.81,0],[-.40,.80,0],
     [.13,.78,3],[-.17,.76,-3],[.48,.67,0],[-.50,.67,0]
   ];
   for(const [rotation,scale,shift] of variants){
     const aa=a+rotation,sz=size*scale;
     const at=add(p,polar(a+Math.PI/2,shift));
     const center=add(at,polar(aa,s._clusterStudy?sz*(sp.leaf==='oak'?.39:.47):sz*.60+Math.min(8,sz*.12)));
     const far=add(at,polar(aa,sz*(s._clusterStudy?(sp.leaf==='oak'?.93:1.08):1.15)));
     if(!allowed(center,plan,13)||!allowed(far,plan,9))continue;
     const broad={holly:.59,hazel:.57,ivy:.62,hawthorn:.58,oak:.60,
         dogrose:.64,honeysuckle:.56,bramble:.64,acanthus:.61,fern:.45};
     const footprint=sz*(s._clusterStudy?(sp.leaf==='oak'?.49:.57):(broad[sp.leaf]||.63));
     const leafPose=plan.activeLeafPose||plan.branchPose;
     const posedCenter=leafPose?leafPose.point(center):center,posedFar=leafPose?leafPose.point(far):far;
     if(s._naturalNode){
       if(!allowed(posedCenter,plan,14)||!allowed(posedFar,plan,10))continue;
       if(plan.blades.some(b=>b.posedCenter&&M.distance(b.posedCenter,posedCenter)<.82*(b.footprint+footprint)))continue;
       const root=leafPose?leafPose.point(p):p;
       if(plan.spatial?.crossesWood?.([root,posedCenter]))continue;
     }
     if(plan.accents?.some(z=>M.distance(z.p,center)<z.halo+footprint*.79))continue;
     if(plan.spatial&&!plan.spatial.accept(center,footprint,{
         group:plan.activeShoot||plan.activeStem||'spray',density:s.foliage||50,
         anchor:p,angle:aa}))continue;
     const leaf=M.plantLeaf(sp,at,aa,sz,season,pal,M.rng(M.childSeed(s.seed,18000+plan.blades.length)),s);
     if(!leaf)continue;
     // The petiole connects to the structural branch; avoid ghost connectors
     // extending across surrounding leaves.
     const stalk=M.distance(p,at)>.7 ? M.path(`M${V(p)}L${V(at)}`,
         M.wood(sp,pal,'new',r),.65):'';
     // Recheck early foliage once all terminal clusters are known.
     const slot=plan.blades.length;
     plan.blades.push({center,footprint,...(s.naturalGrowthStudy===true?{posedCenter}: {})});
     return `<!--blade${slot}--><g class="growth-leaf" data-attachment="${V(p)}" data-leaf-angle="${n(aa)}" data-grow-t="${n(t)}">${stalk}${leaf}</g><!--endblade-->`;
   }
   return '';
 }
 // Reproductive organs are deliberate accent marks. Keep separate berry
 // and flower heads readable rather than allowing adjacent terminals to stack.
 function accentOrgan(sp,p,a,season,pal,r,scale,plan,s){
   if(["oak","holly","hazel"].includes(sp.leaf)) scale*=.79;
   const limit={acanthus:3,holly:13,oak:6,hazel:9,hawthorn:12}[sp.leaf]||99;
   if((plan.accents?.length||0)>=limit)return '';
   const result=M.plantOrgan(sp,p,a,season,pal,r,scale,s);
   if(!result)return '';
   plan.accents=plan.accents||[];
   const radius=scale*(['dogrose','honeysuckle','bramble'].includes(sp.leaf)?2.2:1.18);
   const tip=add(p,polar(a,scale*.94));
   if(plan.accents.some(old=>M.distance(old.p,tip)<old.radius+radius+2))return '';
   if(['dogrose','bramble','honeysuckle'].includes(sp.leaf) && plan.accents.length>=7)return '';
   if(!allowed(tip,plan,Math.min(12,scale*.75)))return '';
   const flower=['spring','summer'].includes(season);
   const halo=scale*(sp.leaf==='dogrose'&&flower?1.76:sp.leaf==='honeysuckle'?1.85:1.36);
   plan.accents.push({p:tip,radius,halo});
   const split=result.indexOf('<g class="life-final">');
   plan.heads.push('<g transform="'+plan.transform+'">'+result.slice(0,result.indexOf('>')+1)+result.slice(split)+'</g>');
   return result.slice(result.indexOf('>')+1,split);
 }
 // Botanical defensive organs: rose and bramble prickles arise from the
 // surface and curl back toward the stem's root. Hawthorn has a straight
 // tapering woody spine; do not give it the same hook.
 // Woodland Trust Nature's Calendar: dog rose, bramble, hawthorn.
 function defensiveMark(kind,point,side,diameter,length,slant,color){
   const t=M.unit(point.tng),v=norm(t),reach=M.clamp(length,3.1,7),seat=diameter*.20;
   const p=(u,n)=>V(add(add(point,t,u),v,side*n));
   const wide=kind==='dogrose'?reach*.29:kind==='bramble'?reach*.18:reach*.12;
   const a=p(-wide,seat),b=p(wide,seat),outer=seat+reach;
   if(kind==='hawthorn'){
     const lean=reach*(.14+slant*.04);
     return M.shape(`M${a} L${p(lean,outer)} L${b} Z`,color,'data-defensive-organ="thorn"');
   }
   const back=reach*(kind==='dogrose'?.54:.39);
   // One blunt base, sharpened toward the tip, with a concave inner edge
   // and a convex outer curve. The downward-pointing hook turns only in
   // local stem space, not toward absolute page top.
   const d=`M${a} Q${p(-wide*.84,seat+reach*.58)} ${p(-back,outer*.95)} `+
     `Q${p(wide*.28,seat+reach*.95)} ${p(wide*.86,seat+reach*.46)} `+
     `Q${p(wide*1.08,seat+reach*.19)} ${b} Z`;
   return M.shape(d,color,`data-defensive-organ="prickle" data-defensive-species="${kind}"`);
 }
 function twigDetails(samples,sp,season,pal,r,plan,s){
   const kind=sp.leaf,tip=samples[samples.length-1],a=angle(tip.tng);
   let out='';
   const ts=sp.habit==='fronds'?[.22,.61]:sp.habit==='climbing'?[.25,.48,.70,.90]:[.26,.53,.79];
   const count=s.foliage<28?2:ts.length;
   for(let i=0;i<count;i++){
     const p=samples[Math.round(ts[i]* (samples.length-1))],side=i%2?1:-1;
     const phi=angle(p.tng)+side*(kind==='honeysuckle'?.86:kind==='fern'?.88:1.0);
     const len=r.between(kind==='holly'?17:15,kind==='oak'?32:27)*sp.scale*(sp.leafScale||1);
     out+=petioleLeaf(anchored(p,side,1.3,1),phi,len,sp,season,pal,r,plan,s);
     if(kind==='honeysuckle')out+=petioleLeaf(anchored(p,-side,1.3,1),angle(p.tng)-side*.90,len*.95,sp,season,pal,r,plan,s);
   }
   if(r.chance(.28) || ['bramble','hawthorn'].includes(kind)){
     const q=samples[Math.round(samples.length*.56)],p=anchored(q,1,.7,0);
     if(['bramble','hawthorn','dogrose'].includes(kind)){
       const dx=r.between(-4,4),len=r.between(3,7),ink=M.wood(sp,pal,'mature',r);
       out+=(s.anatomyStudy!==true||s.leafForm==='previous')?M.path(`M${V(p)}l${M.vec(dx,-len)}`,ink,1.1):defensiveMark(kind,q,1,.7,len,dx/4,ink);
     }
   }
   if(r.chance(.62))out+=accentOrgan(sp,tip,a,season,pal,r,r.between(13,20),plan,s);
   // Terminal ornament is a continuation of the twig, never free-floating.

   return out;
 }
 function shoot(start,tng,side,len,sp,season,pal,r,plan,s,sub=false){
   if(len<16)return '';
   const theta=angle(tng);
   const turn=(sp.habit==='upright'?.72:sp.habit==='arching'?1.13:
     sp.habit==='twining'?1.13:sp.habit==='heavy'?.86:.98);
   const baseAngle=theta+side*r.between(turn*.76,turn*1.12);
   plan.shootTips=plan.shootTips||[];
   let points=null,end=null;
   // Try a handful of natural outward departures; never curl a branch back
   // through its own parent to reach a predetermined decorative location.
   for(let attempt=0;attempt<(plan.branchPose?10:5);attempt++){
     const alternate=plan.branchPose&&attempt>=7;
     const candidateSide=alternate?-side:side;
     const candidateAngle=attempt===0?baseAngle:theta+candidateSide*(turn+r.between(-.26,.28));
     const distance=len*(attempt<2?1:plan.branchPose&&attempt>=5?r.between(.46,.65):r.between(.69,.91));
     let target=add(start,polar(candidateAngle,distance));
     if(!allowed(target,plan,13))continue;
     if(plan.shootTips.some(q=>M.distance(q,target)<Math.min(30,12+distance*.17)))continue;
     const vector=P(target.x-start.x,target.y-start.y);
     const actualLen=Math.hypot(vector.x,vector.y),dir=M.unit(vector);
     if(actualLen<19)continue;
     const outgoing=M.unit(P(Math.cos(theta)*.20+dir.x*.80,
                             Math.sin(theta)*.20+dir.y*.80));
     const perpendicular=P(-dir.y,dir.x),bow=side*actualLen*r.between(.016,.045);
     const b=add(add(start,outgoing,actualLen*.23),perpendicular,bow);
     const c=add(add(target,dir,-actualLen*.25),perpendicular,bow*.44);
     const trial=spine(start,b,c,target,30,r,
        Math.min(5,actualLen*.035)*(s.distortion/100+.25),sp.habit);
     if(plan.spatial?.crossesWood?.(plan.branchPose?trial.map(plan.branchPose.point):trial))continue;
     const backtrack=trial.some((p,i)=>i>2&&
       (p.x-trial[i-2].x)*dir.x+(p.y-trial[i-2].y)*dir.y<-.75);
     if(backtrack)continue;
     points=trial;end=target;break;
   }
   if(!points)return '';
   plan.shootTips.push(end);
   const wood=M.wood(sp,pal,sub?'new':'mature',r),base=sub?r.between(1.0,1.7):r.between(2.1,4.4);
   const prevShoot=plan.activeShoot;plan.activeShoot='spray-'+r.int(10000,99999999);
   let woodArt=stemInk(points,base,wood,pal,r,s,false,sp);
   plan.spatial?.addWood?.(points,base,plan.activeStem,!plan.branchPose);
   if(plan.branchPose)plan.spatial?.addCrossWood?.(points.map(plan.branchPose.point),base);
   let foliageArt='',organArt='';
   // Alternate or opposite leaves reflect species, not an evenly spaced
   // computational ladder. Variation happens at the node, not by rotating a
   // detached sprite away from its own stalk.
   const kind=sp.leaf;
   const opposite=kind==='honeysuckle';
   const tracedGrowth=s.leafForm==='traced-growth'&&s.species===kind&&['oak','holly'].includes(kind)&&(season!=='winter'||sp.evergreen);
   const evergreenCluster=kind==='ivy'||(kind==='holly'&&!tracedGrowth);
   const leafFactor={holly:.95,ivy:1.12,hazel:.76,hawthorn:1.15,
     oak:1.05,dogrose:.85,bramble:.84,honeysuckle:.92,acanthus:1.54}[kind]||1;
   const winterLeaf=season==='winter'&&!sp.evergreen;
   const seasonalBoost=winterLeaf?.67:season==='spring'?.86:1;
   const leafCount=clamp(Math.round((sub?2.3:3.65)*sp.frequency*leafFactor*
     (.64+s.foliage/120)*seasonalBoost*r.between(.91,1.12)),2,sub?5:9);
   const lengthCurve=kind==='ivy'?.22:kind==='hazel'?.35:kind==='dogrose'?.32:.26;
   for(let i=0;i<leafCount;i++){
     const rhythm=(i+.46)/leafCount;
     const spread=kind==='holly'?.72:kind==='ivy'?.82:kind==='oak'?.67:.78;
     // Pedunculate oak: alternate leaves crowd toward the current-year shoot tip.
     // Holly: alternating nodes, not true opposite pairs. The former ladder
     // left a naked extension beyond the last leaf. Keep the same node count.
     const stemRhythm=tracedGrowth&&kind==='oak'?1-Math.pow(1-rhythm,1.7):rhythm;
     const t=clamp(.12+stemRhythm*(tracedGrowth?.82:spread)+r.between(-.013,.013),.11,.94);
     const p=points[Math.round(t*30)],sign=i%2?1:-1;
     const a=angle(p.tng)+sign*r.between(.76,1.07)*sp.angle;
     const size=len*(sub?r.between(.19,.35):r.between(.23,.41))*sp.scale*(sp.leafScale||1)*(1-lengthCurve*t);
     const attachment=add(p,norm(p.tng),sign*widthAt(base,t,.18)*.12);
     foliageArt+=petioleLeaf(attachment,a,size,sp,season,pal,r,plan,s,t);
     if(opposite || (evergreenCluster&&r.chance(kind==='holly'?.31:.15))){
       const aa=angle(p.tng)-sign*r.between(.75,.95)*sp.angle;
       foliageArt+=petioleLeaf(anchored(p,-sign,widthAt(base,t,.18),.6),aa,size*r.between(.79,.95),sp,season,pal,r,plan,s,t);
     }
   }
   if(sp.habit==='climbing' && r.chance(.46)){
     const p=points[Math.round(r.between(.3,.66)*30)];
     for(const side of [-1,1])woodArt+=M.path(`M${V(p)}q${M.vec(side*4,2)} ${M.vec(side*8,6)}`,M.wood(sp,pal,'new',r),.65,'opacity=".74"');
   }
   if(['bramble','hawthorn','dogrose'].includes(sp.leaf)){
     for(let i=0;i<2;i++){
       const p=points[Math.round((.27+i*.33)*30)],dir=angle(p.tng)+ (i%2?1:-1)*1.55;
       const dx=r.between(3,6),dy=r.between(3,6);
       woodArt+=(s.anatomyStudy!==true||s.leafForm==='previous')?M.path(`M${V(p)}l${M.vec(Math.cos(dir)*dx,Math.sin(dir)*dy)}`,wood,.72):
         defensiveMark(sp.leaf,p,i%2?1:-1,Math.max(1.06,widthAt(base,p.t,.16)),(dx+dy)*.5,(dx-dy)/3,wood);
     }
   }
   r=M.rng(M.childSeed(s.seed,Math.round(113*start.x+307*start.y+len*67)));
   if(!sub && sp.habit!=='fronds' && r.chance((sp.tertiary||.68)*(.12+s.foliage/100))){
     const j=Math.round(r.between(.43,.65)*30),p=points[j],sign=r.sign();
     organArt+=shoot(p,p.tng,sign,len*r.between(.32,.55)*sp.twigs,sp,season,pal,r,plan,s,true);
   }
   if(sp.habit==='fronds' || r.chance(.12))organArt+=twigDetails(points,sp,season,pal,r,plan,s);
   else if(r.chance(season==='winter'?.92:season==='spring'?.84:.76))organArt+=accentOrgan(sp,points[30],angle(points[30].tng),season,pal,r,r.between(18,27),plan,s);
   // Add restrained foliate ornament at true branch nodes, not loose symbols.
   if(M.ornamentJunction && !sub){
     r=M.rng(M.childSeed(s.seed,plan.blades.length+8841));
     const i=Math.round(r.between(.35,.72)*30),p=points[i],a=angle(p.tng)+r.sign()*r.between(.74,1.18);
     organArt+=M.ornamentJunction(sp,p,a,r.between(9,17),pal,r,s,plan,'joint');
   }
   if(M.ornamentTerminal){
     const tipPoint=points[30],tipAngle=angle(points[30].tng);
     organArt+=M.ornamentTerminal(sp,tipPoint,tipAngle,Math.max(6,len*.12),pal,r,s,sub&&r.chance(.22),plan);
   }

   // Short terminal buds continue the last tangent of sterile twigs.
   if(!organArt.includes('Q')&&sp.leaf!=='fern'){
     const tip=points[30],a=angle(tip.tng),length=sub?5:8;
     const end=add(tip,polar(a,length)),l=add(tip,polar(a-.76,length*.68)),h=add(tip,polar(a+.65,length*.6));
     organArt+=M.shape('M'+V(tip)+'Q'+V(l)+' '+V(end)+'Q'+V(h)+' '+V(tip)+'Z',M.mix(sp.tint,pal.ochre,.27),'stroke="'+pal.ink+'" stroke-width=".54"');
   }
   plan.activeShoot=prevShoot;
   const axis=M.strokePath(points);
   const swayPhase=-r.between(0,14),swayDuration=r.between(15,25);
   // Localize coordinates at the *real* shoot origin before applying movement.
   // All offspring, petioles and organs follow the parent; no disconnected wiggle.
   return `<g class="growth-shoot" data-root-t="${n(s._branchT??.4)}" data-growpath="${axis}">`+
       `<g transform="translate(${V(start)})">`+
       `<g class="shoot-sway" style="--shoot-delay:${n(swayPhase)}s;--shoot-duration:${n(swayDuration)}s;--shoot-angle-a:${n(r.between(.10,.22))}deg;--shoot-angle-b:${n(r.between(.18,.34))}deg;--shoot-drift:${n(r.between(.08,.26))}px">`+
       `<g transform="translate(${n(-start.x)} ${n(-start.y)})">`+
       `<g class="shoot-wood" data-grow-width="${n(Math.max(4,base*3.1))}">${woodArt}</g>`+
       `<g class="shoot-foliage">${foliageArt}</g>`+
       `<g class="shoot-details">${organArt}</g></g></g></g></g>`;
 }
 // In posed frond coordinates, conservatively shorten a pinna before it
 // intersects a foreign rachis. Clip foreign centerline segments against
 // the blade envelope, including the tip. The real base remains fixed.
 function fernClearLength(at,ang,len,host,axes){
   const ca=Math.cos(ang),sa=Math.sin(ang),collar=3,edge=2.5,wide=len*.27+edge;
   let bound=len;
   for(const axis of axes){
     if(axis===host)continue;
     for(let j=1;j<axis.length;j++){
       const A=axis[j-1],B=axis[j],dx=A.x-at.x,dy=A.y-at.y,ex=B.x-at.x,ey=B.y-at.y;
       const ax=dx*ca+dy*sa,ay=-dx*sa+dy*ca,bx=ex*ca+ey*sa,by=-ex*sa+ey*ca;
       const vx=bx-ax,vy=by-ay;
       let lo=0,hi=1,valid=true;
       for(const [p,q] of [[-vx,ax-collar],[vx,len+edge-ax],[-vy,ay+wide],[vy,wide-ay]]){
         if(Math.abs(p)<1e-7){if(q<0){valid=false;break;}}
         else{
           const t=q/p;
           if(p<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);
           if(lo>hi){valid=false;break;}
         }
       }
       if(valid){const x=Math.min(ax+vx*lo,ax+vx*hi);bound=Math.min(bound,Math.max(0,x-edge));}
     }
   }
   return bound;
 }
 function fernStem(points,sp,season,pal,r,plan,s){
   // A frond is one complete plant organ, not a woody cane carrying small
   // copies of another frond. All pinnae attach to a green rachis and narrow
   // progressively toward the tip. Fronds share a rhizome/crown.
   const amount=clamp(s.foliage/100,0,1),detail=clamp(s.detail/100,0,1);
   const frame=points.filter((_,i)=>i%2===0);
   const midrib=frame.map((p,i)=>(i?'L':'M')+V(p)).join('');
   let wood=M.path(midrib,M.mix(sp.tint,pal.ink,.30),1.65,'opacity=".95"'),foliage='';
   // The earlier 24-pair default made adjacent pinnae read as a solid mass.
   // Detail controls pinnules; foliage controls the number of pinnae.
   const pairs=Math.round(13+detail*8+amount*5);
   const visiblePairs=Math.round(9+detail*4+amount*5);
   for(let i=1;i<=pairs;i++){
     const t=.065+i*.88/(pairs+1),p=points[Math.round(t*100)];
     const span=56*(.43+.8*amount)*Math.sin(Math.PI*t)**.69*(1-.30*t);
     // Keep an evenly distributed subset of the existing seeded nodes.
     // Consume the original RNG stream even at skipped nodes so seasonal
     // tips, pigments and other original fronds remain deterministic.
     const keep=i===1||i===pairs||Math.floor(i*visiblePairs/pairs)>Math.floor((i-1)*visiblePairs/pairs);
     for(const side of [-1,1]){
       // Deciduous fern fronds wither through autumn and retain only a few
       // ragged pinnules in winter; spring fronds remain smaller and tender.
       if(season==='winter' && r.chance(.92))continue;
       const ang=angle(p.tng)+side*(1.00+.16*t),naturalLength=span*r.between(.82,1.15)*(season==='spring'?.76:1);
       const at=p,spA=P(Math.cos(ang),Math.sin(ang)),end=add(at,spA,naturalLength);
       if(!allowed(end,plan,-8))continue;
       const color=M.leafPigment(sp,season,pal,r,s);
       if(!keep)continue;
       const len=fernClearLength(at,ang,naturalLength*.90,points,plan.fernAxes||[]);
       // A tiny clipped pinna is below the print scale. Keeping a long
       // silhouette here would falsely draw it through another frond.
       if(len<4)continue;
       // Each pinna has a thin rachis and pairs of tapering pinnules.
       // Lightweight colored shapes avoid thousands of individual SVG masks.
       let pinnules=M.path(`M0 0Q${M.vec(len*.43,-len*.08)} ${M.vec(len,0)}`,
         M.mix(sp.tint,pal.ink,.34),Math.max(.35,len*.037));
       const smallPairs=Math.max(2,Math.min(6,Math.round(len*(.065+detail*.08))));
       for(let k=0;k<smallPairs;k++){
         const u=.12+(k+.27)*.76/smallPairs,xx=len*(.86*u*(1-u)+u*u),
           length=len*.265*Math.pow(Math.sin(Math.PI*u),.8)*(1-.20*u);
         for(const sign of [-1,1]){
           const yy=-.16*len*u*(1-u),endx=xx+length*.73,endy=yy+sign*length*.76;
           const d=`M${M.vec(xx,yy)}Q${M.vec(xx+length*.11,endy*.92)} ${M.vec(endx,endy)}`+
             `Q${M.vec(xx+length*.81,endy*.46)} ${M.vec(xx,yy)}Z`;
           pinnules+=M.shape(d,color,`stroke="${pal.ink}" stroke-width="${n(Math.max(.25,len*.016))}"`);
         }
       }
       foliage+=`<g class="growth-leaf" data-attachment="${V(p)}" data-leaf-angle="${n(ang)}" data-grow-t="${n(t)}"><g transform="translate(${V(at)}) rotate(${n(ang*180/Math.PI)})">${pinnules}`;
       foliage+='</g></g>';
     }
   }
   if(season==='spring'&&r.chance(.34))foliage+=accentOrgan(sp,points[94],angle(points[94].tng),season,pal,r,9,plan,s);
   return {wood,foliage};
 }
 function stemSpecies(s,r,index){
   if(s.species==='hybrid')return M.chooseSpecies('acanthus',r); // main stem is acanthus; named hybrids chosen per shoots
   return M.chooseSpecies(s.species,r);
 }
 // Optional composition study: a single posed supporting axis, three
 // unequal branch families and short terminal branchlets. Each family
 // is woody hierarchy first, then a distal cluster of alternate blades.
 function clusteredStudy(plan,s){
   const sp=M.chooseSpecies(s.species,M.rng(1)),pal=s.pal,season=s.season,
     oak=sp.leaf==='oak',fol=clamp(s.foliage/100,0,1),seed=s.seed;
   const r=M.rng(M.childSeed(seed,93613)),stem=plan.stems[0];
   if(!stem)return null;
   stem.rest=wavy(stem.naturalPoints,r,4,sp.habit);frames(stem.rest);
   const posed=project(stem,plan,s),root=posed[0],axis=stem.drawnPoints=frames(posed.map(p=>({...p,x:root.x+(p.x-root.x)*.82,y:root.y+(p.y-root.y)*.82})));
   plan.stems=[stem];plan.heads=[];plan.sockets=[];plan.blades=[];plan.accents=[];
   plan.transform='';plan.spatial=M.makeSpatialField(true);
   const anchorWidth=oak?10:7,wood=M.wood(sp,pal,'mature',r);
   const arcs=[{id:'support',points:axis,width:anchorWidth,owner:'support',parent:null,idx:0,depth:0}];
   plan.spatial.addWood(axis,anchorWidth,'support');
   const polarity=r.sign(),armIndices=[27+r.int(-3,3),54+r.int(-3,3),78+r.int(-3,3)];
   function child(host,idx,side,span,width,depth,turn,r0){
     const p=host.points[idx],theta=angle(p.tng);
     for(let attempt=0;attempt<5;attempt++){
       const heading=theta+side*(turn+(attempt%2?1:-1)*.10*attempt),length=span*(1-.12*attempt);
       const end=add(p,polar(heading,length));
       if(!allowed(end,plan,36))continue;
       const out=M.unit(add(polar(theta,1),polar(heading,1),2.7));
       const b=add(p,out,length*.30),c=add(end,polar(heading,-length*.30));
       const q=spine(p,b,c,end,32,r0,2.0,sp.habit);
       if(q.some(p=>!allowed(p,plan,9))||plan.spatial.crossesWood(q))continue;
       const id='cluster-axis-'+arcs.length;
       const arc={id,points:q,width,owner:depth===1?id:host.owner,parent:host.id,idx,depth};
       arcs.push(arc);plan.spatial.addWood(q,width,arc.owner);plan.sockets.push([host.id,idx,M.distance(p,q[0])]);
       return arc;
     }
     return null;
   }
   armIndices.forEach((idx,i)=>{
     const side=polarity*(i%2?-1:1),span=(oak?210:192)*(1-.22*i/2)*r.between(.90,1.10);
     const rr=M.rng(M.childSeed(seed,94701+i*37)),a=child(arcs[0],idx,side,span,anchorWidth*(.42-.055*i),1,1.13,rr);
     if(!a)return;
     if(fol>.30)child(a,18,-side,span*.62,a.width*.48,2,.83,rr);
     if(fol>.50)child(a,21,side,span*.55,a.width*.38,2,.88,rr);
   });
   // All woody paths are reserved before any blade is proposed. Accents
   // reserve a few independent nodes first, leaving readable negative space.
   let timber='',leaves='',organs='';
   for(const a of arcs){
     const rr=M.rng(M.childSeed(seed,95801+arcs.indexOf(a)*73));
     timber+=stemInk(a.points,a.width,wood,pal,rr,s,a.depth===0,sp);
     plan.activeStem=a.id;plan.activeShoot=a.owner;
     if(a.depth===1&&(season!=='winter'||!oak)){
       const pt=a.points[23];
       organs+=accentOrgan(sp,pt,angle(pt.tng)+1.32,season,pal,rr,oak?22:19,plan,s);
     }
   }
   // Fill each terminal before its supporting twig; the older axis can
   // take fewer blades, but bare terminal rods should not be the first result.
   for(const a of [...arcs].sort((a,b)=>b.depth-a.depth)){
     const rr=M.rng(M.childSeed(seed,97501+arcs.indexOf(a)*113));
     plan.activeStem=a.id;plan.activeShoot=a.owner;
     const list=a.depth===0?[{i:85,f:.76},{i:94,f:.84},{i:100,f:.85}]:
       a.depth===1?[{i:13,f:.70},{i:19,f:1},{i:24,f:1.04},{i:29,f:.93},{i:32,f:.78}]:
       [{i:16,f:.60},{i:25,f:.77},{i:32,f:.80}];
     const side0=rr.sign();
     for(let j=0;j<list.length;j++){
       if(fol<.36&&j===0&&a.depth)continue;
       const {i,f}=list[j],p=a.points[i],terminal=i===a.points.length-1,
         side=side0*(j%2?-1:1),dir=angle(p.tng)+(terminal?side*.20:side*rr.between(.58,1.08)),
         size=(oak?111:91)*f*(.76+.37*fol)*(season==='spring'?.83:1)*rr.between(.90,1.08);
       const leaf=petioleLeaf(p,dir,size,sp,season,pal,rr,plan,{...s,_directNode:true},i/(a.points.length-1));
       leaves+=leaf.replace('<g class="growth-leaf"','<g class="growth-leaf" data-cluster="'+a.owner+'" data-axis="'+a.id+'" data-node="'+i+'"');
     }
   }
   const art=leaves.replace(/<!--blade(\d+)-->([\s\S]*?)<!--endblade-->/g,(_,i,blade)=>{
     const b=plan.blades[i];
     return plan.accents.some(z=>M.distance(b.center,z.p)<z.halo+b.footprint*.79)?'':blade;
   });
   plan.emittedFoliage={count:(art.match(/data-specimen=/g)||[]).length,footprintArea:plan.blades.reduce((a,b)=>a+b.footprint*b.footprint,0),directNodes:0};
   M.sockets=plan.sockets; M.diagnostics={study:true,arcs:arcs.map(a=>({id:a.id,owner:a.owner,parent:a.parent,idx:a.idx,depth:a.depth,width:a.width,points:a.points.map(p=>[p.x,p.y])})),blades:plan.emittedFoliage.count};
   return '<g id="botanical-plants" data-art-direction="clustered-study"><g class="growth-plant" data-plant="'+sp.name+'"><g class="growth-primary" data-growpath="'+M.strokePath(axis)+'">'+timber+'</g><g class="growth-secondary">'+art+organs+'</g></g></g>';
 }
 M.botanical=(plan,s,r)=>{
   if(s._clusterStudy)return clusteredStudy(plan,s);
   plan.heads=[];plan.sockets=[];plan.transform='';
   const pal=s.pal,season=s.season||'summer',fol=s.foliage/100;
   const sections=[],lateNodes=[];
   plan.blades=[];
   plan.spatial=M.makeSpatialField?M.makeSpatialField():null;
   const stems=plan.stems;
   // Mixed means a coherent folio, not a lottery of unrelated silhouettes.
   // Families retain variation through leaf shape, seasonal organs and seed.
   const illustratedFamilies=[
     ['dogrose','hawthorn'],['bramble','dogrose'],['dogrose','hazel'],
     ['honeysuckle','ivy'],['honeysuckle','dogrose'],['bramble','ivy'],
     ['holly','ivy'],['hazel','hawthorn'],['oak','hazel']
   ];
   const seedProfile=plan.architectureSpecies || r.choose(['dogrose','hawthorn','hazel','ivy','holly']);
   const folio=illustratedFamilies.find(f=>f.includes(seedProfile)) || r.choose(illustratedFamilies);
   const branchStudy=s.branchConformStudy===true&&!s.drawnPaths?.length&&s.species!=='fern'&&s.species!=='random'&&s.species!=='hybrid'&&!s._clusterStudy&&s.conform>0;
   const prepared=[];
   if(branchStudy)for(let k=0;k<stems.length;k++){
     r=M.rng(M.childSeed(s.seed,301+k));
     const stem=stems[k],sp=(s.species==='random'
       ? M.chooseSpecies(k===0?seedProfile:folio[k%folio.length],r)
       : stemSpecies(s,r,k));
     const motion=(.84)*r.between(6,13);
     plan.activeStem='stem-'+stem.id;
     const points=stem.rest=wavy(stem.naturalPoints,r,motion*.48,sp.habit);
     if(k){
       const parent=stems[0],path=parent.rest;
       if(stem.role==='lateral'||M.distance(points[0],path[0])<16){
         let idx=0;
         if(stem.role==='lateral')for(let j=1;j<=96;j++)if(M.distance(points[0],path[j])<M.distance(points[0],path[idx]))idx=j;
         if(idx<5)idx=0;
         const dx=path[idx].x-points[0].x,dy=path[idx].y-points[0].y;
         points.forEach((p,j)=>{p.x+=dx*(1-j/100)**2;p.y+=dy*(1-j/100)**2});
         if(idx||plan.structure!=='gothic-radial'){stem.parent=parent;stem.socket=idx}
       }
     }
     frames(points);
     stem.drawnPoints=project(stem,plan,s);
     if(stem.parent)plan.sockets.push([k,stem.socket,M.distance(stem.drawnPoints[0],stem.parent.drawnPoints[stem.socket])]);
     const emphasis=stem.emphasis||1;
     const base=stem.width*(sp.leaf==="oak"?.70:k===0?.98:.80)*emphasis*(sp.habit==='heavy'?1.09:sp.habit==='climbing'?.66:sp.habit==='twining'?.67:sp.habit==='arching'?.82:1.0);
     plan.spatial?.addCrossWood(stem.drawnPoints,base);
     prepared.push({stem,sp,r,points});
   }
   for(let k=0;k<stems.length;k++){
     let stem,sp,points;
     if(branchStudy){({stem,sp,r,points}=prepared[k]);plan.activeStem='stem-'+stem.id;}
     else{
     r=M.rng(M.childSeed(s.seed,301+k));
     stem=stems[k];sp=(s.species==='random'
       ? M.chooseSpecies(k===0?seedProfile:folio[k%folio.length],r)
       : stemSpecies(s,r,k));
     const motion=(.84)*r.between(6,13);
     plan.activeStem='stem-'+stem.id;
     points=stem.rest=wavy(stem.naturalPoints,r,motion*.48,sp.habit);
     if(k){
       const parent=stems[0],path=parent.rest;
       if(stem.role==='lateral'||M.distance(points[0],path[0])<16){
         let idx=0;
         if(stem.role==='lateral')for(let j=1;j<=96;j++)if(M.distance(points[0],path[j])<M.distance(points[0],path[idx]))idx=j;
         if(idx<5)idx=0;
         const dx=path[idx].x-points[0].x,dy=path[idx].y-points[0].y;
         points.forEach((p,j)=>{p.x+=dx*(1-j/100)**2;p.y+=dy*(1-j/100)**2});
         if(idx||plan.structure!=='gothic-radial'){stem.parent=parent;stem.socket=idx}
       }
     }
     frames(points);
     stem.drawnPoints=project(stem,plan,s);
     if(stem.parent)plan.sockets.push([k,stem.socket,M.distance(stem.drawnPoints[0],stem.parent.drawnPoints[stem.socket])]);
     }
     if(sp.habit==='fronds'){
       // Resolve every frond axis first, then clear against actual posed
       // neighbors, including those later in painter order. Retain each
       // stem's own seeded RNG and the original whole-frond draw order.
       const fernR=r,fernAxis=stem.drawnPoints,fernStemKey=plan.activeStem;
       sections.push(()=>{
         plan.activeStem=fernStemKey;plan.transform='';
         const fern=fernStem(fernAxis,sp,season,pal,fernR,plan,s);
         return `<g class="growth-plant" data-trunk="${sp.name}" data-plant="${sp.name}"><g class="growth-primary" data-grow-width="10" data-growpath="${M.strokePath(fernAxis)}">${fern.wood}</g><g class="growth-secondary">${fern.foliage}</g></g>`;
       });
       continue;
     }
     // Lower stem mass: the earlier heavy brown ribbons overwhelmed the leaf plates.
     const emphasis=stem.emphasis||1;
     const base=stem.width*(sp.leaf==="oak"?.70:k===0?.98:.80)*emphasis*(sp.habit==='heavy'?1.09:sp.habit==='climbing'?.66:sp.habit==='twining'?.67:sp.habit==='arching'?.82:1.0);
     const wood=M.wood(sp,pal,'mature',r);
     plan.spatial?.addWood?.(points,base,plan.activeStem,!branchStudy);
     let woodArt=stemInk(stem.drawnPoints,base,wood,pal,M.rng(M.childSeed(s.seed,k+520)),s,true,sp);
     if(k===0&&stems.length>1&&plan.structure!=='gothic-radial'&&
        stems.slice(1).some(t=>M.distance(t.naturalPoints[0],points[0])<16)){
       const root=stem.drawnPoints[0],collar=Math.max(3.5,base*.82);
       const origin=P(root.x-7,root.y+45);
       const trunk=M.wave(origin,P(root.x-1,root.y+30),P(root.x+3,root.y+14),root,24);
       woodArt=stemInk(trunk,collar*1.45,wood,pal,M.rng(M.childSeed(s.seed,81)),s,true,sp)+
         M.path(M.strokePath(trunk),wood,collar*.73)+woodArt;
     }
     let growth='';
     let count=clamp(Math.round((stem.major?6.4:4.1)*sp.frequency*(.48+fol*.84)*(sp.shootDensity||1)*emphasis),2,11);

     // Slightly irregular spacing instead of evenly-spaced identical twigs.
     const lowerBias=sp.habit==='heavy'||sp.leaf==='oak'||sp.leaf==='hazel';
     const positions=Array.from({length:count},(_,i)=>{
       const raw=.09+(i+.35)*.80/count+r.between(-.017,.017);
       const t=clamp(raw,.06,.92);
       return lowerBias ? Math.pow(t,.90) : t;
     });
     // Review-only, opt-in: natural axes reference (not copied illustrations).
     // Otto Wilhelm Thomé, Flora von Deutschland (1885), public domain:
     // https://commons.wikimedia.org/wiki/File:Illustration_Quercus_robur0.jpg
     // https://commons.wikimedia.org/wiki/File:Illustration_Ilex_aquifolium0.jpg
     // https://www.ucc.ie/en/tree-explorers/trees/a-z/quercusrobur/
     // https://ign.ku.dk/arboretum-hoersholm/plant_descriptions/december_ilex_aquifolium/
     // Thomé 1885, Quercus robur and Ilex aquifolium plates: leaf-bearing
     // current-year axes have direct alternate leaf sockets, not only
     // branches carrying isolated leaves. Oak's distal internodes shorten;
     // holly's mature leaves are broad and alternate. Keep the original
     // axis, original lateral sockets, keep the same spatial guard and use
     // an independent seed for new node decisions. No invented contour.
     function directGrowth(){
       if(s.species!==sp.leaf||!['oak','holly'].includes(sp.leaf)||(season==='winter'&&!sp.evergreen))return;
       if(s.leafForm!=='traced-growth'&&!s._lateDirect)return;
       const nr=M.rng(M.childSeed(s.seed,19293+k*73));
       const oak=sp.leaf==='oak',nodes=oak?[36,55,68,80,87,94,98]:[26,38,51,64,77,88,97];
       const limit=Math.max(2,Math.round(nodes.length*(.38+.62*fol)));
       for(let h=0;h<nodes.length;h++){
         if(h!==nodes.length-1&&Math.floor((h+1)*limit/nodes.length)===Math.floor(h*limit/nodes.length))continue;
         const idx=clamp(nodes[h]+nr.int(-1,1),20,99),side=(h%2?-1:1)*(k%2?-1:1);
         onAxis(idx,p=>{
           const a=angle(p.tng)+side*nr.between(.68,1.25);
           const size=nr.between(oak?48:54,oak?64:70)*(season==='spring'?.86:1)*(1-.30*idx/100);
           const leaf=petioleLeaf(p,a,size,sp,season,pal,nr,plan,{...s,_directNode:true},idx/100);
           return leaf.replace('<g class="growth-leaf"','<g class="growth-leaf" data-direct-node="'+idx+'" data-node-species="'+sp.leaf+'"');
         });
       }
     }
     if(!s._lateDirect)directGrowth();
     for(let i=0;i<count;i++){
       r=M.rng(M.childSeed(s.seed,6000+100*k+i));
       const t=positions[i],idx=Math.round(t*100),p=points[idx];
       const side=((i%2===0?stem.side:-stem.side)||1)*(r.chance(.12)?-1:1);
       const habitShoot=sp.habit==='heavy'?.88:sp.habit==='angular'?.89:sp.habit==='twining'?1.04:1;
       const length=(stem.profile?1-.29*s.conform/100:1)*r.between(stem.major?67:47,stem.major?125:96)*habitShoot*sp.scale*(sp.shootScale||1)*(1-.20*t)*(1+.04*(emphasis-1));
       const identity=s.species==='hybrid'?M.chooseSpecies(r.choose(['holly','ivy','dogrose','hazel','oak','acanthus']),r):sp;
       // Start each lateral well inside the parent silhouette; no floating joins.
       const launch=p;
       s._branchT=t;
       plan.branchPose=branchStudy?poseMap(p,stem.drawnPoints[idx],true):null;
       plan.transform=plan.branchPose?plan.branchPose.svg:carry(p,stem.drawnPoints[idx]);
       const branch=shoot(launch,p.tng,side,length,identity,season,pal,r,plan,s);
       if(branch){
         growth+='<g transform="'+plan.transform+'">'+branch+'</g>';
         plan.sockets.push([k,idx,M.distance(launch,points[idx])]);
       }
       plan.transform='';plan.branchPose=null;
     }
     function onAxis(i,make){
       const p=points[i],move=branchStudy?poseMap(p,stem.drawnPoints[i],true):null,pose=move?move.svg:carry(p,stem.drawnPoints[i]);
       plan.activeLeafPose=s.naturalGrowthStudy===true?move:null;
       plan.transform=pose;
       growth+='<g transform="'+pose+'">'+make(p)+'</g>';
       plan.transform='';plan.activeLeafPose=null;
     }
     const vine=['twining','climbing'].includes(sp.habit);
     if(!vine||sp.evergreen||season!=='winter'){
       (vine?[29,48,69]:[8,17]).forEach((j,h)=>onAxis(j,p=>{
         const side=h%2?-1:1;
         return petioleLeaf(p,angle(p.tng)+side*r.between(.79,1.18),r.between(20,34)*sp.scale,sp,season,pal,r,plan,s,j/100);
       }));
     }
     onAxis(100,p=>accentOrgan(sp,p,angle(p.tng),season,pal,r,r.between(18,25),plan,s));
     // Private terminal current-year shoot study: actual same axis nodes, never
     // add a decorative disconnected tip. Preserve winter dormancy and leaf
     // silhouettes. Thomé 1885 Corylus/Hawthorn illustrated distal leaf sockets.
     if(branchStudy&&s.terminalStudy===true&&s.naturalGrowthStudy!==true&&['hazel','hawthorn','holly','oak','ivy'].includes(sp.leaf)&&
        (season==='spring'||season==='summer'||(sp.evergreen&&season==='autumn'))){
       const tipR=M.rng(M.childSeed(s.seed,0x781e+k*113));
       const tipStart=tipR.int(90,93), tipSide=stem.side||1,stemKey=plan.activeStem,slot=lateNodes.length;
       // Admit new distal leaves only after every original organ has reserved
       // its space. Existing branches, leaf RNG sequence and location remain.
       lateNodes.push(()=>{
         plan.activeStem=stemKey;plan.transform='';growth='';
         for(const [h,idx] of [tipStart,tipStart+5].entries()){
           onAxis(idx,p=>petioleLeaf(p,angle(p.tng)+(h?-tipSide:tipSide)*tipR.between(.65,1.05),
             tipR.between(19,27)*sp.scale,sp,season,pal,tipR,plan,{...s,_directNode:true},idx/100)
             .replace('<g class="growth-leaf"','<g class="growth-leaf" data-terminal-node="'+idx+'"'));
         }
         return growth;
       });
       growth+='<!--late-direct-'+slot+'-->';
     }
     if(branchStudy&&s.naturalGrowthStudy===true&&['hazel','hawthorn','holly','oak','ivy','honeysuckle'].includes(sp.leaf)&&
        (season==='spring'||season==='summer'||(sp.evergreen&&season==='autumn'))){
       // Species-specific insertion on the original current-year axes. Oak
       // foliage clusters distally, holly/hazel have alternate nodes, ivy
       // attaches alternating blades along the climbing shoot, honeysuckle
       // uses opposite leaf pairs. Do not invent a decorative branching grid.
       const schedules={
         oak:[57,72,83,90,96],holly:[37,53,68,81,92,98],hazel:[33,47,61,73,84,94],
         hawthorn:[45,63,77,88,96],ivy:[22,36,49,63,76,89,97],honeysuckle:[34,55,73,91]
       };
       const nodes=schedules[sp.leaf],nr=M.rng(M.childSeed(s.seed,0x6b914+k*101)),stemKey=plan.activeStem,slot=lateNodes.length;
       // All original nodes already reserve their space; do not relocate or
       // clip them. Add only when the posed wood and foliage guard allows.
       lateNodes.push(()=>{
         plan.activeStem=stemKey;plan.transform='';growth='';
         const baseSide=stem.side||1;
         for(let j=0;j<nodes.length;j++){
           const idx=clamp(nodes[j]+nr.int(-1,1),20,99),side=(j%2?-1:1)*baseSide;
           const sides=sp.leaf==='honeysuckle'?[side,-side]:[side];
           for(const q of sides){
             onAxis(idx,p=>{
               const size=nr.between(sp.leaf==='ivy'?23:22,sp.leaf==='hazel'?34:31)*sp.scale*(idx>86?.9:1);
               return petioleLeaf(p,angle(p.tng)+q*nr.between(.69,1.18),size,sp,season,pal,nr,plan,
                 {...s,_directNode:true,_naturalNode:true},idx/100)
                 .replace('<g class="growth-leaf"','<g class="growth-leaf" data-natural-node="'+idx+'"');
             });
           }
         }
         return growth;
       });
       growth+='<!--late-direct-'+slot+'-->';
     }
     if(s._lateDirect){
       // Let every original leaf, shoot and reproductive organ reserve its
       // space first. Add only real direct sockets that the same guard accepts.
       const stemKey=plan.activeStem,slot=lateNodes.length;
       lateNodes.push(()=>{
         plan.activeStem=stemKey;plan.transform='';growth='';
         directGrowth();return growth;
       });
       growth+='<!--late-direct-'+slot+'-->';
     }
     const axis=M.strokePath(stem.drawnPoints);
     const origin=stem.drawnPoints[0];
     sections.push(`<g class="growth-plant" data-trunk="${sp.name}" data-plant="${sp.name}">`+
       `<g transform="translate(${V(origin)})"><g class="stem-sway" style="--stem-delay:${n(-r.between(0,14))}s;--stem-duration:${n(r.between(18,28))}s;--stem-angle-a:${n(r.between(.09,.18))}deg;--stem-angle-b:${n(r.between(.16,.28))}deg;--stem-drift:${n(r.between(.08,.22))}px">`+
       `<g transform="translate(${n(-origin.x)} ${n(-origin.y)})">`+
       `<g class="growth-primary" data-grow-width="${n(Math.max(8,base*2.7))}" data-growpath="${axis}">${woodArt}</g>`+
       `<g class="growth-secondary">${growth}</g></g></g></g></g>`);
   }
   // Whole-plant painter's order: one branch and its leaves are composed as a
   // unit, rather than putting *every* woody stem behind *every* leaf.
   plan.fernAxes=stems.map(stem=>stem.drawnPoints);
   let assembled=sections.map(section=>typeof section==='function'?section():section).join('');
   if(s._lateDirect||s.terminalStudy||s.naturalGrowthStudy)assembled=assembled.replace(/<!--late-direct-(\d+)-->/g,(_,i)=>lateNodes[i]());
   const zones=plan.accents||[];
   let removed=0;
   const emitted={count:0,footprintArea:0,directNodes:0};
   const art=assembled.replace(/<!--blade(\d+)-->([\s\S]*?)<!--endblade-->/g,(_,i,blade)=>{
     const b=plan.blades[i];
     if(zones.some(z=>M.distance(b.center,z.p)<z.halo+b.footprint*.79)){removed++;return '';}
     emitted.count++;
     emitted.footprintArea+=b.footprint*b.footprint;
     if(blade.includes('data-direct-node='))emitted.directNodes++;
     return blade;
   });
   plan.emittedFoliage=emitted;
   M.sockets=plan.sockets;M.diagnostics={zones:zones.length,removed,blades:plan.blades.length-removed};
   return `<g id="botanical-plants">${art}</g>`;
 };
})(window.MS);


// future-plate

/* R4: registration and abrading are functions of the growth axes.
   No shields, free stars, circles, glyphs or synthetic scan lines. */
window.MS=window.MS||{};
((M)=>{
  'use strict';
  M.futurePlate=(s,plan)=>{
    const f=M.clamp(Number(s.finishLevel||0)/100,0,1);
    if(f<.12)return {defs:'',under:'',over:''};
    const r=M.rng(M.childSeed(Number(s.seed)>>>0||1,0x7f10a33));
    const stems=(plan.stems||[]).map(st=>st.drawnPoints||[]).filter(q=>q.length>=50);
    const pal=s.pal;let under='',over='';
    // Fine off-register impressions are explicitly tied to a segment of the real stem.
    for(const points of stems){
      const count=Math.floor(f*r.between(3,8));
      for(let j=0;j<count;j++){
        const i=r.int(8,points.length-13),end=Math.min(points.length-2,i+r.int(2,6));
        const first=points[i],second=points[end],t=first.tng||{x:0,y:-1};
        const normal={x:-t.y,y:t.x},drift=r.between(.7,2.1)*(r.chance(.5)?-1:1);
        const a={x:first.x+normal.x*drift,y:first.y+normal.y*drift};
        const b={x:second.x+normal.x*drift,y:second.y+normal.y*drift};
        const c=r.chance(.8)?M.mix(pal.vermillion,pal.ink,.32):M.mix(pal.lapis,pal.ink,.40);
        under+=M.path(`M${M.vec(a.x,a.y)}Q${M.vec((a.x+b.x)/2,(a.y+b.y)/2)} ${M.vec(b.x,b.y)}`,
          c,r.between(.35,1.2),`opacity="${M.n(r.between(.14,.32)*f)}"`);
      }
    }
    return {defs:'',under:`<g id="plant-registration-impression" pointer-events="none">${under}</g>`,over};
  };
})(window.MS);

// render

/* Botanical-only layer compositor.
   Letters, ivy grids, and detached knot compartments are intentionally removed. */
window.MS=window.MS||{};
((M)=>{
 'use strict';
 const N=M.n;
 function attachedPenwork(plan,s,r){
   if(s.detail<18||!plan.stems.length)return '';
   const pal=s.pal,amount=Math.round(s.detail/31),parts=[];
   for(let i=0;i<Math.min(amount,4);i++){
     const stem=plan.stems[i%plan.stems.length],t=r.between(.26,.77),point=stem.drawnPoints?.[Math.round(t*100)],base=point||M.bezier(stem.a,stem.b,stem.c,stem.d,t),tan=point?.tng||M.tangent(stem.a,stem.b,stem.c,stem.d,t);
     const side=i%2?-1:1,normal=M.normal(tan),reach=r.between(7,14),lead={x:base.x+normal.x*side*3.6,y:base.y+normal.y*side*3.6};
     const c1={x:lead.x+normal.x*side*reach*.58+tan.x*reach*.24,y:lead.y+normal.y*side*reach*.58+tan.y*reach*.24};
     const tip={x:lead.x+normal.x*side*reach+tan.x*reach*.10,y:lead.y+normal.y*side*reach+tan.y*reach*.10};
     const back={x:tip.x-tan.x*reach*.22+normal.x*side*reach*.16,y:tip.y-tan.y*reach*.22+normal.y*side*reach*.16};
     const color=r.choose([pal.vermillion,pal.ochre,pal.green]);
     let d=`M${M.vec(base.x,base.y)}Q${M.vec(c1.x,c1.y)} ${M.vec(tip.x,tip.y)}`;
     d+=`Q${M.vec(back.x,back.y)} ${M.vec(lead.x,lead.y)}`;
     parts.push(M.path(d,color,r.between(.52,.92),`opacity="${N(r.between(.24,.46))}"`));
     if(r.chance(.55)){
       const side2=-side,tip2={x:lead.x+normal.x*side2*reach*.74+tan.x*reach*.08,y:lead.y+normal.y*side2*reach*.74+tan.y*reach*.08};
       const c2={x:lead.x+normal.x*side2*reach*.44+tan.x*reach*.16,y:lead.y+normal.y*side2*reach*.44+tan.y*reach*.16};
       parts.push(M.path(`M${M.vec(base.x,base.y)}Q${M.vec(c2.x,c2.y)} ${M.vec(tip2.x,tip2.y)}`,
         M.mix(color,pal.ink,.16),r.between(.42,.72),`opacity="${N(r.between(.18,.34))}"`));
     }
   }
   return `<g>${parts.join('')}</g>`;
 }
 function renderOnce(settings){
   M.foldId=0; M.bloom=(settings.bloom??65)/100; M.curl=((settings.curl??50)-50)/50;
   const s={...settings,pal:M.palette(settings.palette)},root=Number(s.seed)>>>0||1;
   const plan=M.plan(s,M.rng(M.childSeed(root,0xaced0081)));
   M.lastConstruction=plan.construction;
   const pigmentR=M.rng(M.childSeed(root,17)),finishR=M.rng(M.childSeed(root,29));
   let body='';
   const drawR=M.rng(M.childSeed(root,43));
   body+=M.botanical(plan,s,drawR);
   if((Number(s.ornament||0)>18 || Number(s.detail||0)>62) && plan.stems?.length){
     body+='<g opacity="'+s.ornament/100+'">'+attachedPenwork(plan,s,M.rng(M.childSeed(root,61)))+'</g>';
   }
   M.lastGrowthPaths=plan.stems.filter(v=>v.drawnPoints?.length).map(v=>v.drawnPoints.map(p=>({x:p.x,y:p.y})));
   // Small-details control now affects plant veins, leaflets, bark and organs;
   // it no longer scatters independent scrolls across the composition.
   const plate={defs:'',under:'',over:''};
   const defs=M.pigmentDefs(s,pigmentR)+M.finishDefs(s,finishR)+plate.defs;
   const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${M.W} ${M.H}" width="${M.W}" height="${M.H}" role="img" aria-label="Generated botanical ornament"><defs>${defs}</defs>${plate.under}<g id="artwork-layers">${body}${plate.over}<g id="foreground-organs">${plan.heads.join('')}</g></g></svg>`;
   return {svg,foliage:plan.emittedFoliage};
 }
 M.render=(settings)=>{
   if(settings.leafForm==='traced-clusters'){
     if(!['oak','holly'].includes(settings.species)||(settings.species==='oak'&&settings.season==='winter'))
       return renderOnce({...settings,leafForm:'traced'}).svg;
     // A single-spine illustration cannot honor multi-stem/radial layouts.
     // Do not claim it does: unsupported requests retain the prior guarded
     // natural mode, including its exact baseline fallback.
     if(!['single','random'].includes(settings.pattern)||!['random','ogee','gothic-pointed'].includes(settings.geometry)||settings.conform>70)
       return M.render({...settings,leafForm:'traced-growth'});
     return renderOnce({...settings,leafForm:'traced-growth',_clusterStudy:true}).svg;
   }
   if(settings.leafForm!=='traced-growth'||!['oak','holly'].includes(settings.species)||
      (settings.species==='oak'&&settings.season==='winter'))return renderOnce(settings).svg;
   // Compare final emitted foliage, not attempted nodes: late reproductive
   // exclusion can remove leaves. Footprint area is a conservative spatial
   // coverage proxy, not measured painted pixels. Preserve count as well.
   const traced={...settings,leafForm:'traced'};
   const reference=renderOnce(traced).foliage,trial=renderOnce(settings);
   const actual=trial.foliage;
   if(actual.directNodes>0&&actual.count>=reference.count&&
      actual.footprintArea>=reference.footprintArea)return trial.svg;
   // Preserve the same baseline-first route for oak where an early
   // natural canopy cannot fit; this adds only accepted direct sockets.
   if(['oak','holly'].includes(settings.species)){
     const added=renderOnce({...traced,_lateDirect:true}),extra=added.foliage;
     if(extra.directNodes>0&&extra.count>=reference.count&&
        extra.footprintArea>=reference.footprintArea)return added.svg;
   }
   // Rerender the unchanged traced mode so SVG, IDs, axes, sockets and
   // diagnostics all belong to exactly the same returned composition.
   return renderOnce(traced).svg;
 };
})(window.MS);


  return window.MS;
}
