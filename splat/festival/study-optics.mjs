/* Source-bound adaptation of engine/passage-art.js nightPrint and atlasSculpture.
 * Uses existing projected source support, never a generated shape, audio or temporal history.
 * Bayer, ordered eight-cell rank transfer, five-by-seven glyph rows and the
 * pigment/thread/glyph material stages are adapted from those original Splat studies.
 * Matter Atlas cross-thread cells are adapted analytically; original Jersey passes remain separate.
 */
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},pulse=(a,b,c,d,x)=>smooth(a,b,x)*(1-smooth(c,d,x)),lum=(a,k)=>(.2126*a[k]+.7152*a[k+1]+.0722*a[k+2])/255,mix=(a,b,t)=>Math.round(a+(b-a)*t);
const palettes=Object.freeze({
 cyan:['0b1424','183969','2a7995','8bc5bf','e4c68f','faf2d8'],
 oxide:['201321','652235','a13e41','d27c4b','edb875','fff0cc'],
 lichen:['142822','2d5343','779857','b9bd61','d4a56d','f5e6b6'],
 acid:['1b1335','42317a','346a9b','b0ba32','e0e359','fff4cb'],
 plum:['201527','4d2549','9a4b69','e37674','e5c098','f9e7d0'],
 cobalt:['101a26','23466d','337fb1','81adcb','e3d5a4','f4f0dd']
});
// axis, palette, phase offset, strength: print, sort, glyph, thread, register.
// Each object has its own non-identical plan. Families have distinct palettes and time order.
const entries={
 panel:['textile','h','oxide',.06,.72,.40,.32,.82,.30],telegraph:['signal','v','acid',-.08,.87,.85,.68,.10,.50],
 orchid:['organic','v','lichen',.03,.80,.52,.28,.54,.68],chair:['structure','h','cobalt',-.05,.78,.74,.57,.14,.55],
 vase:['ceramic','h','plum',.09,.93,.65,.25,.30,.72],shell:['organic','v','acid',-.03,.86,.70,.38,.47,.65],
 coral:['organic','h','plum',.08,.90,.56,.35,.48,.80],fossil:['print','v','lichen',-.10,.97,.68,.58,.22,.50],
 refrigerator:['signal','v','cobalt',.04,.83,.91,.62,.10,.67],mansion:['structure','h','oxide',.12,.92,.82,.55,.12,.60],
 berlin:['structure','h','cyan',-.12,.84,.88,.60,.18,.65],headlamp:['signal','v','oxide',.10,.88,.90,.64,.20,.63],
 church:['structure','v','cobalt',.02,.80,.64,.68,.18,.35],jar:['ceramic','h','lichen',-.07,.90,.70,.32,.43,.72],
 interior:['structure','h','cyan',.11,.84,.72,.61,.18,.45],hammer:['signal','v','plum',-.03,.89,.87,.67,.13,.64],
 wall:['print','h','plum',.04,.98,.81,.73,.10,.56],stump:['organic','h','lichen',-.09,.81,.59,.36,.42,.75],
 tower:['structure','v','cyan',.08,.86,.78,.59,.15,.52],coat:['textile','h','oxide',-.04,.70,.50,.36,.72,.48]
};
export const studyProfiles=Object.freeze(Object.fromEntries(Object.entries(entries).map(([name,a])=>[name,Object.freeze({family:a[0],axis:a[1],palette:a[2],offset:a[3],print:a[4],sort:a[5],glyph:a[6],thread:a[7],register:a[8]})])));
const glyphRows=[0,0,0,0,0,0,0,0,0,0,0,0,4,0,0,0,4,0,0,4,0,4,4,31,4,4,0,0,17,10,4,10,17,0,10,31,10,10,31,10,0,14,17,23,21,23,16,14,31,31,31,31,31,31,31];
const bayer=(x,y)=>{x=x&3;y=y&3;const a=((x^y)&1)*2+(y&1),b=(((x>>1)^(y>>1))&1)*2+((y>>1)&1);return (4*a+b+.5)/16};
export function studyPlan(name,t,materialPlan){const p=studyProfiles[name];if(!p||!Number.isFinite(t))throw Error('Invalid study profile/time');
 if(t<=0||t>=26||materialPlan?.studyOptics===false)return {print:0,sort:0,glyph:0,thread:0,register:0};
 const phase=t/26,global=pulse(0,.12,.86,1,phase),v=clamp(phase+p.offset+(materialPlan?.studyTreatment?.phase||0)),pressure=clamp(Number(materialPlan?.pressure)||0),boost=.82+.18*pressure;
 let stages;
 if(p.family==='textile')stages=[pulse(.03,.20,.54,.72,v),pulse(.47,.61,.76,.91,v),pulse(.67,.76,.88,.98,v),pulse(.16,.34,.62,.84,v),pulse(.29,.49,.77,.92,v)];
 else if(p.family==='organic')stages=[pulse(.08,.27,.63,.86,v),pulse(.20,.39,.60,.76,v),pulse(.65,.77,.90,.99,v),pulse(.30,.46,.65,.82,v),pulse(.22,.42,.76,.94,v)];
 else if(p.family==='signal')stages=[pulse(.17,.34,.75,.95,v),pulse(.05,.24,.56,.73,v),pulse(.47,.60,.83,.98,v),pulse(.62,.73,.84,.96,v),pulse(.14,.31,.64,.87,v)];
 else if(p.family==='ceramic')stages=[pulse(.03,.22,.60,.81,v),pulse(.37,.50,.73,.93,v),pulse(.61,.75,.90,.99,v),pulse(.24,.43,.57,.76,v),pulse(.21,.42,.74,.91,v)];
 else stages=[pulse(.10,.27,.72,.90,v),pulse(.17,.33,.57,.78,v),pulse(.42,.57,.80,.97,v),pulse(.63,.73,.84,.95,v),pulse(.25,.45,.65,.88,v)];
 const k=['print','sort','glyph','thread','register'];return Object.fromEntries(k.map((key,i)=>[key,clamp(p[key]*stages[i]*global*boost*(materialPlan?.studyTreatment?.weights?.[i]??1))]));
}
export function createStudyLayer(name){const p=studyProfiles[name];if(!p)throw Error('Unknown source study');const printToneGain={coral:2.30,refrigerator:2.0,telegraph:1.80,chair:1.50}[name]||1.35;
 const inks=Object.fromEntries(Object.entries(palettes).map(([key,yarns])=>[key,yarns.map(h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)))]));let W=0,H=0,mask=null,axisBuf=new Int32Array(8),tones=new Float32Array(8);
 function apply(base,raw,t,plan,bg=undefined){
  const q=studyPlan(name,t,plan),w=base.width,h=base.height,chosen=plan?.studyTreatment,rgb=inks[chosen?.palette]||inks[p.palette],orientation=chosen?.flip?(p.axis==='h'?'v':'h'):p.axis;if(w!==raw.width||h!==raw.height)throw Error('Mismatched study source');
  if(!Object.values(q).some(x=>x>.015))return base;
  if(W!==w||H!==h){W=w;H=h;mask=new Uint8Array(w*h);}
  const original=raw.data,current=base.data,output=new Uint8ClampedArray(current),N=w*h,opaque=bg!==undefined,word=opaque?new Uint32Array(original.buffer,original.byteOffset,N):null;
  let count=0;for(let i=0;i<N;i++){mask[i]=opaque?(word[i]!==bg?1:0):(original[i*4+3]>0?1:0);count+=mask[i];}
  if(!count)return base;
  // Night Print: exact eight-cell luminance rank exchange on contiguous, owned runs.
  // Never exchange the alpha or background, never read outside a valid source group.
  if(q.sort>.015){const rows=orientation==='h'?h:w,cols=orientation==='h'?w:h,at=(r,c)=>orientation==='h'?r*w+c:c*w+r;
   for(let r=0;r<rows;r++){let c=0;while(c<cols){while(c<cols&&!mask[at(r,c)])c++;let stop=c;while(stop<cols&&mask[at(r,stop)])stop++;for(let start=c;start+8<=stop;start+=8){
     let lo=1,hi=0;for(let j=0;j<8;j++){axisBuf[j]=at(r,start+j)*4;tones[j]=lum(original,axisBuf[j]);lo=Math.min(lo,tones[j]);hi=Math.max(hi,tones[j]);}
     let weight=q.sort*smooth(.025,.14,hi-lo);if(weight<.02)continue;
     for(let j=1;j<8;j++){let v=tones[j],idx=axisBuf[j],k=j;while(k>0&&tones[k-1]>v){tones[k]=tones[k-1];axisBuf[k]=axisBuf[k-1];k--;}tones[k]=v;axisBuf[k]=idx;}
     for(let j=0;j<8;j++){const k=at(r,start+j)*4,src=axisBuf[(r&3)===1?7-j:j];for(let a=0;a<3;a++)output[k+a]=mix(current[k+a],original[src+a],weight);}
    }c=Math.max(stop,c+1);}
   }
  }
  // Matter Atlas stage: source-tone two-pass pigment, dither and actual
  // local plate registration. A moving coherent front traverses existing support.
  const unit=Math.max(1,Math.round(Math.min(w,h)/250)),gp=Math.max(6,Math.round(Math.min(w,h)*.024*(chosen?.gauge||1))),axis=orientation==='h',front=.10+.80*smooth(.10,.84,t/26),offset=1+Math.floor(5*q.register);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=y*w+x,k=i*4;if(!mask[i])continue;let L=lum(original,k),sourceChroma=Math.max(original[k],original[k+1],original[k+2])-Math.min(original[k],original[k+1],original[k+2]),protect=name==='coat'?.82*smooth(48,135,sourceChroma):0;
   const local=axis?x/w:y/h,gate=.40+.60*(1-smooth(.035,.30,Math.abs(local-front))),wave=Math.floor((axis?y:x)/(gp+2))%5===0?1:.55;
   if(q.register>.02){const xx=x+(axis?offset:0),yy=y+(axis?0:offset);if(xx<w&&yy<h){let valid=true;for(let j=1;j<=offset;j++){if(!mask[(y+(axis?0:j))*w+x+(axis?j:0)]){valid=false;break;}}if(valid){const n=(yy*w+xx)*4;output[k]=mix(output[k],original[n],q.register*.70*gate);output[k+2]=mix(output[k+2],original[n+2],q.register*.48*wave);}}}
   if(q.print>.015){const tone=clamp((lum(output,k)-.018)*printToneGain),b=bayer(Math.floor(x/unit),Math.floor(y/unit)),r=clamp(Math.floor(Math.pow(tone,.82)*5+b),0,5),ink=rgb[r],mark=q.print*(1-protect)*(.48+.48*gate);
    for(let a=0;a<3;a++)output[k+a]=mix(output[k+a],ink[a],mark);
   }
   // Night 5x7 glyph shapes, larger/smaller according to profile and viewport.
   if(q.glyph>.02){const cx=Math.min(w-1,Math.floor(x/gp)*gp+Math.floor(gp/2)),cy=Math.min(h-1,Math.floor(y/gp)*gp+Math.floor(gp/2)),j=cy*w+cx;
    if(mask[j]){const gx=Math.floor((x%gp)*8/gp)-1,gy=Math.floor((y%gp)*8/gp),role=clamp(Math.floor(Math.pow(lum(original,j*4),.65)*7.99),0,7),bit=gx>=0&&gx<5&&gy<7?((glyphRows[role*7+gy]>>(4-gx))&1):0,col=rgb[bit?5:1],weight=q.glyph*(1-protect)*(.30+.55*gate);for(let a=0;a<3;a++)output[k+a]=mix(output[k+a],col[a],weight);}
   }
  }
  // Matter Atlas source-centered counted cross-thread: two real analytic
  // line segments from its authored cell treatment, not a generic overlay.
  // Original architectural Jersey remains intact in the base image.
  if(q.thread>.035&&p.thread>=.30){const pitch=Math.max(6,Math.round(Math.min(w,h)/54));
   for(let y=0;y<h;y+=pitch)for(let x=0;x<w;x+=pitch){const cx=Math.min(w-1,x+Math.floor(pitch/2)),cy=Math.min(h-1,y+Math.floor(pitch/2)),j=cy*w+cx;if(!mask[j])continue;const tone=lum(original,j*4),role=clamp(Math.floor(tone*6),0,5),ink=rgb[role],weight=q.thread*(.45+.40*tone);
    for(let yy=y;yy<Math.min(y+pitch,h);yy++)for(let xx=x;xx<Math.min(x+pitch,w);xx++){const i=yy*w+xx;if(!mask[i])continue;const fx=(xx-x+.5)/pitch-.5,fy=(yy-y+.5)/pitch-.5,d=Math.min(Math.abs(fx-fy),Math.abs(fx+fy));if(Math.max(Math.abs(fx),Math.abs(fy))>.42||d>.16)continue;const k=i*4,protect=name==='coat'?.8*smooth(48,135,Math.max(original[k],original[k+1],original[k+2])-Math.min(original[k],original[k+1],original[k+2])):0;for(let a=0;a<3;a++)output[k+a]=mix(output[k+a],ink[a],weight*(1-protect)*(1-smooth(.05,.16,d)));}
   }
  }
  // Explicit ownership proof: unowned pixels stay byte identical and all
  // source alphas are unchanged. The opaque ten keep their exact background.
  // output began as an exact copy; only the three RGB channels of mask-owned pixels were written.
  return new ImageData(output,w,h);
 }
 return {apply,dispose(){mask=null;W=H=0}};
}
