/* Original source/software-only review. No live renderer import or native authorisation. */
export const confidencePredictBody=`
uniform sampler2D memory,flow,previous,previousFlow;
uniform float amount,age,reach;
uniform vec2 fieldSize;
uniform int keyframe,previousFlowReady,diagnostic;
float residualAt(vec2 p,vec2 d){
 float e=0.;
 for(int j=0;j<5;j++){
  vec2 off=j==0?vec2(0.):j==1?vec2(-3.,-3.):j==2?vec2(3.,-3.):j==3?vec2(-3.,3.):vec2(3.,3.);
  vec2 loc=p+off/size;
  e+=abs(lum(sampleAt(loc))-lum(texture(previous,bound(loc+d/size)).rgb));
 }
 return e/5.;
}
bool validBlock(vec2 center,vec2 d){
 vec2 halfBlock=.5/fieldSize;
 return all(greaterThanEqual(center-halfBlock+d/size,vec2(0.)))&&all(lessThanEqual(center+halfBlock+d/size,vec2(1.)));
}
void main(){
 vec2 block=floor(uv*fieldSize),center=(block+.5)/fieldSize;
 vec3 fresh=sampleAt(uv);int state=0;vec2 d=vec2(0.);
 vec3 mv=texture(flow,center).rgb;
 vec2 cur=round((mv.xy-.5)*4.*reach);
 float zeroError=residualAt(center,vec2(0.));
 float curError=residualAt(center,cur);
 bool moving=length(cur)>0.;
 bool reliable=mv.z>=.12&&curError<.075&&(!moving||zeroError-curError>.018)&&validBlock(center,cur);
 if(reliable){state=moving?2:1;d=cur;}
 // A one-frame prior measured vector can be rescued only by a new,
 // independent match against the current and preceding *unprocessed* source.
 // No previous repaired vector is carried and no zero-motion assumption.
 if(!reliable&&previousFlowReady==1){
  vec3 past=texture(previousFlow,center).rgb;
  vec2 prior=round((past.xy-.5)*4.*reach);
  float oldError=residualAt(center,prior);
  if(past.z>=.20&&length(prior)>0.&&oldError<.04&&zeroError-oldError>.035&&validBlock(center,prior)){
   state=3;d=prior;
  }
 }
 vec2 q=uv+d/size;
 float core=length((center-vec2(.5,.5))/vec2(.19,.26));
 bool refresh=mod(block.x+3.*block.y,8.)==mod(floor(age*2.),8.);
 bool valid=all(greaterThanEqual(q,.5/size))&&all(lessThanEqual(q,1.-.5/size));
 bool predict=keyframe==0&&state>0&&core>1.&&hash(block+vec2(19.,7.))<.84&&!refresh&&valid;
 if(diagnostic==1){outColor=vec4(float(predict?state:0)/3.,(d.x+2.*reach)/(4.*reach),(d.y+2.*reach)/(4.*reach),1.);return;}
 vec3 predicted=predict?texture(memory,bound(q)).rgb:fresh;
 outColor=vec4(mix(fresh,predicted,keyframe==1?0.:clamp(amount,0.,1.)),1.);
}`;

export const fineFlowBody=`
uniform sampler2D previous;uniform vec2 fieldSize;uniform float reach;
float localCost(vec2 center,vec2 d){
 float err=0.;
 for(int j=0;j<5;j++){
  vec2 off=j==0?vec2(0.):j==1?vec2(-3.,-3.):j==2?vec2(3.,-3.):j==3?vec2(-3.,3.):vec2(3.,3.);
  vec2 p=center+off/size;
  err+=abs(lum(sampleAt(p))-lum(texture(previous,bound(p+d/size)).rgb));
 }
 return err+.018*length(d)/max(reach,1.);
}
void main(){
 vec2 center=(floor(uv*fieldSize)+.5)/fieldSize,best=vec2(0.);
 float zeroCost=localCost(center,best),cost=zeroCost,energy=0.;
 float centerLum=lum(sampleAt(center));
 for(int j=1;j<5;j++){
  vec2 off=j==1?vec2(-3.,-3.):j==2?vec2(3.,-3.):j==3?vec2(-3.,3.):vec2(3.,3.);
  energy+=abs(lum(sampleAt(center+off/size))-centerLum);
 }
 for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){
  vec2 d=vec2(float(x),float(y))*reach;
  float e=localCost(center,d);if(e<cost){cost=e;best=d;}
 }
 // Bounded second search around both zero and coarse winner.
 // At reach=8, capture 2px motion without pretending a coarse 8px hop.
 vec2 coarse=best;float stepPx=max(1.,reach*.25);
 for(int k=0;k<2;k++)for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){
  vec2 d=(k==0?vec2(0.):coarse)+vec2(float(x),float(y))*stepPx;
  d=clamp(d,vec2(-2.*reach),vec2(2.*reach));
  float e=localCost(center,d);if(e<cost){cost=e;best=d;}
 }
 float confidence=smoothstep(.015,.15,energy)*clamp(1.-cost*.8,0.,1.);
 if(length(best)>0.)confidence*=smoothstep(.012,.12,max(0.,zeroCost-cost));
 outColor=vec4(best/(4.*reach)+.5,confidence,1.);
}
`;
