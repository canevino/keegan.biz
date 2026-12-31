import {createStudyLayer} from './study-optics.mjs?v=solstice33';
// Lightweight source-owned point projection. Caller owns source identity, sampling, time and presentation.
// Sampling derives solely from licensed original textured meshes, documented in studies/architecture-provenance.json.
import {plan,viewPose,DURATION} from './architecture-deform-policy.mjs?v=solstice13';
import {createStudyOptics,createBerlinInteriorOptics} from './architecture-study-optics.mjs?v=solstice33';
const assets=Object.freeze({
 berlin:Object.freeze({count:96000,bytes:864000,sha256:'56c177a773feead5183ed77d42808af4d7b79f3fd2260d52e5ee5ddde141c49a'}),
 headlamp:Object.freeze({count:54000,bytes:486000,sha256:'07f55a40ef10efdc64b40ffd965259d92732a09fd4bfdea6e38009ba802f6cbe'})
});
export const architectureNames=Object.freeze(Object.keys(assets));
const {sin,cos,min,max,round}=Math, norm=p=>{const n=Math.hypot(...p);return p.map(x=>x/n)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sha=async data=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(n=>n.toString(16).padStart(2,'0')).join('');

// Verified interior aisle, host time only; the source remains in its original coordinates.
export function berlinInteriorPose(t){
 const u=Math.max(0,Math.min(1,t/DURATION)),s=Math.sin(Math.PI*u)**2, yaw=.12*Math.sin(Math.PI*2*u),pitch=.025+.022*Math.sin(Math.PI*2*u);
 return {eye:[-.27+.30*s,.018*Math.sin(Math.PI*2*u),-.015+.008*s],forward:[Math.cos(yaw)*Math.cos(pitch),Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch)],near:.028,fov:61};
}
export async function loadArchitectureObject(name){
 const pin=assets[name];if(!pin)throw Error('Unknown architecture study');
 const response=await fetch(new URL('./studies/'+name+'.bin',import.meta.url),{credentials:'same-origin'}),data=await response.arrayBuffer();
 if(!response.ok||data.byteLength!==pin.bytes||await sha(data)!==pin.sha256)throw Error('Architecture study source integrity mismatch');
 const studyLayer=createStudyLayer(name);
 const v=new DataView(data),N=pin.count,points=new Float32Array(N*3),colors=new Uint32Array(N);
 for(let i=0;i<N;i++){const k=9*i;for(let j=0;j<3;j++)points[i*3+j]=v.getInt16(k+j*2,true)/32000;colors[i]=0xff000000|(v.getUint8(k+8)<<16)|(v.getUint8(k+7)<<8)|v.getUint8(k+6)}
 const c=document.createElement('canvas'),g=c.getContext('2d',{alpha:false}),raw=document.createElement('canvas'),rawG=raw.getContext('2d'),outG=g;
 let lastFrame,frame,pixels,depth,optics,insideOptics,W=0,H=0,disposed=false;
 const berlin=name==='berlin';const bg=name==='berlin'?'#0b1417':'#100c19';
 function draw(t,w,h,source,materialPlan){
  draw.studyPresentation=null;
  if(disposed)throw Error('Architecture study retired');
  if(!Number.isFinite(t)||!Number.isFinite(w+h)||w<1||h<1)throw Error('Invalid architecture frame');
  t=max(0,min(DURATION,t));const q=plan(t),view=viewPose(t,name),scale=min(1,640/max(w,h)),rw=max(1,round(w*scale)),rh=max(1,round(h*scale));
  if(!frame||W!==rw||H!==rh){W=c.width=raw.width=rw;H=c.height=raw.height=rh;frame=rawG.createImageData(W,H);pixels=new Uint32Array(frame.data.buffer);depth=new Float32Array(W*H);optics=createStudyOptics(name,W,H);insideOptics=berlin?createBerlinInteriorOptics(W,H):null;}
  pixels.fill(0);depth.fill(-Infinity);const inside=berlin&&materialPlan?.studyInterior===true;
  const Z=norm(view.camera),X=norm(cross([0,0,1],Z)),Y=cross(Z,X),f=min(W,H*1.48)/view.scale,a=q.a;
  const radius=berlin?2:1,off=t*.22,ty=t*.20,tz=t*.31,tw=t*.17;
  if(inside){
   const pose=berlinInteriorPose(t),F=pose.forward,R=norm(cross(F,[0,0,1])),U=cross(R,F),fp=H*.5/Math.tan(pose.fov*Math.PI/360);
   for(let i=0;i<N;i++){
    const x=points[i*3]-pose.eye[0],y=points[i*3+1]-pose.eye[1],z=points[i*3+2]-pose.eye[2],d=x*F[0]+y*F[1]+z*F[2];
    if(d<=pose.near)continue;
    const sx=round(W/2+fp*(x*R[0]+y*R[1]+z*R[2])/d),sy=round(H/2-fp*(x*U[0]+y*U[1]+z*U[2])/d),zv=-d;
    const radius=Math.min(3,Math.max(1,Math.round(Math.max(W,H)/300*(1+.08/d))));
    if(sx<-radius||sy<-radius||sx>=W+radius||sy>=H+radius)continue;
    const color=colors[i];for(let j=max(0,sy-radius);j<=min(H-1,sy+radius);j++){const span=Math.floor(Math.sqrt(radius*radius-(j-sy)*(j-sy)));for(let k=j*W+max(0,sx-span),last=j*W+min(W-1,sx+span);k<=last;k++){if(zv>=depth[k]){depth[k]=zv;pixels[k]=color}}}
   }
  }else for(let i=0;i<N;i++){
   let x=points[3*i],y=points[3*i+1],z=points[3*i+2];
   // Same source-normalized, reversible deformation families as the verified GL study:
   // Berlin stretches sequential shear courses; headlamp twists radially about its own axis.
   if(a>0){
    if(berlin){x+=a*.19*sin(8*y+6*z+off);y=y*(1+a*.75)+a*(.28*sin(8*x-ty)+.085*sin(21*x+tz));z=z*(1+a*.55)+a*.18*sin(9*x+5*y+tw)}
    else{const twist=a*(4.4*z+1.3*sin(8*z-t*.24)),r=1+a*(.55+.48*sin(9*z+t*.28)),co=cos(twist),si=sin(twist),xx=r*(x*co-y*si),yy=r*(x*si+y*co);x=xx+a*.15*sin(7*z+t*.32);y=yy+a*.13*sin(10*z-t*.27);z=z*(1+.22*a)+a*.09*sin(6*x+5*y+t*.20)}
   }
   const sx=round(W/2+f*(x*X[0]+y*X[1]+z*X[2])),sy=round(H/2-f*(x*Y[0]+y*Y[1]+z*Y[2])),zv=x*Z[0]+y*Z[1]+z*Z[2];
   if(sx<-radius||sy<-radius||sx>=W+radius||sy>=H+radius)continue;
   // Every point only covers its local circular screen footprint; no synthetic fill in absent geometry.
   const color=colors[i];for(let j=max(0,sy-radius);j<=min(H-1,sy+radius);j++){const span=Math.floor(Math.sqrt(radius*radius-(j-sy)*(j-sy)));for(let k=j*W+max(0,sx-span),last=j*W+min(W-1,sx+span);k<=last;k++){if(zv>=depth[k]){depth[k]=zv;pixels[k]=color}}}
  }
  const r=inside?null:optics.apply(frame,t,false);lastFrame=inside?insideOptics.apply(frame,t,materialPlan):studyLayer.apply(r.image,frame,t,materialPlan);rawG.putImageData(lastFrame,0,0);outG.fillStyle=bg;outG.fillRect(0,0,W,H);outG.drawImage(raw,0,0);
  draw.studyPresentation=inside&&depth.some(Number.isFinite)?{layout:'interior',canvas:c}:null;
  return c
 }
 draw.sourceWitness=()=>({raw:frame,treated:lastFrame,depth,background:bg});
 draw.dispose=()=>{studyLayer.dispose();disposed=true;lastFrame=frame=pixels=depth=optics=insideOptics=null;c.width=c.height=raw.width=raw.height=1};
 return draw
}
