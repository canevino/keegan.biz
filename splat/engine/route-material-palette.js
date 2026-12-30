// Stable source-measured room palette, exact DC pigment conversion and approved weighted nearest source roles.
const clamp=x=>Math.max(0,Math.min(1,x)),luma=c=>.2126*c[0]+.7152*c[1]+.0722*c[2],hex=c=>c.map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');
const cost=(a,b)=>{const d=a.map((v,i)=>v-b[i]);return .75*d[0]**2+1.1*d[1]**2+.65*d[2]**2+1.4*luma(d)**2;};
export function measuredRouteRoomYarns(attr,count){
 if(!(attr instanceof Uint32Array)||attr.length%4||![6,8].includes(count))return null;
 const points=[];for(let j=0;j<attr.length/4;j+=97){const k=j*4,b=attr[k+3],a=attr[k]>>>24,g=b&255;if((g!==0&&g!==2)||(b&(256|512|1024|2048))||a<96)continue;
 const rgb=[0,8,16].map(shift=>clamp(.5+(((attr[k]>>>shift)&255)/255-.5)*(.2820948/.15)));points.push({rgb,weight:a/255});}
 if(points.length<count*8)return null;points.sort((a,b)=>luma(a.rgb)-luma(b.rgb)||hex(a.rgb).localeCompare(hex(b.rgb)));
 const total=points.reduce((n,p)=>n+p.weight,0),q=i=>{let x=total*(i+.5)/count;return points.find(p=>(x-=p.weight)<=0)?.rgb||points.at(-1).rgb;};
 let means=Array.from({length:count},(_,i)=>q(i));for(let pass=0;pass<5;pass++){const sums=Array.from({length:count},()=>[0,0,0,0]);for(const p of points){let k=0,v=Infinity;for(let i=0;i<count;i++){const d=cost(p.rgb,means[i]);if(d<v){v=d;k=i;}}for(let i=0;i<3;i++)sums[k][i]+=p.weight*p.rgb[i];sums[k][3]+=p.weight;}means=means.map((m,i)=>sums[i][3]>0?sums[i].slice(0,3).map(x=>x/sums[i][3]):m);}
 const hue=c=>{const [r,g,b]=c,M=Math.max(...c),m=Math.min(...c),d=M-m;if(d<.001||M<.2||d/M<.28)return -1;let h=M===r?(g-b)/d:M===g?2+(b-r)/d:4+(r-g)/d;return (h+6)%6/6;};
 const pools=[[],[],[],[],[],[]];for(const p of points){const h=hue(p.rgb);if(h>=0)pools[Math.floor(h*6)%6].push(p);}
 const support=Math.max(8,Math.ceil(points.length*.001)),rank=pools.map((p,i)=>({p,i,w:p.reduce((n,v)=>n+v.weight,0)})).filter(x=>x.p.length>=support).sort((a,b)=>b.w-a.w),chosen=[];
 for(const x of rank){if(chosen.length>=2)break;if(chosen.some(y=>Math.min(Math.abs(y.i-x.i),6-Math.abs(y.i-x.i))<=1))continue;chosen.push(x);}
 const reserved=new Set();for(const z of chosen){const sum=z.p.reduce((a,p)=>a.map((v,i)=>v+p.rgb[i]*p.weight),[0,0,0]),m=sum.map(v=>v/z.w);let nearest=1,best=Infinity;for(let i=1;i<means.length-1;i++){if(reserved.has(i))continue;const d=cost(means[i],m);if(d<best){nearest=i;best=d;}}means[nearest]=m;reserved.add(nearest);}
 const out=[];for(const m of means.sort((a,b)=>luma(a)-luma(b))){let best=null,d=Infinity;for(const p of points){const h=hex(p.rgb);if(out.includes(h))continue;const v=cost(p.rgb,m);if(v<d){best=h;d=v;}}if(!best)return null;out.push(best);}return Object.freeze(out);
}
