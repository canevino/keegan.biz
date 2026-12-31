// Source composition, not a second renderer/clock. Every colored mark is
// copied from the actual caller-rendered, source-identified frame.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},pulse=(a,b,c,d,x)=>smooth(a,b,x)*(1-smooth(c,d,x));
// layout, enlargement, lateral bias, vertical bias, variant offset, crop rhythm.
// Distinct profiles purposely use different spatial grammars rather than color alone.
const rows={
 panel:['macro',2.75,-.16,-.09,0,.24],telegraph:['register',1.44,.16,.02,2,.35],
 orchid:['contour',1.85,.20,-.13,1,.45],chair:['offset',1.35,-.21,.06,2,.21],
 vase:['macro',2.25,.12,.10,2,.41],shell:['contour',1.45,-.16,.09,0,.38],
 coral:['contour',1.95,.13,.02,2,.29],fossil:['macro',2.55,-.09,.13,1,.55],
 refrigerator:['register',1.36,-.08,.07,1,.31],mansion:['offset',1.45,.18,-.12,0,.36],
 berlin:['passage',1.70,-.12,.03,0,.25],headlamp:['register',1.55,.05,-.12,0,.46],
 church:['orbit',1.18,0,0,1,.12],jar:['offset',1.52,-.20,-.04,1,.45],
 interior:['passage',1.86,.12,-.07,2,.32],hammer:['register',1.26,.11,.12,1,.62],
 wall:['macro',2.82,.07,.05,0,.35],stump:['contour',1.62,-.12,.10,1,.53],
 tower:['passage',1.60,.09,.05,1,.42],coat:['macro',2.13,-.10,-.12,2,.28]
};
export const compositionProfiles=Object.freeze(Object.fromEntries(Object.entries(rows).map(([id,r])=>[id,Object.freeze({layout:r[0],zoom:r[1],x:r[2],y:r[3],variant:r[4],rhythm:r[5]})])));
function hash(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
export function compositionPlan(name,t,lease){const p=compositionProfiles[name];if(!p||!Number.isFinite(t))throw Error('Invalid source composition');if(t<=0||t>=26||lease?.studyComposition===false||name==='berlin'&&lease?.studyInterior===true)return {...p,e:0,turn:0,drift:0,variant:p.variant};
 const u=t/26,seed=hash(name+':'+(lease?.id??'review')),r=(seed%1000)/1000;/* weighted alternate composition, stable within one lease */
 const treatment=lease?.studyTreatment,variant=name==='church'?(p.variant+(r>.72?2:r>.38?1:0))%3:(treatment?.view??(p.variant+(r>.72?2:r>.38?1:0))%3);
 const e=pulse(.025,.25,.76,.975,u),turn=(variant===1?-1:1)*Math.sin(Math.PI*2*u),drift=Math.sin(Math.PI*2*u*p.rhythm+.20*Math.PI*variant);
 return {...p,zoom:p.zoom*(name==='church'?1:(treatment?.scale??1)),e,turn,drift,variant,pressure:clamp(Number(lease?.pressure)||0)};
}
const canvas=()=>document.createElement('canvas');
export function wrapStudyComposition(name,draw){
 const out=canvas(),ink=canvas(),near=canvas(),far=canvas(),edges=canvas(),g=out.getContext('2d',{alpha:false}),ig=ink.getContext('2d'),ng=near.getContext('2d'),fg=far.getContext('2d'),eg=edges.getContext('2d');
 let W=0,H=0,src=null,nearData=null,farData=null,edgeData=null,owned=null,retired=false;
 function prepare(w,h){if(W===w&&H===h)return;W=w;H=h;for(const c of [out,ink,near,far,edges]){c.width=w;c.height=h;}src=ig.createImageData(w,h);nearData=ng.createImageData(w,h);farData=fg.createImageData(w,h);edgeData=eg.createImageData(w,h);owned=new Uint8Array(w*h);}
 function composed(t,w,h,source,lease){
  if(retired)throw Error('Study composition retired');
  const frame=draw(t,w,h,source,lease),p=compositionPlan(name,t,lease);
  if(p.e<=.0001)return frame;
  const v=draw.sourceWitness?.();if(!v?.raw||!v?.treated||v.raw.width!==frame.width||v.raw.height!==frame.height||v.treated.width!==frame.width||v.treated.height!==frame.height)return frame;
  prepare(frame.width,frame.height);const raw=v.raw.data,shown=v.treated.data,N=W*H,isOpaque=v.backgroundWord!==undefined,words=isOpaque?new Uint32Array(raw.buffer,raw.byteOffset,N):null;
  const a=src.data,n=nearData.data,f=farData.data,edge=edgeData.data,depth=v.depth;let x0=W,x1=-1,y0=H,y1=-1,minD=Infinity,maxD=-Infinity;
  for(let i=0;i<N;i++){const k=i*4,yes=isOpaque?words[i]!==v.backgroundWord:raw[k+3]>0;owned[i]=yes?1:0;a[k]=shown[k];a[k+1]=shown[k+1];a[k+2]=shown[k+2];a[k+3]=yes?shown[k+3]:0;if(!yes)continue;const x=i%W,y=(i/W)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(depth&&Number.isFinite(depth[i])){minD=Math.min(minD,depth[i]);maxD=Math.max(maxD,depth[i]);}}
  if(x1<x0||y1<y0)return frame;
  ig.putImageData(src,0,0);const bw=x1-x0+1,bh=y1-y0+1,cx=(x0+x1)/2,cy=(y0+y1)/2;
  g.imageSmoothingEnabled=false;g.globalAlpha=1;g.drawImage(frame,0,0);if(p.e<.02)return out;
  // All layouts transition from exact base into their own spatial composition.
  g.globalAlpha=p.e;g.fillStyle=v.background||'#0b0910';g.fillRect(0,0,W,H);g.globalAlpha=1;
  const drawAt=(im,scale,x,y,opacity=1)=>{g.globalAlpha=p.e*opacity;g.drawImage(im,Math.round(x-cx*scale),Math.round(y-cy*scale),Math.round(W*scale),Math.round(H*scale));};
  const centerX=W*.5,centerY=H*.5,fit=Math.min(W/Math.max(1,bw),H/Math.max(1,bh));
  const biasX=W*(p.x+.038*p.turn),biasY=H*(p.y+.026*p.drift);
  if(p.layout==='macro'){
   // Extreme source close-up. Slow scan along composition, not whole object wobble.
   const s=1+p.e*(Math.min(4,fit*p.zoom)-1),direction=p.variant===2?-1:1;
   drawAt(ink,s,centerX+p.e*(biasX+W*.20*p.turn*direction),centerY+p.e*(biasY+H*.15*p.drift),1);
  }else if(p.layout==='register'){
   // Editorial broken plate: cropped repeated impressions of the current
   // source projected view. No false claim of different camera viewpoints.
   const vertical=p.variant!==1,count=p.variant===2?4:3,span=vertical?W:H;
   for(let j=0;j<count;j++){const start=Math.round(span*j/count),end=Math.round(span*(j+1)/count),gap=Math.round(2+p.e*span*.014);
    g.save();g.beginPath();if(vertical)g.rect(start+gap,0,Math.max(1,end-start-gap*2),H);else g.rect(0,start+gap,W,Math.max(1,end-start-gap*2));g.clip();
    const shift=(j-(count-1)/2),s=1+p.e*(fit*(p.zoom+(j%2)*.45)-1);
    const x=vertical?centerX+p.e*(biasX+W*(shift*.24+.07*p.turn*(j%2?1:-1))):centerX+p.e*(biasX+W*.18*shift);
    const y=vertical?centerY+p.e*(biasY+H*.14*shift):centerY+p.e*(biasY+H*(shift*.24+.06*p.drift));
    drawAt(ink,s,x,y);g.restore();
   }
  }else if(p.layout==='passage'&&maxD-minD>.001&&depth&&!isOpaque){
   // Split only actual front/back visible depth bands, move at different
   // screen scales to create source-derived parallax; no filled wall/geometry.
   n.fill(0);f.fill(0);const split=minD+(maxD-minD)*(.55+.13*p.turn);
   for(let i=0;i<N;i++){if(!owned[i])continue;const k=i*4,d=depth[i],dst=Number.isFinite(d)&&d>=split?n:f;dst[k]=a[k];dst[k+1]=a[k+1];dst[k+2]=a[k+2];dst[k+3]=a[k+3];}
   ng.putImageData(nearData,0,0);fg.putImageData(farData,0,0);
   const s=1+p.e*(Math.min(3.3,fit*p.zoom)-1);
   drawAt(far,s,centerX+p.e*(biasX-W*.055*p.turn),centerY+p.e*biasY,.84);
   drawAt(near,s*(1+.31*p.e),centerX+p.e*(biasX+W*.17*p.turn),centerY+p.e*(biasY+H*.08*p.drift),1);
  }else if(p.layout==='offset'){
   // Large asymmetric detail, then a small distinct second impression drawn
   // from the identical current source; a deliberate broad rest on one side.
   const s=1+p.e*(Math.min(2.85,fit*p.zoom)-1);
   drawAt(ink,s,centerX+p.e*biasX*1.65,centerY+p.e*biasY,1);
   const small=Math.max(.25,fit*.42),side=p.x<0?1:-1;
   drawAt(ink,small,centerX+side*W*.34,centerY-H*(.22+.06*p.drift),.76);
  }else if(p.layout==='contour'){
   // Extract actual sample-support boundary, never generated geometry.
   edge.fill(0);for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(!owned[i]||owned[i-1]&&owned[i+1]&&owned[i-W]&&owned[i+W])continue;const k=i*4;edge[k]=a[k];edge[k+1]=a[k+1];edge[k+2]=a[k+2];edge[k+3]=a[k+3];}
   eg.putImageData(edgeData,0,0);const s=1+p.e*(Math.min(3.1,fit*p.zoom)-1);
   for(let j=3;j>=1;j--){const r=p.e*j*.10;drawAt(edges,s*(1+r),centerX+p.e*(biasX+W*.035*j*p.turn),centerY+p.e*(biasY-H*.029*j),.48-.07*j);}
   drawAt(ink,s,centerX+p.e*biasX,centerY+p.e*biasY,.90);
  }else{
   // Church specifically: no mirror, split or side view invented. Its true
   // 360-degree source camera orbit is the main readable shape.
   const s=1+p.e*(Math.min(1.24,fit*.94)-1);
   drawAt(ink,s,centerX,centerY,1);
  }
  g.globalAlpha=1;return out;
 }
 composed.dispose=()=>{if(retired)return;retired=true;draw.dispose?.();src=nearData=farData=edgeData=owned=null;for(const c of [out,ink,near,far,edges])c.width=c.height=1;};
 return composed;
}
