import {makeJerseyAtlas,jerseyGrid} from '../nye-preview/jersey-atlas.js';
import {plan} from './architecture-deform-policy.mjs?v=solstice13';
const palettes={berlin:['14202a','2d554d','739779','b8aa75','c46d50','eee6ca'],headlamp:['151831','494b72','8b4d60','d19965','efc781','f4ead0']},B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const clamp=x=>Math.max(0,Math.min(1,x)),lum=(r,g,b)=>(.2126*r+.7152*g+.0722*b)/255,mix=(a,b,t)=>Math.round(a+(b-a)*t);
export function createStudyOptics(kind,w,h,{factory=()=>document.createElement('canvas'),ImageDataCtor=ImageData}={}){
 const roles=palettes[kind];if(!roles)throw Error('invalid source study');const rgb=roles.map(x=>[0,2,4].map(i=>parseInt(x.slice(i,i+2),16))),pitch=Math.max(6,Math.round(Math.min(w,h)/64)),atlas=makeJerseyAtlas(pitch,roles,factory),grid=jerseyGrid(w,h,pitch),tmp=factory();tmp.width=w;tmp.height=h;const g=tmp.getContext('2d',{willReadFrequently:true});
 function apply(im,t,sourceOnly=false){if(im.width!==w||im.height!==h)throw Error('unexpected actual source dimensions');const p=plan(t);if(sourceOnly||t===0||t===26)return {image:im,movedRGB:0,runs:0,weights:p};const out=new Uint8ClampedArray(im.data),a=im.data;let moved=0,runs=0;
   // Actual alpha-contained transport: no invented image/geometry in gaps. Horizontal hall courses; vertical lamp courses.
   if(p.sort>.015){const major=kind==='berlin'?h:w,minor=kind==='berlin'?w:h,at=(j,k)=>kind==='berlin'?(j*w+k)*4:(k*w+j)*4;for(let j=0;j<major;j++){let k=0;while(k<minor){if(a[at(j,k)+3]!==255){k++;continue;}let stop=k+1;while(stop<minor&&a[at(j,stop)+3]===255)stop++;for(let start=k;start<stop;){let n=Math.min(stop-start,14+Math.floor(18*(.5+.5*Math.sin(j*.12+start*.07+t*.25))));if(n>=10&&Math.sin(j*.23+t*.4)>.05){const v=Array.from({length:n},(_,i)=>at(j,start+i));v.sort((i,j)=>lum(a[i],a[i+1],a[i+2])-lum(a[j],a[j+1],a[j+2]));if(j%3===0)v.reverse();for(let l=0;l<n;l++)for(let c=0;c<3;c++)out[at(j,start+l)+c]=mix(a[at(j,start+l)+c],a[v[l]+c],p.sort);moved+=n;runs++;}start+=n;}k=stop;}}}
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(!a[i+3]){out[i]=out[i+1]=out[i+2]=0;continue;}const l=lum(out[i],out[i+1],out[i+2]),r=Math.max(0,Math.min(5,Math.floor(l*5+(B[(y%4)*4+x%4]/16-.5)*.85+.45))),q=rgb[r];for(let j=0;j<3;j++)out[i+j]=mix(out[i+j],q[j],.82*p.dither);}
   if(p.knit>.02){g.clearRect(0,0,w,h);const z=grid.placement;for(let i=z.length-4;i>=0;i-=4){const x=z[i],y=z[i+1],px=Math.round(x+pitch),py=Math.round(y+pitch);if(px<0||px>=w||py<0||py>=h)continue;const k=(py*w+px)*4;if(a[k+3]<96)continue;const role=Math.max(0,Math.min(5,Math.floor(lum(a[k],a[k+1],a[k+2])*6)));g.drawImage(atlas.canvas,1+z[i+2]*atlas.stride,1+role*atlas.stride,atlas.tileWidth,atlas.tileWidth,x,y,atlas.tileWidth,atlas.tileWidth);}
    const k=g.getImageData(0,0,w,h).data;for(let i=0;i<k.length;i+=4)if(a[i+3]&&k[i+3])for(let j=0;j<3;j++)out[i+j]=mix(out[i+j],k[i+j],p.knit*k[i+3]/255);}
   if(p.glyph>.02){g.putImageData(new ImageDataCtor(out,w,h),0,0);g.font=`${pitch+2}px monospace`;g.textBaseline='middle';g.globalAlpha=p.glyph;for(let y=0;y<h;y+=pitch)for(let x=0;x<w;x+=pitch){const i=(y*w+x)*4;if(a[i+3]!==255)continue;const l=lum(a[i],a[i+1],a[i+2]);g.fillStyle=l>.54?'#'+roles[5]:'#'+roles[1];g.fillText(' .:+=#%@'[Math.min(7,Math.floor(l*8))],x,y);}g.globalAlpha=1;const o=g.getImageData(0,0,w,h).data;for(let i=0;i<a.length;i+=4)if(a[i+3])for(let j=0;j<3;j++)out[i+j]=o[i+j];}
   for(let i=0;i<a.length;i+=4){out[i+3]=a[i+3];if(!a[i+3])out[i]=out[i+1]=out[i+2]=0;}
   return {image:new ImageDataCtor(out,w,h),movedRGB:moved,runs,weights:p};
 }
 return {apply};
}

