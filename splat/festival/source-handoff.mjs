// SPDX-License-Identifier: AGPL-3.0-only
// A source-tone transfer between CURRENT rendered plates. This never moves
// the camera, invents sample ownership, or runs another clock.
const clamp=x=>Math.max(0,Math.min(1,x));

export function handoffWeight(amount,incoming,edge,outgoing,phase){
 if(amount<=0)return 0;if(amount>=1)return 1;
 // The whole plate follows the same eased fade. Keep a small lead for
 // bright edges without letting changes in local contrast punch holes.
 const lead=.42*(Math.max(incoming,edge)-.5)+.08*(.5-outgoing)+.06*(.5-phase);
 return clamp(amount+amount*(1-amount)*lead);
}
export function createSourceHandoff(factory=()=>document.createElement('canvas')){
 const make=()=>factory(),out=make(),plate=make(),mask=make(),a=make(),b=make(),g=out.getContext('2d'),p=plate.getContext('2d'),m=mask.getContext('2d'),ag=a.getContext('2d',{willReadFrequently:true}),bg=b.getContext('2d',{willReadFrequently:true});
 let key='',image;
 function draw(source,incoming,w,h,amount,owner=0,overlay=false){
  if(!source?.width||!incoming?.width)return incoming;
  if(amount<=.001)return overlay?null:source;if(amount>=.999)return incoming;
  const s=Math.min(1,112/Math.max(w,h)),W=Math.max(2,Math.ceil(w*s)),H=Math.max(2,Math.ceil(h*s));
  if(key!==[w,h,owner].join(':')){key=[w,h,owner].join(':');out.width=plate.width=w;out.height=plate.height=h;mask.width=a.width=b.width=W;mask.height=a.height=b.height=H;image=m.createImageData(W,H);}
  ag.clearRect(0,0,W,H);bg.clearRect(0,0,W,H);ag.drawImage(source,0,0,W,H);bg.drawImage(incoming,0,0,W,H);
  const A=ag.getImageData(0,0,W,H).data,B=bg.getImageData(0,0,W,H).data,lum=(bytes,i)=>(.2126*bytes[i*4]+.7152*bytes[i*4+1]+.0722*bytes[i*4+2])/255*bytes[i*4+3]/255;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const i=y*W+x,k=i*4,l=lum(B,i),v=lum(A,i),n=lum(B,y*W+Math.min(W-1,x+1)),z=lum(B,Math.min(H-1,y+1)*W+x);
   const edge=clamp(3.6*(Math.abs(l-n)+Math.abs(l-z))),pigment=clamp((l-.055)*2.3),phase=.5+.5*Math.sin(x*.13+y*.09);
   image.data[k]=image.data[k+1]=image.data[k+2]=255;image.data[k+3]=Math.round(255*handoffWeight(amount,pigment,edge,v,phase));
  }
  m.putImageData(image,0,0);p.clearRect(0,0,w,h);p.drawImage(incoming,0,0,w,h);p.globalCompositeOperation='destination-in';p.imageSmoothingEnabled=true;p.drawImage(mask,0,0,w,h);p.globalCompositeOperation='source-over';if(overlay)return plate;g.clearRect(0,0,w,h);g.drawImage(source,0,0,w,h);g.drawImage(plate,0,0);return out;
 }
 return {draw,reset(){key='';image=null;}};
}
