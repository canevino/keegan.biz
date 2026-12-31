import {wrapStudyComposition} from './study-composition.mjs?v=solstice20';
import {createStudyLayer} from './study-optics.mjs?v=solstice20';
const poses={
 panel:[0,0,0,1.02,1],telegraph:[0,-.32,0,1.31,0],orchid:[0,-.18,0,1.06,2],
 chair:[0,-.15,0,1.02,0],vase:[0,1.57,0,1.01,1],shell:[0,1.24,0,1.09,2],
 coral:[0,-.22,0,1.02,1],fossil:[0,0,0,1.27,0],refrigerator:[0,0,1.57,1.09,2],mansion:[1.57,-.76,0,1.35,1]
};
export const objectNames=[...Object.keys(poses),'berlin','headlamp','church','jar','interior','hammer','wall','stump','tower','coat'];
const {sin,cos,min,max,round}=Math;
async function loadSourceObject(name){
 if(!objectNames.includes(name))throw Error('Unknown study');
 if(name==='tower'||name==='coat')return (await import('./architecture-fifth-object.mjs?v=solstice20')).loadArchitectureObject(name);
 if(name==='wall'||name==='stump')return (await import('./architecture-fourth-object.mjs?v=solstice20')).loadArchitectureObject(name);
 if(name==='interior'||name==='hammer')return (await import('./architecture-third-object.mjs?v=solstice20')).loadArchitectureObject(name);
 if(name==='church'||name==='jar')return (await import('./architecture-next-object.mjs?v=solstice20')).loadArchitectureObject(name);
 if(name==='berlin'||name==='headlamp')return (await import('./architecture-object.mjs?v=solstice20')).loadArchitectureObject(name);
 const r=await fetch(new URL('./studies/'+name+'.bin',import.meta.url));
 if(!r.ok)throw Error('Study '+r.status);
 const data=new DataView(await r.arrayBuffer()),n=data.byteLength/9;
 if(n!==(name==='mansion'?96000:54000))throw Error('Incomplete study');
 const c=document.createElement('canvas'),g=c.getContext('2d',{alpha:false}),studyLayer=createStudyLayer(name);
 const [a,b,roll,zoom,palette]=poses[name],ink=[[255,74,23],[33,151,232],[187,201,41]][palette];
 const X=new Float32Array(n),Y=X.slice(),Z=X.slice(),L=X.slice();
 for(let i=0;i<n;i++){
  const k=i*9,x=data.getInt16(k,true)/32000,y=data.getInt16(k+2,true)/32000,z=data.getInt16(k+4,true)/32000;
  const u=x*cos(roll)-y*sin(roll),v=x*sin(roll)+y*cos(roll),d=u*sin(a)+z*cos(a);
  X[i]=u*cos(a)-z*sin(a);Y[i]=v*cos(b)-d*sin(b);Z[i]=v*sin(b)+d*cos(b);
  L[i]=(.29*data.getUint8(k+6)+.6*data.getUint8(k+7)+.11*data.getUint8(k+8));
 }
 const colors=new Uint32Array(256);
 for(let i=0;i<256;i++){
  const f=min(1,i/144),h=max(0,(i-144)/111);
  const [red,green,blue]=ink.map((k,j)=>round((10+f*(k-10))*(1-h)+[255,231,185][j]*h));
  colors[i]=0xff000000|(blue<<16)|(green<<8)|red
 }
 let lastFrame,frame,depth,pixels;
 function draw(t,w,h,source,plan){
  const s=min(1,820/max(w,h)),W=max(1,round(w*s)),H=max(1,round(h*s));
  if(!frame||c.width!==W||c.height!==H){
   c.width=W;c.height=H;frame=g.createImageData(W,H);pixels=new Uint32Array(frame.data.buffer);depth=new Float32Array(W*H)
  }
  pixels.fill(0xff10090b);depth.fill(-4);
  const turn=.84*sin(t*.21-.95),ca=cos(turn),sa=sin(turn),size=min(W,H)*zoom*(.54+.078*sin(.35*t)),warp=.52+.31*sin(t*.49)+.34*(plan?.pressure||0);
  for(let i=0;i<n;i++){
   const y=Y[i],z=Z[i]*ca+X[i]*sa,x=X[i]*ca-Z[i]*sa,f=size*3.7/(3.7-z);
   const band=Math.floor(y*48)/48,shift=sin(19*band+t*.9+2*z)*sin(5*y-t*.65);
   const u=round(W/2+f*(x+warp*(shift*.12+.052*sin(37*band+2*t)))),v=round(H/2-f*(y+warp*.045*cos(11*x+t)));
   if(u<1||v<1||u>=W-3||v>=H-3)continue;
   const k=v*W+u;if(z<depth[k])continue;
   const col=colors[min(255,max(0,round(57+L[i]*.91+z*68+shift*34)))];
   depth[k]=z;pixels[k]=pixels[k+1]=pixels[k+W]=pixels[k+W+1]=col;
   if(z>0){pixels[k+2]=pixels[k+W+2]=pixels[k+2*W+1]=col}
   if(shift>.79)pixels[k+3]=colors[230]
  }
  lastFrame=studyLayer.apply(frame,frame,t,plan,0xff10090b);g.putImageData(lastFrame,0,0);return c
 }
 draw.sourceWitness=()=>({raw:frame,treated:lastFrame,backgroundWord:0xff10090b,background:"#0b0910"});
 draw.dispose=()=>{studyLayer.dispose();lastFrame=frame=depth=pixels=null;c.width=c.height=1};return draw
}

export async function loadObject(name,options={}){if(name==='mansion'&&options.interiorPassage===true)return (await import('./mansion-interior.mjs?v=solstice20')).loadMansionInterior();return wrapStudyComposition(name,await loadSourceObject(name));}
