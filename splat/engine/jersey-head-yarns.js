/* Stable measured yarn roles from original captured head pigment only. SPDX-License-Identifier: AGPL-3.0-only */
const clamp=x=>Math.max(0,Math.min(1,x));
const luma=c=>.2126*c[0]+.7152*c[1]+.0722*c[2];
const cost=(a,b)=>{const d=a.map((v,i)=>v-b[i]);return .75*d[0]**2+1.1*d[1]**2+.65*d[2]**2+1.4*luma(d)**2;};
const hex=c=>c.map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');
export function measuredHeadYarns(attr,count){
 if(!(attr instanceof Uint32Array)||attr.length%4||![4,6,8].includes(count))return null;
 const points=[];
 // Stable sparse sampling, at most ~5k for a current full scan; never paired
 // reveal, room, can, core or generated points. DC conversion is exact GLSL.
 for(let j=0;j<attr.length/4;j+=23){
  const k=4*j,b=attr[k+3],a=attr[k]>>>24;
  if((b&255)!==0||!(b&512)||(b&1024)||a<96)continue;
  const rgb=[0,8,16].map(shift=>clamp(.5+(((attr[k]>>>shift)&255)/255-.5)*(.2820948/.15)));
  points.push({rgb,weight:a/255});
 }
 if(points.length<count*8)return null;
 points.sort((a,b)=>luma(a.rgb)-luma(b.rgb)||hex(a.rgb).localeCompare(hex(b.rgb)));
 const total=points.reduce((n,p)=>n+p.weight,0),q=i=>{let x=total*(i+.5)/count;return points.find(p=>(x-=p.weight)<=0)?.rgb||points.at(-1).rgb;};
 let means=Array.from({length:count},(_,i)=>q(i));
 for(let pass=0;pass<5;pass++){
  const sums=Array.from({length:count},()=>[0,0,0,0]);
  for(const p of points){let k=0,v=Infinity;for(let i=0;i<count;i++){const d=cost(p.rgb,means[i]);if(d<v){v=d;k=i;}}for(let i=0;i<3;i++)sums[k][i]+=p.weight*p.rgb[i];sums[k][3]+=p.weight;}
  means=means.map((m,i)=>sums[i][3]>0?sums[i].slice(0,3).map(x=>x/sums[i][3]):m);
 }
 const out=[];
 for(const m of means.sort((a,b)=>luma(a)-luma(b))){let best=null,d=Infinity;for(const p of points){const h=hex(p.rgb);if(out.includes(h))continue;const v=cost(p.rgb,m);if(v<d){best=h;d=v;}}if(!best)return null;out.push(best);}
 return Object.freeze(out);
}
