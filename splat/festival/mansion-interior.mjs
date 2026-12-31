/* SPDX-License-Identifier: AGPL-3.0-only
 * Carnegie Mansion main-floor source-only interior passage. Original study remains
 * the default; this exact optional provider uses the existing authenticated points.
 */
import {createStudyLayer} from './study-optics.mjs?v=solstice33';
const pin=Object.freeze({count:96000,bytes:864000,sha256:'2144c6a7b783b513743bba3e815f34f0f2d35a5491a9c1886a6ea7bfd635bfd6'});
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const SOURCE_BG='#0b0910',NEAR=.025;
export const MANSION_INTERIOR_DURATION=26;
export function mansionInteriorPose(t){
 if(!Number.isFinite(t))throw Error('Invalid Mansion passage time');
 // Verified original source corridor. A forward-only glide, no orbit, no teleport.
 // At start/end optical output returns to the exact untreated image of that pose.
 t=clamp(t,0,26);const phase=smooth((t-2)/21);
 return Object.freeze({eye:Object.freeze([.04,-.04,.05+.37*phase]),forward:Object.freeze([0,0,1]),phase});
}
export function mansionInteriorPhase(t){return t<2?'intact hall':t<9?'dither / registration':t<16?'directional print':t<23?'glyph / hall approach':'source destination';}
const sha=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(n=>n.toString(16).padStart(2,'0')).join('');
export async function loadMansionInterior(){
 const response=await fetch(new URL('./studies/mansion.bin',import.meta.url),{credentials:'same-origin'}),data=await response.arrayBuffer();
 if(!response.ok||data.byteLength!==pin.bytes||await sha(data)!==pin.sha256)throw Error('Mansion source integrity mismatch');
 const v=new DataView(data),X=new Float32Array(pin.count),Y=X.slice(),Z=X.slice(),C=new Uint32Array(pin.count);let clearance=Infinity,wallCount=0;
 const path=Array.from({length:40},(_,i)=>[.04,-.04,.05+.37*i/39]);
 for(let i=0;i<pin.count;i++){
  const k=9*i,x=X[i]=v.getInt16(k,true)/32000,y=Y[i]=v.getInt16(k+2,true)/32000,z=Z[i]=v.getInt16(k+4,true)/32000;
  C[i]=0xff000000|(v.getUint8(k+8)<<16)|(v.getUint8(k+7)<<8)|v.getUint8(k+6);
  if(Math.abs(y+.04)<=.04){wallCount++;for(const eye of path)clearance=Math.min(clearance,Math.hypot(x-eye[0],z-eye[2]));}
 }
 if(!wallCount||clearance<.025)throw Error('Mansion source corridor clearance failed');
 const layer=createStudyLayer('mansion'),c=document.createElement('canvas'),rawCanvas=document.createElement('canvas'),g=c.getContext('2d',{alpha:false}),rg=rawCanvas.getContext('2d');
 const footprints=Array.from({length:6},(_,r)=>Array.from({length:2*r+1},(_,j)=>Math.floor(Math.sqrt(r*r-(j-r)*(j-r)))));
 let W=0,H=0,frame=null,pixels=null,depth=null,owner=null,treated=null,retired=false,last=null;
 function allocate(w,h){
  const scale=Math.min(1,640/Math.max(w,h)),rw=Math.max(1,Math.round(w*scale)),rh=Math.max(1,Math.round(h*scale));if(rw===W&&rh===H)return;
  W=c.width=rawCanvas.width=rw;H=c.height=rawCanvas.height=rh;frame=rg.createImageData(W,H);pixels=new Uint32Array(frame.data.buffer);depth=new Float32Array(W*H);owner=new Int32Array(W*H);
 }
 function draw(t,w,h,source,materialPlan={}){
  draw.studyPresentation=null;
  if(retired)throw Error('Mansion interior retired');
  if(!Number.isFinite(t)||!Number.isFinite(w+h)||w<1||h<1)throw Error('Invalid Mansion frame');
  t=clamp(t,0,26);allocate(w,h);const pose=mansionInteriorPose(t),[ex,ey,ez]=pose.eye,f=H/(2*Math.tan((w>=h?62:78)*Math.PI/360));
  pixels.fill(0);depth.fill(Infinity);owner.fill(-1);let submitted=0,nearRejected=0,behind=0,minVisible=Infinity,maxRadius=0;
  for(let i=0;i<pin.count;i++){
   const z=Z[i]-ez;if(z<=0){behind++;continue}if(z<NEAR){nearRejected++;continue}
   const q=f/z,u=Math.round(W/2+(X[i]-ex)*q),vy=Math.round(H/2-(Y[i]-ey)*q),r=clamp(Math.round(.0055*q),1,5);
   if(u+r<0||u-r>=W||vy+r<0||vy-r>=H)continue;
   submitted++;minVisible=Math.min(minVisible,z);maxRadius=Math.max(maxRadius,r);const fp=footprints[r];
   for(let y=Math.max(0,vy-r),end=Math.min(H-1,vy+r);y<=end;y++){
    const span=fp[y-vy+r];for(let k=y*W+Math.max(0,u-span),limit=y*W+Math.min(W-1,u+span);k<=limit;k++){
     // Every projected footprint is depth-tested independently, with exact source row ownership.
     if(z<depth[k]){depth[k]=z;pixels[k]=C[i];owner[k]=i;}
    }
   }
  }
  if(!submitted||minVisible<NEAR)throw Error('Mansion source view unavailable');
  // Existing source-bound print / sorting / glyph / registration. Never invent source
  // colors or fill gaps. Let the intact captured RGB show underneath the authored print.
  const opt=layer.apply(frame,frame,t,materialPlan),strength=.82*smooth((t-2)/5)*(1-smooth((t-21)/5));
  if(opt===frame||strength<=0)treated=frame;
  else{
   const p=new Uint8ClampedArray(frame.data);for(let k=0;k<owner.length;k++)if(owner[k]>=0)for(let b=0;b<3;b++){const at=k*4+b;p[at]=Math.round(frame.data[at]*(1-strength)+opt.data[at]*strength);}
   treated=new ImageData(p,W,H);
  }
  rg.putImageData(treated,0,0);g.fillStyle=SOURCE_BG;g.fillRect(0,0,W,H);g.drawImage(rawCanvas,0,0);
  last={sourceSHA:pin.sha256,rowCount:pin.count,sourceEye:pose.eye,forward:pose.forward,phase:mansionInteriorPhase(t),near:NEAR,minVisible,nearRejected,behind,submitted,maxRadius,clearance,W,H,t};
  draw.studyPresentation={layout:'interior',canvas:c};
  return c;
 }
 draw.sourceWitness=()=>({raw:frame,treated,depth,owner,background:SOURCE_BG});
 draw.receipt=()=>{
  if(!last||!owner)return null;let coverage=0,min=Infinity,changed=0,alphaErrors=0,bgErrors=0,ownerErrors=0,ids=new Uint8Array(pin.count);
  for(let i=0;i<owner.length;i++){
   const k=i*4,id=owner[i];if(frame.data[k+3]!==treated.data[k+3])alphaErrors++;
   if(id<0){if(frame.data[k+3]||treated.data[k]||treated.data[k+1]||treated.data[k+2])bgErrors++;continue;}
   if(id>=pin.count||!Number.isFinite(depth[i])||depth[i]<NEAR||frame.data[k+3]!==255||pixels[i]!==C[id])ownerErrors++;
   coverage++;ids[id]=1;min=Math.min(min,depth[i]);if(frame.data[k]!==treated.data[k]||frame.data[k+1]!==treated.data[k+1]||frame.data[k+2]!==treated.data[k+2])changed++;
  }
  return {...last,coverage,coverageRatio:coverage/owner.length,uniqueOwnedRows:ids.reduce((s,v)=>s+v,0),minOwnedDepth:min,changedRGBPixels:changed,alphaErrors,bgErrors,ownerErrors};
 };
 draw.dispose=()=>{if(retired)return;retired=true;layer.dispose();frame=pixels=depth=owner=treated=last=null;c.width=c.height=rawCanvas.width=rawCanvas.height=1;};
 return draw;
}