// Interior-specific industrial photogravure. Actual measured room pixels only;
// authentic gaps remain exact negative field and no source depth/alpha changes.
// A different optical grammar than object cross-thread masks: ordered ink,
// contiguous directional rank, then architectural glyph halftone. Host time only.
export function createBerlinInteriorOptics(w,h,{ImageDataCtor=ImageData}={}){
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),s=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},pulse=(a,b,c,d,x)=>s(a,b,x)*(1-s(c,d,x)),L=(a,i)=>(.2126*a[i]+.7152*a[i+1]+.0722*a[i+2])/255;
 const colors=[[10,20,23],[17,40,47],[32,85,86],[67,132,125],[209,171,90],[239,224,176]],cool=[[10,20,23],[23,39,58],[39,79,120],[75,142,163],[186,210,199],[243,231,195]],hot=[[10,20,23],[40,29,28],[103,55,42],[172,92,56],[217,168,90],[248,232,180]],glyphs=[0,4,10,14,17,21,27,31];
 const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],N=w*h,lum=new Float32Array(N),tone=new Float32Array(N),ids=new Int32Array(12);
 function apply(raw,t,lease){
  if(t<=0||t>=26||lease?.studyOptics===false)return raw;
  const a=raw.data,out=new Uint8ClampedArray(a),u=t/26,e=pulse(0,.115,.925,1,u),rank=pulse(.15,.32,.52,.72,u)*.82,glyph=pulse(.42,.60,.84,.985,u)*.85,
   coolW=pulse(.14,.34,.55,.76,u),hotW=s(.70,.90,u)*.82,pitch=Math.max(5,Math.round(Math.min(w,h)/55*(lease?.studyTreatment?.gauge??1)));
  for(let i=0;i<N;i++)lum[i]=tone[i]=a[i*4+3]?L(a,i*4):0;
  // Rank transfer in actual contiguous captured rows only, never across missing wall.
  if(rank>.02)for(let y=0;y<h;y++){let x=0;while(x<w){while(x<w&&!a[(y*w+x)*4+3])x++;let end=x;while(end<w&&a[(y*w+end)*4+3])end++;for(let k=x;k+12<=end;k+=12){for(let j=0;j<12;j++)ids[j]=k+j;for(let j=1;j<12;j++){const v=ids[j];let b=j;while(b>0&&lum[y*w+ids[b-1]]>lum[y*w+v]){ids[b]=ids[b-1];b--;}ids[b]=v;}const lo=lum[y*w+ids[0]],hi=lum[y*w+ids[11]],q=rank*s(.05,.22,hi-lo);for(let j=0;j<12;j++){let i=y*w+k+j,z=y*w+ids[y%3===0?11-j:j];tone[i]=lum[i]+(lum[z]-lum[i])*q;}}x=Math.max(end,x+1);}}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,k=i*4;if(!a[k+3])continue;
   const l=tone[i],q=s(.08,.87,l),d=(bayer[(y&3)*4+(x&3)]-7.5)/16,quant=clamp(Math.floor(q*5+.5+d*.94),0,5),f=colors[quant],c=cool[quant],v=hot[quant];
   // Dramatic source tone plate: selectively cool interior or amber end accents,
   // maintain honest black capture holes and genuine beam/window contrast.
   const glyphX=x%pitch,glyphY=y%pitch,cx=Math.min(w-1,x-glyphX+Math.floor(pitch/2)),cy=Math.min(h-1,y-glyphY+Math.floor(pitch/2)),m=cy*w+cx;
   const gx=Math.floor(glyphX*6/pitch)-1,gy=Math.floor(glyphY*8/pitch)-1,role=clamp(Math.floor(s(.11,.87,lum[m])*7.9),0,7),line=gx>=0&&gx<5&&gy>=0&&gy<7?((glyphs[role]>>((gx+gy)%5))&1):0,gm=a[m*4+3]?glyph*s(.16,.58,lum[m])*.88:0;
   for(let j=0;j<3;j++){const ink=(f[j]+(c[j]-f[j])*coolW)*(1-hotW)+v[j]*hotW,mark=line?colors[5][j]:colors[0][j],v0=ink+(mark-ink)*gm;out[k+j]=Math.round(a[k+j]+(v0-a[k+j])*e);}
  }
  return new ImageDataCtor(out,w,h);
 }
 return {apply};
}
