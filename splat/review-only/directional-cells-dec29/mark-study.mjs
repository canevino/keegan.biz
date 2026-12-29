/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Original guided geometric mark reconstruction; no texture atlas, history or external assets.
// Produce this fragment only with the existing exact WebGL2 effects header. Not wired to live renderer.
export const directionalCellStudyBody=`
uniform sampler2D coverageTex;
uniform float cellAmount,cellPx,cellAge;
vec2 toneAt(vec2 p,float fallback){
  vec2 sampleUV=bound(p);
  float a=texture(coverageTex,sampleUV).a;
  return vec2(a>.06?clamp(lum(texture(image,sampleUV).rgb)/a,0.,1.):fallback,a);
}
void main(){
  ivec2 px=ivec2(gl_FragCoord.xy);
  vec3 original=texelFetch(image,px,0).rgb;
  float amount=clamp(cellAmount,0.,1.);
  if(amount<=0.){outColor=vec4(original,1.);return;}
  float support=texelFetch(coverageTex,px,0).a;
  if(support<=0.){outColor=vec4(original*(1.-amount),1.);return;}
  vec2 grid=max(vec2(1.),floor(size/clamp(cellPx,8.,20.)));
  vec2 ij=floor(uv*grid), center=(ij+.5)/grid, local=fract(uv*grid)-.5;
  vec3 sum=vec3(0.);float alpha=0.;
  for(int y=0;y<3;y++)for(int x=0;x<3;x++){
    vec2 p=bound((ij+(vec2(float(x),float(y))+.5)/3.)/grid);
    sum+=texture(image,p).rgb;alpha+=texture(coverageTex,p).a;
  }
  float coverage=clamp(alpha/9.,0.,1.);
  vec3 ink=alpha>.0001?clamp(sum/alpha,0.,1.):vec3(0.);
  float tone=clamp(lum(ink),0.,1.),density=tone*sqrt(coverage);
  vec2 dx=vec2(1./grid.x,0.),dy=vec2(0.,1./grid.y);
  vec2 left=toneAt(center-dx,tone),right=toneAt(center+dx,tone),
       low=toneAt(center-dy,tone),high=toneAt(center+dy,tone);
  // Two-sided evidence: partially transparent silhouettes cannot masquerade as texture edges.
  vec2 g=vec2(min(left.y,right.y)>.12?right.x-left.x:0.,
              min(low.y,high.y)>.12?high.x-low.x:0.);
  float edge=length(g);
  vec2 tangent=edge>.015?vec2(-g.y,g.x)/edge:vec2(1.,0.);
  vec2 normal=vec2(-tangent.y,tangent.x);
  vec2 p=vec2(dot(local,tangent),dot(local,normal));
  // The family is phase-independent; a slow bounded size modulation keeps marks alive.
  float t=clamp(cellAge,0.,36.);
  float drift=1.+.065*sin(t*.52+ij.x*.46+ij.y*.31);
  float aa=.55/max(8.,min(size.x/grid.x,size.y/grid.y)),r,dist;
  if(edge>.15&&tone>.14){
    r=(.18+.23*density)*drift;
    float w=(.037+.072*density)*drift;
    dist=min(max(abs(p.x)-r,abs(p.y)-w),max(abs(p.y)-r,abs(p.x)-w));
  }else if(tone>.63){
    r=(.26+.20*density)*drift;
    dist=abs(p.x)+abs(p.y)-r;
  }else{
    r=(.070+.36*density)*drift;
    dist=length(local)-r;
  }
  float mark=1.-smoothstep(-aa,aa,dist);
  vec3 result=ink*mark*coverage*clamp(support/.12,0.,1.);
  // Preserve dark source details within lighter cells, not reconstructed light on pupils or labels.
  float actual=lum(original)/max(support,.06);
  float detail=1.-smoothstep(.22,.40,actual/max(tone,.04));
  result=mix(result,min(result,original),detail);
  outColor=vec4(mix(original,result,amount),1.);
}`;
export function directionalCellStudyFrame(age){
 if(!Number.isFinite(age)||age<0)return {age:0,amount:0};
 const t=Math.min(36,age),ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 return {age:t,amount:ease((t-2)/5)*ease((32-t)/6)};
}
export function directionalCellStudyArgs(frame,w,h,owned){
 // Only a privately validated single visible source and current coverage producer may opt in.
 // Not a substitute for the scene runtime's actual sourceReconstructionEligible and same-frame identity.
 if(owned!==true||!Number.isFinite(frame?.amount)||frame.amount<=0||!Number.isFinite(frame?.age)||!Number.isInteger(w)||!Number.isInteger(h)||w<8||h<8)return null;
 return {cellAmount:Math.max(0,Math.min(1,frame.amount)),cellAge:Math.max(0,Math.min(36,frame.age)),cellPx:Math.max(8,Math.min(20,h/42))};
}
