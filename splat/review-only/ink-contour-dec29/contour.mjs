/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Detached contour proof: strict source ownership, two separate inward analog ink rails.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const dirs=[[1,0],[-1,0],[0,1],[0,-1],[.70710678,.70710678],[-.70710678,.70710678],[.70710678,-.70710678],[-.70710678,-.70710678]];
const validCount=n=>Number.isSafeInteger(n)&&n>0;
export function rawHeadRange(files){
 if(!Array.isArray(files)||files.length<2||files.filter(f=>f?.head===true).length!==1)return null;
 const h=files.at(-1);
 if(h?.head!==true||h.group!==0||h.count!==116112||typeof h.file!=='string'||!/\/assets\/maverick-head\.spz\?v=9aa8033da414$/.test(h.file)||!files.every(f=>validCount(f?.count)))return null;
 const start=files.slice(0,-1).reduce((n,f)=>n+f.count,0);
 return Number.isSafeInteger(start)&&start>0&&start+h.count<0x01000000?[start,start+h.count]:null;
}
export function captureContourReceipt(m,files,identity,uploadOK){
 const r=rawHeadRange(files),z=['roomVisible','repairVisible','lightVisible','copyVisible','objectVisible','peelBaseVisible','peelCoreVisible','peelPrepared'];
 if(!uploadOK||!r||!m||!identity||!validCount(m.visible)||m.visible>r[1]-r[0]||m.headVisible!==m.visible||m.peelShellVisible!==m.visible||z.some(k=>m[k]!==0)||!Array.isArray(m.objectSlots)||m.objectSlots.length!==4||m.objectSlots.some(n=>n!==0)||!(m.ids instanceof Uint32Array)||m.ids.length!==m.visible||identity.visible!==m.visible||identity.seq!==m.seq||!Number.isInteger(identity.epoch)||!Number.isInteger(m.seq)||!identity.worker||!identity.buffer||!identity.step||!identity.run||!identity.scene||!identity.coverage)return null;
 const seen=new Uint8Array(r[1]-r[0]);for(const id of m.ids){if(id<r[0]||id>=r[1]||seen[id-r[0]])return null;seen[id-r[0]]=1;}
 return Object.freeze({...identity,files,range:Object.freeze(r)});
}
export function contourReceiptFresh(receipt,identity){
 return !!receipt&&!!identity&&identity.pending===false&&identity.discard===false&&identity.restarting===false&&identity.contextLost===false&&identity.validTargets===true&&['worker','buffer','step','run','epoch','seq','visible','files','scene','coverage'].every(k=>receipt[k]===identity[k]);
}
// Search only inward thickness: eight directions and four linear edge crossings max 32 reads after center.
// Image-edge behavior clamps, never synthesizes the edge of the screen.
export function contourDistance(sample,x,y,pitch){
 if(typeof sample!=='function'||![x,y,pitch].every(Number.isFinite)||pitch<.8||pitch>1.7)return null;
 const a=sample(x,y);if(!Number.isFinite(a)||a<0||a>1)return null;
 if(a<=.065)return {a,d:0};
 let d=6;
 for(const [dx,dy] of dirs){let prior=a,r0=0;
  for(let k=1;k<=4;k++){const r=k*1.4,b=sample(x+dx*r*pitch,y+dy*r*pitch);
   if(!Number.isFinite(b)||b<0||b>1)return null;
   if(b<=.065){d=Math.min(d,mix(r0,r,clamp((prior-.065)/Math.max(prior-b,.00001),0,1)));break;}
   prior=b;r0=r;
  }
 }
 return {a,d};
}
export function contourRails(x,y,pitch,d){
 const qx=x/pitch,qy=y/pitch;
 const common=.19*Math.sin(qx*.147+qy*.093)+.075*Math.sin(qx*.49-qy*.31);
 const extra=.10*Math.sin(qx*.21-qy*.17),c1=1.05+common,c2=3.45+common+extra;
 const dry=.72+.28*(.5+.5*Math.sin(qx*.81+qy*.37+Math.sin(qy*.19)*2.));
 return {c1,c2,railA:(1-smooth(.21,.72,Math.abs(d-c1)))*dry,railB:(1-smooth(.24,.76,Math.abs(d-c2)))*dry};
}
export function shadeContour(original,edge,x,y,pitch,amount){
 if(!Array.isArray(original)||original.length!==3||original.some(v=>!Number.isFinite(v)||v<0||v>1))return null;
 if(!edge||!Number.isFinite(edge.a)||!Number.isFinite(edge.d)||edge.a<=.065||edge.a>1||edge.d<0||edge.d>6||![x,y,pitch,amount].every(Number.isFinite)||pitch<.8||pitch>1.7||amount<=0)return original.slice();
 const {railA,railB}=contourRails(x,y,pitch,edge.d);
 const l=original[0]*.2126+original[1]*.7152+original[2]*.0722;
 const contrast=smooth(.18,.55,l),inkA=[.89,.82,.65].map((v,i)=>mix(v,[.08,.06,.09][i],contrast));
 const inkB=[.76,.075,.16];
 const amountA=clamp(amount,0,1)*edge.a*.86*railA,amountB=clamp(amount,0,1)*edge.a*.89*railB;
 return original.map((v,i)=>mix(mix(v,inkA[i],amountA),inkB[i],amountB));
}
export const contourFSBody=`
uniform sampler2D coverageTex;uniform float inkAmount;
float occ(vec2 p){return texture(coverageTex,bound(p/size)).a;}
float inwardDistance(vec2 p,float pitch,float a){
 float nearest=6.;
 for(int i=0;i<8;i++){
  vec2 dir=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):i==3?vec2(0,-1):i==4?vec2(.70710678,.70710678):i==5?vec2(-.70710678,.70710678):i==6?vec2(.70710678,-.70710678):vec2(-.70710678,-.70710678);
  float prior=a,r0=0.;
  for(int k=1;k<=4;k++){float r=float(k)*1.4,b=occ(p+dir*r*pitch);
   if(b<=.065){nearest=min(nearest,mix(r0,r,clamp((prior-.065)/max(prior-b,.00001),0.,1.)));break;}
   prior=b;r0=r;
  }
 }
 return nearest;
}
void main(){
 ivec2 px=ivec2(gl_FragCoord.xy);vec3 original=texelFetch(image,px,0).rgb;
 float a=texelFetch(coverageTex,px,0).a,amount=clamp(inkAmount,0.,1.);
 if(amount<=0.||a<=.065){outColor=vec4(original,1.);return;}
 float pitch=clamp(size.y/540.,.8,1.7),d=inwardDistance(gl_FragCoord.xy,pitch,a);
 vec2 q=gl_FragCoord.xy/pitch;
 float common=.19*sin(q.x*.147+q.y*.093)+.075*sin(q.x*.49-q.y*.31);
 float extra=.10*sin(q.x*.21-q.y*.17),c1=1.05+common,c2=3.45+common+extra;
 float dry=.72+.28*(.5+.5*sin(q.x*.81+q.y*.37+sin(q.y*.19)*2.));
 float railA=(1.-smoothstep(.21,.72,abs(d-c1)))*dry,railB=(1.-smoothstep(.24,.76,abs(d-c2)))*dry;
 if(railA<=0.&&railB<=0.){outColor=vec4(original,1.);return;}
 vec3 inkA=mix(vec3(.89,.82,.65),vec3(.08,.06,.09),smoothstep(.18,.55,lum(original))),inkB=vec3(.76,.075,.16);
 vec3 result=mix(mix(original,inkA,amount*a*.86*railA),inkB,amount*a*.89*railB);
 outColor=vec4(result,1.);
}`;
