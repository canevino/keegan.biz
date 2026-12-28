/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Real FACE J source-local landmark ticks. ID = original head point ordinal
// in the already-existing, verified 116112-point scan. No substitute on other scans.
const sourceAnchors=[
 [31426,-.4134765625,-.78740234375,.098095703125],
 [73869,.243505859375,-.713671875,.1388671875],
 [76957,-.031396484375,-1.010546875,-.205126953125],
 [74236,-.048486328125,-.85625,-.588671875],
 [70153,-.012109375,-.704638671875,.539013671875],
 [44001,-.493798828125,-.64873046875,-.29033203125],
 [58160,.437353515625,-.629931640625,-.320361328125]
];
const center=[-.65,-.55,1.45],lift=.14, tick=.024;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mat=(m,v)=>[m[0]*v[0]+m[3]*v[1]+m[6]*v[2],m[1]*v[0]+m[4]*v[1]+m[7]*v[2],m[2]*v[0]+m[5]*v[1]+m[8]*v[2]];
const transMat=(m,v)=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]];
const bytes=v=>[v&255,v>>>8&255,v>>>16&255];
const finite=(x,n)=>x?.length===n&&Array.from(x).every(Number.isFinite);
const norm=v=>Math.hypot(...v);
// A conservative ellipsoid visibility proxy from decoded splat support,
// using the same quaternion and raw scales as the shader. Max renderer
// compensation 1.45, 3-sigma extent, plus .008 tolerance. Only the known
// rigid frontal scout view is eligible; no claim of an exact depth buffer.
function occluder(p,attr,k){
 const q=bytes(attr[k+2]).map(v=>v/127.5-1);let w=Math.sqrt(Math.max(0,1-dot(q,q))),n=Math.max(.001,Math.sqrt(w*w+dot(q,q)));w/=n;for(let i=0;i<3;i++)q[i]/=n;
 const ext=bytes(attr[k+1]).map(v=>Math.exp(v/16-10)*4.35+.008);
 const axes=[[1,0,0],[0,1,0],[0,0,1]].map((v,i)=>mul(add(v,mul(cross(q,add(cross(q,v),mul(v,w))),2)),1/ext[i]));
 return {p,axes};
}
function withinCone(p,mark,r){
 const dy=mark[1]-p[1];return dy+r>=-.01&&Math.abs(p[0]-mark[0])<Math.max(0,dy)*.8+1.8*r+.08&&Math.abs(p[2]-mark[2])<Math.max(0,dy)*.8+1.8*r+.08;
}
export function buildLandmarkModel(positions,attr){
 if(!positions||!attr||positions.length!==attr.length||positions.length%4)return null;
 let ordinal=0;const model=sourceAnchors.map(([id,...local])=>({id,local,probe:null,blockers:[]}));
 for(let k=0;k<attr.length;k+=4){
  if((attr[k+3]&1536)!==512)continue;
  const id=ordinal++;const anchor=model.find(a=>a.id===id);
  if(!anchor)continue;
  const p=Array.from(positions.subarray(k,k+3)).map((v,i)=>v-center[i]);
  if(!finite(p,3)||norm(sub(p,anchor.local))>.00025||(attr[k]>>>24)===0)return null;
  anchor.probe=[p[0],p[1]-lift,p[2]];
 }
 if(ordinal!==116112||model.some(a=>!a.probe))return null;
 for(let k=0;k<attr.length;k+=4){
  if((attr[k+3]&1536)!==512||(attr[k]>>>24)===0)continue;
  const p=[positions[k]-center[0],positions[k+1]-center[1],positions[k+2]-center[2]],r=positions[k+3]*4.35+.008;
  if(!finite(p,3)||!Number.isFinite(r)||r<0)return null;
  let item=null;
  for(const a of model)if(withinCone(p,a.probe,r)){item??=occluder(p,attr,k);a.blockers.push(item);}
 }
 if(model.some(a=>a.blockers.length>2500))return null;
 return model;
}
export function landmarkOccluded(p,eye,blockers){
 const direction=sub(eye,p);
 if(direction[1]>=-.6||Math.abs(direction[0])>-.8*direction[1]||Math.abs(direction[2])>-.8*direction[1])return true;
 for(const b of blockers){
  const offset=sub(p,b.p),o=b.axes.map(v=>dot(v,offset)),d=b.axes.map(v=>dot(v,direction)),t=clamp(-dot(o,d)/Math.max(1e-12,dot(d,d)),0,1);
  if(dot(add(o,mul(d,t)),add(o,mul(d,t)))<=1)return true;
 }
 return false;
}
function validPose(p){
 if(!p||!finite(p.eye,3)||!finite(p.offset,3)||!finite(p.rotation,9)||!finite(p.right,3)||!finite(p.up,3)||!finite(p.forward,3)||!finite(p.focal,2)||!finite(p.viewport,2)||!Number.isFinite(p.scale)||p.scale<.1||p.scale>3||p.viewport.some(v=>v<1)||p.focal.some(v=>v<=0))return false;
 const rs=[[p.rotation[0],p.rotation[1],p.rotation[2]],[p.rotation[3],p.rotation[4],p.rotation[5]],[p.rotation[6],p.rotation[7],p.rotation[8]]],bs=[p.right,p.up,p.forward];
 return [rs,bs].every(v=>v.every((a,i)=>Math.abs(norm(a)-1)<.003&&v.every((b,j)=>i===j||Math.abs(dot(a,b))<.003)));
}
export function projectLandmark(local,p){
 const world=add(add(center,p.offset),mul(mat(p.rotation,local),p.scale)),v=sub(world,p.eye),z=dot(v,p.forward);
 if(!Number.isFinite(z)||z<.035*Math.max(.12,p.scale)||z>32)return null;
 const x=p.viewport[0]/2+p.focal[0]*dot(v,p.right)/z,y=p.viewport[1]/2+p.focal[1]*dot(v,p.up)/z;
 return Number.isFinite(x)&&Number.isFinite(y)&&x>=6&&y>=6&&x<=p.viewport[0]-6&&y<=p.viewport[1]-6?[x,y,z]:null;
}
function strokes(mark){
 // Short local 3D axes projected at the actual calibrated source point,
 // lifted .14 canonical units in the known front direction. Gaps retain detail.
 const q=mark.probe,x=[tick,0,0],z=[0,0,tick],i=.32;
 return [[sub(q,x),sub(q,mul(x,i))],[add(q,mul(x,i)),add(q,x)],[sub(q,z),sub(q,mul(z,i))],[add(q,mul(z,i)),add(q,z)]];
}
function visibleStroke(seg,eye,blockers){
 // Support ellipsoids are inflated by .008. Four interior ray samples
 // on each short stroke avoid silently drawing across an occupied support.
 for(let i=0;i<=4;i++){const t=i/4,q=add(seg[0],mul(sub(seg[1],seg[0]),t));if(landmarkOccluded(q,eye,blockers))return false;}
 return true;
}
export function landmarkVertices(model,p){
 if(!model||!validPose(p))return {count:0,vertices:[],ids:[]};
 const localEye=mul(transMat(p.rotation,sub(sub(p.eye,center),p.offset)),1/p.scale);
 // Only this shallow front camera cone has a calibrated rigid support proxy.
 if(localEye[1]>-1.6||Math.abs(localEye[0])>-.48*localEye[1]||Math.abs(localEye[2])>-.48*localEye[1])return {count:0,vertices:[],ids:[]};
 const out=[],ids=[],[W,H]=p.viewport;
 const point=(x,y)=>[2*x/W-1,2*y/H-1];
 function line(a,b){const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);if(l<.7)return;
  const h=clamp(H/540,.75,1.6),ox=-dy*h/l,oy=dx*h/l;
  const u=point(a[0]-ox,a[1]-oy),v=point(a[0]+ox,a[1]+oy),w=point(b[0]-ox,b[1]-oy),z=point(b[0]+ox,b[1]+oy);
  out.push(...u,...v,...w,...w,...v,...z);}
 for(const mark of model){
  const segs=strokes(mark);
  if(landmarkOccluded(mark.probe,localEye,mark.blockers)||!segs.every(s=>visibleStroke(s,localEye,mark.blockers)))continue;
  const projected=segs.map(seg=>seg.map(q=>projectLandmark(q,p)));
  if(projected.some(pair=>pair.some(v=>!v)))continue;
  const before=out.length;for(const [a,b] of projected)line(a,b);
  if(out.length>before)ids.push(mark.id);
 }
 return {count:ids.length,vertices:out,ids};
}
// Semantic monoline tags, real local geometry aligned with the calibrated
// facial front plane (NOT a screen-facing billboard). Each glyph is tethered
// to exactly one measured anchor, never a line joining disconnected parts.
const localGlyphs={
 31426:[[[0,1],[0,0]],[[0,0],[1,0]]], // L: left-eye
 73869:[[[0,0],[0,1]],[[0,1],[.67,1]],[[.67,1],[1,.76]],[[1,.76],[.67,.52]],[[.67,.52],[0,.52]],[[.48,.52],[1,0]]], // R: right-eye
 76957:[[[0,0],[0,1]],[[0,1],[1,0]],[[1,0],[1,1]]], // N: nose
 74236:[[[0,0],[0,1]],[[0,1],[.5,.42]],[[.5,.42],[1,1]],[[1,1],[1,0]]], // M: mouth
 70153:[[[0,0],[0,1]],[[0,1],[1,1]],[[0,.56],[.74,.56]]], // F: forehead
 44001:[[[1,1],[.28,1]],[[.28,1],[0,.73]],[[0,.73],[0,.27]],[[0,.27],[.28,0]],[[.28,0],[1,0]]], // C: cheek
 58160:[[[1,1],[.28,1]],[[.28,1],[0,.73]],[[0,.73],[0,.27]],[[0,.27],[.28,0]],[[.28,0],[1,0]]]
};
function labelStrokes(mark){
 const glyph=localGlyphs[mark.id];if(!glyph)return [];
 const local=([x,y])=>add(mark.probe,[(x-.5)*.060,0,(y-.5)*.088]);
 return glyph.map(e=>e.map(local));
}
function visibleLabelStroke(seg,eye,blockers){
 const d=sub(seg[1],seg[0]),n=Math.max(1,Math.ceil(norm(d)/.010));
 for(let i=0;i<=n;i++)if(landmarkOccluded(add(seg[0],mul(d,i/n)),eye,blockers))return false;
 return true;
}
export function landmarkLabelVertices(model,p){
 if(!model||!validPose(p))return {count:0,vertices:[],ids:[],tags:[]};
 const localEye=mul(transMat(p.rotation,sub(sub(p.eye,center),p.offset)),1/p.scale);
 if(localEye[1]>-1.6||Math.abs(localEye[0])>-.48*localEye[1]||Math.abs(localEye[2])>-.48*localEye[1])return {count:0,vertices:[],ids:[],tags:[]};
 const out=[],ids=[],tags=[],boxes=[],[W,H]=p.viewport;
 const point=(x,y)=>[2*x/W-1,2*y/H-1],legend={31426:'L',73869:'R',76957:'N',74236:'M',70153:'F',44001:'C',58160:'C'};
 function line(a,b){const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);if(l<.7)return false;
  const h=clamp(H/660,.62,1.35),ox=-dy*h/l,oy=dx*h/l;
  const u=point(a[0]-ox,a[1]-oy),v=point(a[0]+ox,a[1]+oy),w=point(b[0]-ox,b[1]-oy),z=point(b[0]+ox,b[1]+oy);
  out.push(...u,...v,...w,...w,...v,...z);return true;}
 for(const mark of model){
  const segs=labelStrokes(mark);
  // Every visible letter comes entirely from its corresponding measured
  // source anchor and passes the stricter ray test across all strokes.
  if(!segs.length||landmarkOccluded(mark.probe,localEye,mark.blockers)||!strokes(mark).every(s=>visibleStroke(s,localEye,mark.blockers))||!segs.every(s=>visibleLabelStroke(s,localEye,mark.blockers)))continue;
  const projected=segs.map(s=>s.map(q=>projectLandmark(q,p)));
  if(projected.some(pair=>pair.some(v=>!v)))continue;
  const coords=projected.flat(),xs=coords.map(v=>v[0]),ys=coords.map(v=>v[1]);
  const box=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
  // Never draw unreadably small glyphs or overlap separate landmark labels.
  if(box[2]-box[0]<4.5||box[3]-box[1]<6.5||boxes.some(b=>box[0]<b[2]+3&&box[2]>b[0]-3&&box[1]<b[3]+3&&box[3]>b[1]-3))continue;
  if(projected.some(([a,b])=>Math.hypot(b[0]-a[0],b[1]-a[1])<.7))continue;
  for(const [a,b] of projected)line(a,b);
  boxes.push(box);ids.push(mark.id);tags.push(legend[mark.id]);
 }
 return {count:ids.length,vertices:out,ids,tags};
}
export function createLandmarkRenderer(gl,link){
 let program=null,vao=null,buffer=null,failed=false;
 const vs='#version 300 es\nlayout(location=0) in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
 const fs='#version 300 es\nprecision highp float;uniform float amount;out vec4 color;void main(){color=vec4(vec3(.89,1.,.13)*amount,amount);}';
 function render(frame,amount){
  if(failed||!(frame?.vertices?.length)||!Number.isFinite(amount)||amount<=0)return false;
  try{
   if(!program){program=link(vs,fs);vao=gl.createVertexArray();buffer=gl.createBuffer();if(!vao||!buffer)throw Error('Landmark geometry buffer unavailable');}
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.enable(gl.BLEND);gl.useProgram(program);gl.bindVertexArray(vao);
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(frame.vertices),gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
   gl.uniform1f(gl.getUniformLocation(program,'amount'),clamp(amount,0,1));gl.drawArrays(gl.TRIANGLES,0,frame.vertices.length/2);
   return true;
  }catch(e){failed=true;console.warn('Landmark geometry unavailable',e);return false;}
  finally{gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null);}
 }
 return {render,available:()=>!failed};
}
