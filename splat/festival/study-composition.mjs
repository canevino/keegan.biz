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
 berlin:['passage',1.70,-.12,.03,0,.25],headlamp:['lens-plate',1.55,.05,-.12,0,.46],
 church:['orbit',1.18,0,0,1,.12],jar:['ceramic-arc',1.52,-.20,-.04,1,.45],
 interior:['interior-anchor',1.86,.12,-.07,2,.32],hammer:['press-plate',1.26,.11,.12,1,.62],
 wall:['masonry-plate',2.82,.07,.05,0,.35],stump:['growth-ring',1.62,-.12,.10,1,.53],
 tower:['passage',1.60,.09,.05,1,.42],coat:['textile-plate',2.13,-.10,-.12,2,.28]
};
export const compositionProfiles=Object.freeze(Object.fromEntries(Object.entries(rows).map(([id,r])=>[id,Object.freeze({layout:r[0],zoom:r[1],x:r[2],y:r[3],variant:r[4],rhythm:r[5]})])));
function hash(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
export function compositionPlan(name,t,lease){const p=compositionProfiles[name];if(!p||!Number.isFinite(t))throw Error('Invalid source composition');if(t<=0||t>=26||lease?.studyComposition===false||name==='berlin'&&lease?.studyInterior===true)return {...p,e:0,turn:0,drift:0,variant:p.variant};
 const u=t/26,seed=hash(name+':'+(lease?.id??'review')),r=(seed%1000)/1000;/* weighted alternate composition, stable within one lease */
 const treatment=lease?.studyTreatment,variant=name==='church'?(p.variant+(r>.72?2:r>.38?1:0))%3:(treatment?.view??(p.variant+(r>.72?2:r>.38?1:0))%3);
 const e=pulse(.025,.25,.76,.975,u),turn=(variant===1?-1:1)*Math.sin(Math.PI*2*u),drift=Math.sin(Math.PI*2*u*p.rhythm+.20*Math.PI*variant);
 return {...p,layout:name==='tower'&&lease?.studyInterior===true?'interior-anchor':p.layout,zoom:p.zoom*(name==='church'?1:(treatment?.scale??1)),e,turn,drift,variant,pressure:clamp(Number(lease?.pressure)||0)};
}
const canvas=()=>document.createElement('canvas');
export function wrapStudyComposition(name,draw){
 const out=canvas(),ink=canvas(),near=canvas(),far=canvas(),edges=canvas(),g=out.getContext('2d',{alpha:false}),ig=ink.getContext('2d'),ng=near.getContext('2d'),fg=far.getContext('2d'),eg=edges.getContext('2d');
 let W=0,H=0,src=null,nearData=null,farData=null,edgeData=null,owned=null,retired=false;
 function prepare(w,h){if(W===w&&H===h)return;W=w;H=h;for(const c of [out,ink,near,far,edges]){c.width=w;c.height=h;}src=ig.createImageData(w,h);nearData=ng.createImageData(w,h);farData=fg.createImageData(w,h);edgeData=eg.createImageData(w,h);owned=new Uint8Array(w*h);}
 function compose(t,w,h,source,lease){
  if(retired)throw Error('Study composition retired');
  composed.studyPresentation=null;
  const frame=draw(t,w,h,source,lease),p=compositionPlan(name,t,lease),direct=draw.studyPresentation;
  const mark=(layout,image=out)=>{if(p.e>=.60)composed.studyPresentation={layout,canvas:image};return image;};
  if(p.e<=.0001){if(direct?.canvas===frame&&direct.layout==='interior')composed.studyPresentation=direct;return frame;}
  const v=draw.sourceWitness?.();if(!v?.raw||!v?.treated||v.raw.width!==frame.width||v.raw.height!==frame.height||v.treated.width!==frame.width||v.treated.height!==frame.height)return frame;
  prepare(frame.width,frame.height);const raw=v.raw.data,shown=v.treated.data,N=W*H,isOpaque=v.backgroundWord!==undefined,words=isOpaque?new Uint32Array(raw.buffer,raw.byteOffset,N):null;
  const a=src.data,n=nearData.data,f=farData.data,edge=edgeData.data,depth=v.depth;let x0=W,x1=-1,y0=H,y1=-1,minD=Infinity,maxD=-Infinity;
  for(let i=0;i<N;i++){const k=i*4,yes=isOpaque?words[i]!==v.backgroundWord:raw[k+3]>0;owned[i]=yes?1:0;a[k]=shown[k];a[k+1]=shown[k+1];a[k+2]=shown[k+2];a[k+3]=yes?shown[k+3]:0;if(!yes)continue;const x=i%W,y=(i/W)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(depth&&Number.isFinite(depth[i])){minD=Math.min(minD,depth[i]);maxD=Math.max(maxD,depth[i]);}}
  if(x1<x0||y1<y0)return frame;
  // Interior is already a genuine continuous recorded-volume approach from its
  // renderer. Preserve its projection, rather than stretching depth planes into
  // detached screen-sized crops. Only reveal existing distant source pigment
  // under the changing optical print; near source walls retain their texture.
  if(p.layout==='interior-anchor'&&!isOpaque&&depth&&maxD-minD>.001){
   const u=t/26,amount=(.34+.04*p.variant)*p.e*pulse(.12,.30,.66,.91,u);
   const farGate=.30+.045*p.variant;
   for(let i=0;i<N;i++){if(!owned[i]||!Number.isFinite(depth[i]))continue;
    const k=i*4,q=amount*(1-smooth(farGate,.70,clamp((depth[i]-minD)/(maxD-minD))));
    for(let j=0;j<3;j++)a[k+j]=Math.round(shown[k+j]+(raw[k+j]-shown[k+j])*q);
   }
   ig.putImageData(src,0,0);g.globalAlpha=1;g.fillStyle=v.background||'#0b0910';g.fillRect(0,0,W,H);g.drawImage(ink,0,0);return mark("interior");
  }
  if(p.layout==='masonry-plate'){
   // Restrained relief plate on genuine stone: local captured luminance seam
   // determines contrast. This suppresses blanket repeating X marks rather
   // than pretending a new wall/brick pattern exists.
   const u=t/26,q=p.e*pulse(.04,.24,.77,.96,u),tone=(k)=>(.2126*raw[k]+.7152*raw[k+1]+.0722*raw[k+2])/255;
   const palette=lease?.studyTreatment?.palette==='cobalt'?[[12,20,30],[32,66,91],[75,119,135],[183,202,183],[238,224,186]]:lease?.studyTreatment?.palette==='lichen'?[[17,28,22],[41,68,47],[97,128,78],[185,180,101],[241,220,174]]:[[28,17,24],[73,37,47],[139,76,71],[210,154,113],[243,222,182]];
   for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x,k=i*4;if(!owned[i])continue;const l=tone(k),nearL=owned[i-1]?tone(k-4):l,nearR=owned[i+1]?tone(k+4):l,nearU=owned[i-W]?tone(k-W*4):l,nearD=owned[i+W]?tone(k+W*4):l,edge=clamp(Math.hypot(nearR-nearL,nearD-nearU)*3),value=clamp((l-.11)*1.24+.12*edge),d=((x*3+y*5)%7-3)/7,role=Math.max(0,Math.min(4,Math.floor(value*4+.5+d*.36))),ink=palette[role],amount=q*(.48+.34*(1-edge));for(let j=0;j<3;j++)a[k+j]=Math.round(shown[k+j]+(ink[j]-shown[k+j])*amount);}
  }
  ig.putImageData(src,0,0);const bw=x1-x0+1,bh=y1-y0+1,cx=(x0+x1)/2,cy=(y0+y1)/2;
  // A single source-owned plate: animate actual projected pixels in space,
  // never overlay a dim original or tiny duplicate during the release.
  const singleCap={panel:2.05,vase:1.95,chair:2.10,orchid:2.05,shell:1.80,coral:1.72}[name];
  if(singleCap&&p.e>=.02){
   const centerX=W*.5,centerY=H*.5,fit=Math.min(W/Math.max(1,bw),H/Math.max(1,bh)),
    biasX=W*(p.x+.038*p.turn),biasY=H*(p.y+.026*p.drift),
    factor=lease?.studyTreatment?.scale??1,
    // Let the viewer see the contour before and after the detail passage.
    // Furniture and flowers keep their tips in view throughout the turn.
    detail=pulse(.30,.46,.57,.74,t/26),whole=name==='chair'||name==='orchid',
    target=Math.min(singleCap*factor,fit*p.zoom,fit*(.84+detail*(whole?.09:.58))),
    s=1+p.e*(target-1);
   const limit=(b,extent,span)=>clamp(b,-Math.max(0,(span-extent*s)/2-5),Math.max(0,(span-extent*s)/2-5));
   const ax=cx+p.e*(centerX-cx+limit(biasX*.55,bw,W)),ay=cy+p.e*(centerY-cy+limit(biasY*.45,bh,H));
   g.imageSmoothingEnabled=false;g.globalAlpha=1;g.fillStyle=v.background||'#0b0910';g.fillRect(0,0,W,H);
   g.drawImage(ink,Math.round(ax-cx*s),Math.round(ay-cy*s),Math.round(W*s),Math.round(H*s));return mark("single");
  }

  g.imageSmoothingEnabled=false;g.globalAlpha=1;g.drawImage(frame,0,0);if(p.e<.02)return out;
  // All layouts transition from exact base into their own spatial composition.
  g.globalAlpha=p.e;g.fillStyle=v.background||'#0b0910';g.fillRect(0,0,W,H);g.globalAlpha=1;
  const drawAt=(im,scale,x,y,opacity=1)=>{g.globalAlpha=p.e*opacity;g.drawImage(im,Math.round(x-cx*scale),Math.round(y-cy*scale),Math.round(W*scale),Math.round(H*scale));};
  const centerX=W*.5,centerY=H*.5,fit=Math.min(W/Math.max(1,bw),H/Math.max(1,bh));
  const biasX=W*(p.x+.038*p.turn),biasY=H*(p.y+.026*p.drift);
  let actualLayout='orbit';
  if(p.layout==='textile-plate'){actualLayout='textile-plate';
   // One actual silhouette, then one expanding source-detail aperture. Spatial
   // motion and aperture geometry replace double-exposed/fading coat copies.
   const u=t/26,detail=pulse(.16,.38,.65,.89,u),macro=pulse(.48,.69,.77,.94,u),horizontal=W>=H||p.variant===1,side=p.variant===2?1:-1,split=horizontal?W:H,other=horizontal?H:W,
    left=side<0,smallSpan=split*(.68-.30*detail),gap=split*.045,mainStart=left?0:split-smallSpan,mainCenter=mainStart+smallSpan*.5,detailStart=left?smallSpan+gap:0,detailEnd=left?split:split-smallSpan-gap,detailSpan=Math.max(1,detailEnd-detailStart),crossPad=other*.07;
   const mx=horizontal?mainCenter:centerX,my=horizontal?centerY:mainCenter,mf=Math.min((horizontal?smallSpan*.89:W*.84)/bw,(horizontal?H*.84:smallSpan*.89)/bh),mainX=cx+p.e*(mx-cx)+side*(horizontal?W:0)*macro*.22,mainY=cy+p.e*(my-cy)+side*(horizontal?0:H)*macro*.22,scale=1+p.e*(mf-1);
   const opaqueAt=(image,s,x,y)=>{g.globalAlpha=1;g.drawImage(image,Math.round(x-cx*s),Math.round(y-cy*s),Math.round(W*s),Math.round(H*s));};
   g.globalAlpha=1;g.fillStyle=v.background||'#0b0910';g.fillRect(0,0,W,H);opaqueAt(ink,scale,mainX,mainY);
   if((detail>.01||macro>.01)&&detailSpan>split*.16){
    const appear=Math.max(detail,macro),clipLo=(detailStart+(detailEnd-detailStart)*(1-appear)*.5)*(1-macro),clipHi=(detailEnd-(detailEnd-detailStart)*(1-appear)*.5)*(1-macro)+split*macro,pad=crossPad*(1-macro),dx=horizontal?((detailStart+detailEnd)*.5*(1-macro)+centerX*macro):centerX,dy=horizontal?centerY:((detailStart+detailEnd)*.5*(1-macro)+centerY*macro),
     ax=x0+bw*(.47+.055*p.variant),ay=y0+bh*(.31+.045*p.variant+.07*macro),target=Math.min(4.1,Math.max(fit*1.48,fit*p.zoom*(1+.12*appear)));
    g.save();g.beginPath();if(horizontal)g.rect(clipLo,pad,Math.max(1,clipHi-clipLo),H-2*pad);else g.rect(pad,clipLo,W-2*pad,Math.max(1,clipHi-clipLo));g.clip();
    g.fillStyle=v.background||'#0b0910';g.fillRect(0,0,W,H);opaqueAt(ink,target,dx+(cx-ax)*target,dy+(cy-ay)*target);g.restore();
   }
  }else if(p.layout==='ceramic-arc'){actualLayout='ceramic-arc';
   // One actual ceramic vessel, not a duplicate small object over blown-up crop.
   // Alternate the true source whole silhouette and single close glaze/rim.
   const u=t/26,focus=pulse(.12,.35,.64,.91,u),fullFit=Math.min(W*.88/bw,H*.88/bh),targetScale=Math.min(3.7,fullFit*(.86+focus*Math.max(.35,p.zoom-.35))),scale=1+p.e*(targetScale-1),ax=x0+bw*(.40+.10*p.variant+.09*p.turn),ay=y0+bh*(.29+.13*p.variant),shift=focus*p.e,
    dx=cx+p.e*(centerX-cx)+(cx-ax)*scale*shift+W*.055*p.turn*p.e,dy=cy+p.e*(centerY-cy)+(cy-ay)*scale*shift;
   g.globalAlpha=1;g.fillStyle=v.background||'#0b0910';g.fillRect(0,0,W,H);g.drawImage(ink,Math.round(dx-cx*scale),Math.round(dy-cy*scale),Math.round(W*scale),Math.round(H*scale));
  }else if(p.layout==='macro'){actualLayout='macro';
   // Extreme source close-up. Slow scan along composition, not whole object wobble.
   const s=1+p.e*(Math.min(4,fit*p.zoom)-1),direction=p.variant===2?-1:1;
   drawAt(ink,s,centerX+p.e*(biasX+W*.20*p.turn*direction),centerY+p.e*(biasY+H*.15*p.drift),1);
  }else if(p.layout==='masonry-plate'){actualLayout='masonry-plate';
   // A genuine wall surface, first seen at slab scale, then one full
   // continuous stone-detail crop. No duplicate/cross-faded raster object.
   const u=t/26,detail=pulse(.10,.42,.67,.93,u),fitS=Math.min(W*.91/bw,H*.81/bh),s=1+p.e*(Math.min(3.4,fitS*(.90+1.45*detail))-1),ax=x0+bw*(.46+.12*p.turn),ay=y0+bh*(.48+.10*p.variant),
    dx=cx+p.e*(centerX-cx)+(cx-ax)*s*p.e*detail,dy=cy+p.e*(centerY-cy)+(cy-ay)*s*p.e*detail;
   g.globalAlpha=1;g.fillStyle=v.background||'#0b0910';g.fillRect(0,0,W,H);g.drawImage(ink,Math.round(dx-cx*s),Math.round(dy-cy*s),Math.round(W*s),Math.round(H*s));
  }else if(p.layout==='growth-ring'){actualLayout='growth-ring';
   // One opaque actual stump plus controlled source-bound contour traces.
   // Keep the wood's distinctive radial expansion, avoid double-exposed
   // trunk during the return to original dimensions.
   const u=t/26,e=p.e*pulse(.08,.33,.73,.91,u),fitS=Math.min(W*.85/bw,H*.85/bh),s=1+p.e*(Math.min(3.0,fitS*(.86+e*.91))-1),dx=cx+p.e*(centerX-cx+W*.05*p.turn),dy=cy+p.e*(centerY-cy),opaqueAt=(im,ss,x,y)=>g.drawImage(im,Math.round(x-cx*ss),Math.round(y-cy*ss),Math.round(W*ss),Math.round(H*ss));
   g.globalAlpha=1;g.fillStyle=v.background||'#0b0910';g.fillRect(0,0,W,H);
   edge.fill(0);for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(!owned[i]||owned[i-1]&&owned[i+1]&&owned[i-W]&&owned[i+W])continue;const k=i*4;edge[k]=a[k];edge[k+1]=a[k+1];edge[k+2]=a[k+2];edge[k+3]=a[k+3];}eg.putImageData(edgeData,0,0);
   for(let j=3;j>=1;j--){g.globalAlpha=e*(.22-.035*j);opaqueAt(edges,s*(1+e*j*.065),dx,dy);}g.globalAlpha=1;opaqueAt(ink,s,dx,dy);
  }else if(p.layout==='lens-plate'){actualLayout='lens-plate';
   // One authentic signal lamp. Optical scale and lens-position macro are
   // separate from the hammer's mechanical shear. No repeated panel copies.
   const u=t/26,focus=pulse(.12,.36,.66,.92,u),glance=pulse(.25,.43,.70,.91,u),
    genre=lease?.studyTreatment?.recipe,zoom=genre==='glyphPrint'?1.55:genre==='rank'?1.22:1.04,
    target=Math.min(3.4,fit*(.88+focus*zoom)),s=1+p.e*(target-1),anchorX=x0+bw*(.48+.03*p.turn),anchorY=y0+bh*(.54+.065*p.variant),
    dx=cx+p.e*(centerX-cx)+glance*p.e*(cx-anchorX)*s+W*.075*p.turn*p.e,dy=cy+p.e*(centerY-cy)+glance*p.e*(cy-anchorY)*s;
   g.globalAlpha=1;g.fillStyle=v.background||'#0b0910';g.fillRect(0,0,W,H);
   const ox=dx-cx*s,oy=dy-cy*s;
   // Read-out drift is a coherent single optical channel, not multiple cropped
   // lamps. Every source row is presented once and no off-source pigment.
   const drift=p.e*focus*(genre==='rank'?1:genre==='glyphPrint'?.65:.25),cell=Math.max(2,Math.round(H*.016));
   for(let y=y0;y<=y1;y+=cell){const hh=Math.min(cell,y1-y+1),local=(y-y0+hh*.5)/bh,slip=drift*W*.036*Math.sin(local*Math.PI*2+u*Math.PI*2)*Math.sin(Math.PI*local),fromY=Math.round(oy+y*s),toY=Math.round(oy+(y+hh)*s);if(toY>fromY)g.drawImage(ink,x0,y,bw,hh,Math.round(ox+x0*s+slip),fromY,Math.max(1,Math.round(bw*s)),toY-fromY);}
  }else if(p.layout==='press-plate'){actualLayout='press-plate';
   // The genuine industrial press is a single measured silhouette. A moving
   // coherent shear front through its own courses replaces generic triptychs;
   // the whole tool remains an anchor while its existing material is impressed.
   const u=t/26,stroke=pulse(.09,.33,.66,.90,u),genre=lease?.studyTreatment?.recipe,fitS=Math.min(W*.88/bw,H*.82/bh),target=Math.min(2.65,fitS*(.81+stroke*(genre==='glyphPrint'?.50:genre==='rank'?.32:.20))),s=1+p.e*(target-1),
    dx=cx+p.e*(centerX-cx+W*.09*p.turn),dy=cy+p.e*(centerY-cy),ox=dx-cx*s,oy=dy-cy*s,
    pitch=Math.max(2,Math.round(bh/(genre==='glyphPrint'?22:genre==='rank'?11:16))),wave=.12+.76*smooth(.10,.92,u),amplitude=p.e*stroke*W*(genre==='rank'?.115:genre==='glyphPrint'?.065:.038);
   g.globalAlpha=1;g.fillStyle=v.background||'#0b0910';g.fillRect(0,0,W,H);
   for(let y=y0;y<=y1;y+=pitch){const hh=Math.min(pitch,y1-y+1),local=(y-y0+hh*.5)/bh,front=Math.tanh((local-wave)*7),slip=amplitude*front*Math.sin(Math.PI*local),fromY=Math.round(oy+y*s),toY=Math.round(oy+(y+hh)*s);if(toY>fromY)g.drawImage(ink,x0,y,bw,hh,Math.round(ox+x0*s+slip),fromY,Math.max(1,Math.round(bw*s)),toY-fromY);}
  }else if(p.layout==='register'){actualLayout='register';
   // Editorial broken plate: cropped repeated impressions of the current
   // source projected view. No false claim of different camera viewpoints.
   const vertical=p.variant!==1,count=p.variant===2?4:3,span=vertical?W:H;
   const separation=pulse(.22,.43,.58,.82,t/26);
   for(let j=0;j<count;j++){const start=Math.round(span*j/count),end=Math.round(span*(j+1)/count),gap=Math.round(separation*(2+p.e*span*.014));
    g.save();g.beginPath();if(vertical)g.rect(start+gap,0,Math.max(1,end-start-gap*2),H);else g.rect(0,start+gap,W,Math.max(1,end-start-gap*2));g.clip();
    const shift=(j-(count-1)/2),s=1+p.e*(fit*(.86+separation*(p.zoom-.86+(j%2)*.35))-1);
    const x=vertical?centerX+p.e*(biasX+W*(shift*.24+.07*p.turn*(j%2?1:-1))):centerX+p.e*(biasX+W*.18*shift);
    const y=vertical?centerY+p.e*(biasY+H*.14*shift):centerY+p.e*(biasY+H*(shift*.24+.06*p.drift));
    drawAt(ink,s,centerX+separation*(x-centerX),centerY+separation*(y-centerY));g.restore();
   }
  }else if(p.layout==='passage'&&maxD-minD>.001&&depth&&!isOpaque){actualLayout='passage';
   // Split only actual front/back visible depth bands, move at different
   // screen scales to create source-derived parallax; no filled wall/geometry.
   n.fill(0);f.fill(0);const split=minD+(maxD-minD)*(.55+.13*p.turn);
   for(let i=0;i<N;i++){if(!owned[i])continue;const k=i*4,d=depth[i],dst=Number.isFinite(d)&&d>=split?n:f;dst[k]=a[k];dst[k+1]=a[k+1];dst[k+2]=a[k+2];dst[k+3]=a[k+3];}
   ng.putImageData(nearData,0,0);fg.putImageData(farData,0,0);
   const s=1+p.e*(Math.min(3.3,fit*p.zoom)-1);
   drawAt(far,s,centerX+p.e*(biasX-W*.055*p.turn),centerY+p.e*biasY,.84);
   drawAt(near,s*(1+.31*p.e),centerX+p.e*(biasX+W*.17*p.turn),centerY+p.e*(biasY+H*.08*p.drift),1);
  }else if(p.layout==='offset'){actualLayout='offset';
   // Large asymmetric detail, then a small distinct second impression drawn
   // from the identical current source; a deliberate broad rest on one side.
   const s=1+p.e*(Math.min(2.85,fit*p.zoom)-1);
   drawAt(ink,s,centerX+p.e*biasX*1.65,centerY+p.e*biasY,1);
   const small=Math.max(.25,fit*.42),side=p.x<0?1:-1;
   drawAt(ink,small,centerX+side*W*.34,centerY-H*(.22+.06*p.drift),.76);
  }else if(p.layout==='contour'){actualLayout='contour';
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
  g.globalAlpha=1;return mark(actualLayout);
 }
 // A continuous two-ink print pass, including composition entrances,
 // exits and interior views. Keep the source support and empty field intact.
 const print=canvas(),pg=print.getContext('2d',{willReadFrequently:true});
 function composed(t,w,h,source,lease){
  const image=compose(t,w,h,source,lease);
  if(!image||lease?.studyOptics===false)return image;
  const w0=image.width,h0=image.height;
  if(print.width!==w0||print.height!==h0){print.width=w0;print.height=h0;}
  pg.globalCompositeOperation='copy';pg.drawImage(image,0,0);
  const plate=pg.getImageData(0,0,w0,h0),a=plate.data;
  const strength=.47+.09*Math.sin(t*.64+hash(name)%13)+.14*clamp(lease?.pressure||0);
  for(let y=0,k=0;y<h0;y++)for(let x=0;x<w0;x++,k+=4){
   if(!a[k+3])continue;
   const l=(54*a[k]+183*a[k+1]+19*a[k+2])>>8;
   if(l<22)continue;
   const phase=((x+2*y)&7),cross=((2*x-y)&7);
   const tone=Math.min(255,Math.floor((l+phase*4)/32)*32);
   const ink=(phase===0&&l<199?-.35:cross===0&&l<94?-.23:phase===4?.10:0)*l;
   const delta=(tone-l+ink)*strength;
   a[k]+=delta+(l-85)*.085*strength;a[k+1]+=delta;a[k+2]+=delta+(105-l)*.15*strength;
  }
  pg.putImageData(plate,0,0);
  if(composed.studyPresentation?.canvas===image)composed.studyPresentation={...composed.studyPresentation,canvas:print};
  return print;
 }
 composed.dispose=()=>{print.width=print.height=1;if(retired)return;retired=true;draw.dispose?.();src=nearData=farData=edgeData=owned=null;for(const c of [out,ink,near,far,edges])c.width=c.height=1;};
 return composed;
}
