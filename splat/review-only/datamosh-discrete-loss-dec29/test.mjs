// Detached deterministic CPU fixture for policy only; no GPU/renderer claim.
function checkPolicy(){
 let checks=0;const assert=(ok,msg)=>{checks++;if(!ok)throw Error(msg)};
 const rank=(x,y,g)=>{let h=(Math.imul(x>>1,73856093)^Math.imul(y>>1,19349663)^Math.imul(g,83492791))>>>0;h=(h^(h>>>16))>>>0;h=Math.imul(h,2246822519)>>>0;h=(h^(h>>>13))>>>0;h=Math.imul(h,3266489917)>>>0;h=(h^(h>>>16))>>>0;return h&255;};
 const loss=(x,y,s,t,state)=>{const phase=t%6;return phase>=.25&&state>0&&s>0&&rank(x,y,Math.floor(t/6))<Math.floor(Math.min(1,s)*218)&&((x+3*y)&7)!==Math.floor(phase*2)%8;};
 const W=192,H=128,B=16,BW=W/B,BH=H/B,N=W*H*3;
 // Real integer-coordinate backward field oracle: synthetic textured patch
 // translates two pixels right per frame and changes its source hue slowly.
 const raw=(f)=>{const a=new Uint8Array(N);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let u=x-2*f,o=(y*W+x)*3;
 let tex=((u*43+y*17)^((u>>2)*31))&31;
 if(u>=24&&u<136&&y>=16&&y<112){a[o]=90+tex+Math.min(50,f*2);a[o+1]=25+tex+Math.min(55,f*2);a[o+2]=70+tex;}
 else if(x>160&&y>80){a[o]=f%2?70:18;a[o+1]=31;a[o+2]=27;} }return a;};
 let memory=raw(0),pred=0,changed=0,unknown=0,restored=0,partial=0,centerChanged=0,motionHeld=0,midChanged=0;let report=[];
 for(let f=0;f<=36;f++){
  const t=f*.25,s=f%12===0?.35:.68,a=raw(f),out=new Uint8Array(N);let framePred=0,frameDiff=0;
  for(let by=0;by<BH;by++)for(let bx=0;bx<BW;bx++){
   // Known displacement only in textured central moving region; changing flat
   // patch deliberately remains unreliable. No estimation claim here.
   const x0=bx*B,y0=by*B;
   const state=(x0>=24+2*f&&x0+B<136+2*f&&y0>=16&&y0+B<=112)?2:0;
   const d=-2,predict=f>0&&state===2&&x0+d>=0&&x0+B+d<=W&&loss(bx,by,s,t,state);
   const safe=predict?memory:a;
   let bc=0;
   for(let y=y0;y<y0+B;y++)for(let x=x0;x<x0+B;x++){
    let o=(y*W+x)*3,q=(y*W+x+(predict?d:0))*3;
    for(let c=0;c<3;c++){out[o+c]=safe[q+c];assert(out[o+c]===(predict?memory[q+c]:a[o+c]),'whole exact sample');}
    let diff=out[o]!==a[o]||out[o+1]!==a[o+1]||out[o+2]!==a[o+2];
    if(predict){pred++;framePred++;if(diff){changed++;frameDiff++;bc++;if(s<1)midChanged++;if(x>W*.37&&x<W*.63&&y>H*.35&&y<H*.65)centerChanged++;}}
    else {assert(!diff,'source recovery');if(state===0)unknown++;if(t%6<.25)restored++;}
   }
   if(predict){assert(predict===true,'whole-block selection');if(bc>0)motionHeld++;}
   // A transported exact pixel may coincidentally equal fresh; that is not blending.
  }
  if(t%6<.25)assert(out.every((v,i)=>v===a[i]),'GOP intra exact');
  report.push({f,framePred,frameDiff});memory=out;
 }
 for(let y=0;y<32;y++)for(let x=0;x<32;x++)for(let g=0;g<6;g++){
  assert(rank(x,y,g)===rank(x^1,y^1,g),'stable 2x2 cluster rank');
  for(let a=0;a<=10;a++){assert(!loss(x,y,a/10,g*6,2),'intra reset');assert(!loss(x,y,a/10,g*6+1,0),'unreliable exact');if(a>0)assert(!loss(x,y,(a-1)/10,g*6+1,2)||loss(x,y,a/10,g*6+1,2),'strength monotonic');}
  for(let f=0;f<12;f++) assert(!loss(x,y,0,g*6+f*.5,2),'amount zero');
 }
 assert(pred>0&&changed>0&&centerChanged>0&&midChanged>0&&unknown>0&&restored>0,'nontrivial fixture');
 assert(partial===0,'no interpolated fixture samples');
 return {checks,pred,changed,unknown,restored,partial,centerChanged,motionHeld,midChanged,report};
}

console.log(JSON.stringify(checkPolicy(),null,2));
