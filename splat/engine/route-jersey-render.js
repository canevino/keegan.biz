/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
import {makeJerseyAtlas,jerseyGrid,jerseyPalette} from './jersey-atlas.js?v=r5-5451504bf16b';
const roleFS=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform sampler2D sourceTex;uniform ivec2 origin,viewSize;uniform float pitch;uniform vec3 yarn[8];uniform int yarnCount;
out vec4 outColor;
vec4 sampleScene(vec2 p){
 if(any(lessThan(p,vec2(0.)))||any(greaterThanEqual(p,vec2(viewSize))))return vec4(0.);
 return texelFetch(sourceTex,ivec2(int(floor(p.x)),viewSize.y-1-int(floor(p.y))),0);
}
void main(){
 ivec2 c=ivec2(gl_FragCoord.xy)-origin;
 vec2 center=vec2(viewSize)*.5+vec2(float(c.x),float(c.y)*.75)*pitch;
 vec2 d=vec2(.27,.27*.75)*pitch;
 vec4 s=2.*sampleScene(center)+sampleScene(center+vec2(d.x,0.))+sampleScene(center-vec2(d.x,0.))+sampleScene(center+vec2(0.,d.y))+sampleScene(center-vec2(0.,d.y));
 if(s.a<1.5){outColor=vec4(0.,s.a/6.,0.,1.);return;}
 vec3 rgb=min(vec3(1.),s.rgb/s.a);float best=1e20;int role=-1;
 for(int i=0;i<8;i++){if(i>=yarnCount)break;vec3 e=rgb-yarn[i];float l=dot(e,vec3(.2126,.7152,.0722));float cost=dot(e*e,vec3(.75,1.1,.65))+1.4*l*l;if(cost<best){best=cost;role=i;}}
 outColor=vec4(float(role+1)/255.,s.a/6.,0.,1.);
}`;
const compositeFS=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp isampler2D;
uniform sampler2D sourceTex,roleTex,atlasTex;uniform isampler2D placementTex;
uniform ivec2 origin,viewSize,gridSize;uniform int stride,tileWidth;uniform float pitch,amount;uniform vec3 background;
out vec4 outColor;
void main(){
 ivec2 f=ivec2(gl_FragCoord.xy),p=ivec2(f.x,viewSize.y-1-f.y);
 vec4 src=texelFetch(sourceTex,f,0),sewn=vec4(0.);
 ivec2 nearest=ivec2(floor((vec2(p)-vec2(viewSize)*.5)/vec2(pitch,.75*pitch)+.5));
 for(int j=2;j>=-2;j--)for(int i=-1;i<=1;i++){
  ivec2 c=nearest+ivec2(i,j)+origin;if(any(lessThan(c,ivec2(0)))||any(greaterThanEqual(c,gridSize)))continue;
  ivec4 pos=texelFetch(placementTex,c,0);ivec2 q=p-pos.xy;
  if(pos.w!=1||any(lessThan(q,ivec2(0)))||any(greaterThanEqual(q,ivec2(tileWidth))))continue;
  vec4 rc=texelFetch(roleTex,c,0);int role=int(floor(rc.r*255.+.5))-1;if(role<0||role>=8)continue;
  vec4 tile=texelFetch(atlasTex,ivec2(1+pos.z*stride+q.x,1+role*stride+q.y),0)*rc.g;
  sewn=tile+sewn*(1.-tile.a);
 }
 vec4 mixed=mix(src,sewn,amount);
 outColor=vec4(clamp(mixed.rgb+background*(1.-mixed.a),0.,1.),1.);
}`;
export function createJerseyRenderer(gl,link,vs,vao,{atlasFactory=makeJerseyAtlas,gridFactory=jerseyGrid}={}){
 let r=null,programs=null;const units=[0,1,2,3];
 const lost=()=>gl.isContextLost();
 function checked(label){if(lost()||gl.getError()!==gl.NO_ERROR||lost())throw Error(label);}
 function release(a){if(!a||lost())return;for(const t of [a.atlas,a.placement,a.role])if(t)gl.deleteTexture(t);if(a.fb)gl.deleteFramebuffer(a.fb);}
 function reset(){release(r);r=null;}
 function dispose(){reset();if(programs&&!lost())for(const p of programs)gl.deleteProgram(p);programs=null;}
 function snapshot(){
  const active=gl.getParameter(gl.ACTIVE_TEXTURE),bindings=[];
  for(const i of units){gl.activeTexture(gl.TEXTURE0+i);bindings.push([gl.getParameter(gl.TEXTURE_BINDING_2D),gl.getParameter(gl.SAMPLER_BINDING)]);}
  gl.activeTexture(active);
  return {active,bindings,read:gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),draw:gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),viewport:gl.getParameter(gl.VIEWPORT),program:gl.getParameter(gl.CURRENT_PROGRAM),vao:gl.getParameter(gl.VERTEX_ARRAY_BINDING),mask:gl.getParameter(gl.COLOR_WRITEMASK),unpack:gl.getParameter(gl.PIXEL_UNPACK_BUFFER_BINDING),pre:gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL),flip:gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL),colorSpace:gl.getParameter(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL),row:gl.getParameter(gl.UNPACK_ROW_LENGTH),skipPixels:gl.getParameter(gl.UNPACK_SKIP_PIXELS),skipRows:gl.getParameter(gl.UNPACK_SKIP_ROWS),align:gl.getParameter(gl.UNPACK_ALIGNMENT),flags:[gl.BLEND,gl.SCISSOR_TEST,gl.DEPTH_TEST,gl.CULL_FACE,gl.STENCIL_TEST,gl.RASTERIZER_DISCARD,gl.DITHER].map(k=>[k,gl.isEnabled(k)])};
 }
 function restore(s){
  if(lost())return;
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,s.read);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,s.draw);
  gl.viewport(...s.viewport);gl.useProgram(s.program);gl.bindVertexArray(s.vao);gl.colorMask(...s.mask);
  gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,s.unpack);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,s.pre);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,s.flip);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,s.colorSpace);gl.pixelStorei(gl.UNPACK_ROW_LENGTH,s.row);gl.pixelStorei(gl.UNPACK_SKIP_PIXELS,s.skipPixels);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,s.skipRows);gl.pixelStorei(gl.UNPACK_ALIGNMENT,s.align);
  units.forEach((i,k)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,s.bindings[k][0]);gl.bindSampler(i,s.bindings[k][1]);});gl.activeTexture(s.active);
  for(const [k,on] of s.flags)on?gl.enable(k):gl.disable(k);
 }
 function texture(unit,tex){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);gl.bindSampler(unit,null);}
 function allocate(W,H,pitch,kind,roleCount,measured){
  const key=[W,H,pitch,kind,roleCount,...(measured||[])].join(':');if(r?.key===key)return r;
  const a={key};try{
   const colors=measured||jerseyPalette(kind,roleCount),g=gridFactory(W,H,pitch),atlas=atlasFactory(pitch,colors);
   const max=gl.getParameter(gl.MAX_TEXTURE_SIZE);if(Math.max(g.nx,g.ny,atlas.canvas.width,atlas.canvas.height)>max)throw Error('jersey texture capacity');
   Object.assign(a,g,{tileWidth:atlas.tileWidth,stride:atlas.stride,colors:colors.flatMap(c=>c.match(/../g).map(v=>parseInt(v,16)/255))});
   gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,null);
   for(const k of [gl.UNPACK_ROW_LENGTH,gl.UNPACK_SKIP_ROWS,gl.UNPACK_SKIP_PIXELS])gl.pixelStorei(k,0);
   gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
   const init=(name,unit)=>{const tex=gl.createTexture();if(!tex)throw Error('jersey texture allocation');a[name]=tex;texture(unit,tex);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);};
   init('atlas',1);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,atlas.canvas);checked('jersey atlas upload');
   init('placement',2);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32I,g.nx,g.ny,0,gl.RGBA_INTEGER,gl.INT,g.placement);checked('jersey placement upload');
   init('role',3);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,g.nx,g.ny,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   a.fb=gl.createFramebuffer();if(!a.fb)throw Error('jersey role framebuffer allocation');gl.bindFramebuffer(gl.FRAMEBUFFER,a.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,a.role,0);gl.drawBuffers([gl.COLOR_ATTACHMENT0]);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('jersey role framebuffer incomplete');checked('jersey role allocation');
  }catch(e){release(a);throw e;}
  release(r);r=a;return r;
 }
 function prewarm(W,H,kind,roleCount,measured){
  if(!Number.isInteger(W)||!Number.isInteger(H)||W<=0||H<=0||![6,8].includes(roleCount)||!Array.isArray(measured)||measured.length!==roleCount||new Set(measured).size!==roleCount||!measured.every(v=>/^[0-9a-f]{6}$/.test(v))||lost())return false;
  let state,ok=false;try{checked('route Jersey prewarm existing error');state=snapshot();for(const [k] of state.flags)gl.disable(k);
   if(!programs){const p=[];try{for(const fs of [roleFS,compositeFS]){p.push(link(vs,fs));checked('route Jersey prewarm program');}programs=p;}catch(e){for(const q of p)if(q&&!lost())gl.deleteProgram(q);throw e;}}
   const pitch=Math.max(5,Math.min(9,H/135));allocate(W,H,pitch,kind,roleCount,measured);ok=true;
  }catch(e){reset();}finally{if(state&&!lost())try{restore(state);checked('route Jersey prewarm restore');}catch(e){ok=false;reset();}}return ok;
 }
 function render(source,W,H,amount,kind,bg=[0,0,0],fine=false,roleCount=6,measured=null,output=null){
  if(!source||!Number.isSafeInteger(W)||W<=0||!Number.isSafeInteger(H)||H<=0||!Number.isFinite(amount)||amount<=.001||amount>1||!Number.isInteger(kind)||kind<0||kind>7||![4,6,8].includes(roleCount)||!Array.isArray(bg)||bg.length!==3||bg.some(v=>!Number.isFinite(v)||v<0||v>1)||lost())return false;
  if(measured!==null&&(!Array.isArray(measured)||measured.length!==roleCount||new Set(measured).size!==roleCount||!measured.every(x=>typeof x==='string'&&/^[0-9a-f]{6}$/.test(x))))return false;
  let state,ok=false;try{
   checked('jersey preexisting GL error');state=snapshot();
   for(const [k] of state.flags)gl.disable(k);gl.colorMask(true,true,true,true);gl.bindVertexArray(vao);
   if(!programs){const created=[];try{for(const fs of [roleFS,compositeFS]){const p=link(vs,fs);if(!p)throw Error('jersey shader unavailable');created.push(p);checked('jersey shader link');}programs=created;}catch(e){for(const p of created)if(!lost())gl.deleteProgram(p);throw e;}}
   const pitch=fine===true?Math.max(5,Math.min(9,H/135)):Math.max(6,Math.min(10,H/111)),a=allocate(W,H,pitch,kind,roleCount,measured);
   if([a.atlas,a.placement,a.role].includes(source)||output&&(output.tex===source||!output.fb))throw Error('jersey feedback source');
   const uniform=(p,k)=>gl.getUniformLocation(p,k);
   const setCommon=p=>{gl.useProgram(p);texture(0,source);gl.uniform1i(uniform(p,'sourceTex'),0);gl.uniform2i(uniform(p,'origin'),a.cols,a.rows);gl.uniform2i(uniform(p,'viewSize'),W,H);gl.uniform1f(uniform(p,'pitch'),pitch);};
   const [role,composite]=programs;
   gl.bindFramebuffer(gl.FRAMEBUFFER,a.fb);gl.drawBuffers([gl.COLOR_ATTACHMENT0]);gl.viewport(0,0,a.nx,a.ny);setCommon(role);gl.uniform3fv(uniform(role,'yarn[0]'),a.colors);gl.uniform1i(uniform(role,'yarnCount'),a.colors.length/3);gl.drawArrays(gl.TRIANGLES,0,3);checked('jersey role draw');
   gl.bindFramebuffer(gl.FRAMEBUFFER,output?.fb||null);if(output)gl.drawBuffers([gl.COLOR_ATTACHMENT0]);gl.viewport(0,0,W,H);setCommon(composite);texture(1,a.atlas);texture(2,a.placement);texture(3,a.role);gl.uniform1i(uniform(composite,'atlasTex'),1);gl.uniform1i(uniform(composite,'placementTex'),2);gl.uniform1i(uniform(composite,'roleTex'),3);gl.uniform2i(uniform(composite,'gridSize'),a.nx,a.ny);gl.uniform1i(uniform(composite,'stride'),a.stride);gl.uniform1i(uniform(composite,'tileWidth'),a.tileWidth);gl.uniform1f(uniform(composite,'amount'),amount);gl.uniform3fv(uniform(composite,'background'),bg);gl.drawArrays(gl.TRIANGLES,0,3);checked('jersey composite draw');ok=true;
  }catch(e){ok=false;reset();}finally{if(state&&!lost())try{restore(state);checked('jersey GL state restore');}catch(e){ok=false;reset();}}
  return ok&&!lost();
 }
 return {render,prewarm,reset,dispose};
}
