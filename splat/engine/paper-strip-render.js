/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
/* Private, unattached optical effect study. A temporary screen-derived membrane,
   not reconstructed scan geometry; actual source-capture integration is pending. */
const keys=[
[0,[[0,1,0,0,0],[0,1,0,0,0]]],[.16,[[.30,1,0,0,0],[.45,1,0,0,0]]],
[.34,[[.70,.8,0,0,0],[1.55,.40,0,0,0]]],[.51,[[1.50,.48,0,0,0],[2.05,.42,0,0,0]]],
[.63,[[1.8,.47,0,0,0],[1.25,.75,120,-8,2.5]]],[.745,[[.77,1,145,8,2.78],[.65,1.1,170,-18,2.85]]],
[.82,[[.85,.9,115,5,2.25],[.75,.95,133,-15,2.35]]],[.91,[[.9,.7,0,0,0],[1.5,.47,0,0,0]]],
[1,[[0,1,0,0,0],[0,1,0,0,0]]]];
const lerp=(a,b,t)=>a+(b-a)*t,clamp=x=>Math.max(0,Math.min(1,x));
function requireTrue(x,m){if(!x)throw new Error(m);}
const boundsValid=(b,w,h)=>Array.isArray(b)&&b.length===4&&b.every(Number.isInteger)&&b[0]>=0&&b[1]>=0&&b[2]<=w&&b[3]<=h&&b[2]>b[0]&&b[3]>b[1];
export function paperSeam(y,domain){const scale=Math.min(domain.width,domain.height)/384;return domain.seamX+scale*(3*Math.sin(y/scale*.075)+2*Math.sin(y/scale*.21));}
export function paperDomains(pixels,width,height){
 requireTrue(Number.isInteger(width)&&Number.isInteger(height)&&width>0&&height>0&&width<=8192&&height<=8192&&pixels instanceof Uint8Array&&pixels.length===width*height*4,'source pixels/dimensions');
 let full=[width,height,0,0];let n=0;for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(pixels[(y*width+x)*4+3]){full[0]=Math.min(full[0],x);full[1]=Math.min(full[1],y);full[2]=Math.max(full[2],x+1);full[3]=Math.max(full[3],y+1);n++;}
 requireTrue(n>0,'empty source support');let d={width,height,seamX:(full[0]+full[2])/2,full};let b=[[width,height,0,0],[width,height,0,0]],count=[0,0];
 for(let y=full[1];y<full[3];y++)for(let x=full[0];x<full[2];x++)if(pixels[(y*width+x)*4+3]){let i=x<paperSeam(y,d)?0:1,q=b[i];q[0]=Math.min(q[0],x);q[1]=Math.min(q[1],y);q[2]=Math.max(q[2],x+1);q[3]=Math.max(q[3],y+1);count[i]++;}
 requireTrue(count.every(x=>x>0)&&count[0]+count[1]===n&&b.every(a=>boundsValid(a,width,height)),'invalid source panel support');
 return Object.freeze({...d,full:Object.freeze(full),bounds:Object.freeze(b.map(x=>Object.freeze(x))),count:Object.freeze(count)});
}
export function paperStripPlan(u,domain){
 requireTrue(Number.isFinite(u)&&domain&&Array.isArray(domain.bounds)&&domain.bounds.length===2,'study frame plan');u=clamp(u);
 requireTrue(domain.bounds.every(x=>boundsValid(x,domain.width,domain.height)),'plan bounds');
 let state=keys[0][1];for(let i=1;i<keys.length;i++){let [a,x]=keys[i-1],[b,y]=keys[i];if(u>=a&&u<=b){let t=clamp((u-a)/(b-a));t=t*t*(3-2*t);state=x.map((s,j)=>s.map((v,k)=>lerp(v,y[j][k],t)));break;}}
 let scale=Math.min(domain.width,domain.height)/384;
 return Object.freeze({u,bypass:u===0||u===1,domain,panels:Object.freeze(domain.bounds.map((b,i)=>{
  let [theta,r,dx,dy,yaw]=state[i],w=b[2]-b[0],h=b[3]-b[1];
  return Object.freeze({panel:i,bounds:b,shape:Object.freeze([b[2],Math.max(8*scale,r*w),theta,0]),shift:Object.freeze([dx*scale,dy*scale]),yaw,cam:900*scale,cols:Math.min(128,w),rows:Math.min(192,h)});
 }))});
}
export const paperVS=`#version 300 es
precision highp float;uniform vec4 bounds,shape;uniform vec2 shift,size;uniform int cols,rows;uniform float yaw,cam;out vec2 texel;out float fold;
void main(){
 int id=gl_VertexID/6,k=gl_VertexID%6,c=id%cols,r=id/cols;
 ivec2 o=(k==0||k==3)?ivec2(0,0):k==1?ivec2(0,1):k==2||k==4?ivec2(1,0):ivec2(1,1);
 if(k==3)o=ivec2(1,0);if(k==4)o=ivec2(0,1);
 vec2 uv=mix(bounds.xy,bounds.zw,vec2(float(c+o.x)/float(cols),float(r+o.y)/float(rows)));texel=uv;
 float hinge=shape.x,R=max(1.,shape.y),theta=shape.z;
 float dist=max(0.,hinge-uv.x),a=min(dist/R,theta),tail=max(0.,dist-R*theta);
 float xcurl=hinge-R*sin(a)-tail*cos(a),y=uv.y,z=R*(1.-cos(a))+tail*sin(a);
 float center=.5*(bounds.x+bounds.z),xx=xcurl-center;float sy=sin(yaw),cy=cos(yaw),x=center+cy*xx+sy*z;
 z=cy*z-sy*xx;vec2 pos=vec2(x,y)+shift;float d=max(cam*.4,cam-z);
 gl_Position=vec4((pos.x-size.x*.5)/(size.x*.5)*cam,-(pos.y-size.y*.5)/(size.y*.5)*cam,-z*.65,d);fold=a;
}`;
export const paperFS=`#version 300 es
precision highp float;precision highp int;uniform sampler2D sourceUV;uniform vec2 size;uniform int panel,witness,material,sourceBottomUp;uniform float seamX;in vec2 texel;in float fold;layout(location=0)out vec4 color;
void main(){ivec2 p=ivec2(floor(texel));if(any(lessThan(p,ivec2(0)))||any(greaterThanEqual(p,ivec2(size))))discard;
 float f=min(size.x,size.y)/384.,seam=seamX+f*(3.*sin(float(p.y)/f*.075)+2.*sin(float(p.y)/f*.21));
 if((panel==0&&float(p.x)>=seam)||(panel==1&&float(p.x)<seam))discard;
 ivec2 texelP=sourceBottomUp==1?ivec2(p.x,int(size.y)-1-p.y):p;vec4 s=texelFetch(sourceUV,texelP,0);if(s.a<=0.)discard;
 if(witness==1){int id=1+p.x+int(size.x)*p.y;color=vec4(float(id&255),float((id>>8)&255),float((id>>16)&255),255.)/255.;return;}
 vec3 rgb=clamp(s.rgb/max(s.a,1./255.),0.,1.);float lum=dot(rgb,vec3(.2126,.7152,.0722));bool back=!gl_FrontFacing;
 if(material==1){vec3 paper=mix(vec3(.92,.89,.80),vec3(.66,.62,.51),.20*(1.-lum));float frontInk=smoothstep(.30,1.4,fold)*.42;rgb=back?mix(paper,rgb,.09):mix(rgb,paper,frontInk);}
 float light=.85+.15*abs(cos(fold-.35));rgb*=material==1?light:1.;color=vec4(clamp(rgb,0.,1.)*s.a,s.a);
}`;
/* Caller owns the actual current source texture and its independently checked receipt.
   One separate RGBA+depth target; no implicit state changes at neutral endpoints. The caller must supply an actual capture receipt and a live independent owner/read serial. Pixels passed to paperDomains are top-down; actual GL source texture may be bottom-up (explicit receipt flag). */
export function paperSourceCurrent(receipt,live,texture,plan){
 if(!receipt||!live||!texture||!plan||plan.bypass)return false;
 const d=plan.domain;
 return receipt.texture===texture&&live.texture===texture&&receipt.frameTicket===live.frameTicket&&!!receipt.frameTicket&&receipt.owner===live.owner&&!!receipt.owner&&receipt.worker===live.worker&&!!receipt.worker&&receipt.epoch===live.epoch&&Number.isSafeInteger(receipt.epoch)&&receipt.generation===live.generation&&Number.isSafeInteger(receipt.generation)&&receipt.requestSeq===live.requestSeq&&Number.isSafeInteger(receipt.requestSeq)&&receipt.rawDrawSerial===live.rawDrawSerial&&Number.isSafeInteger(receipt.rawDrawSerial)&&receipt.rawDrawSerial>0&&receipt.cameraStamp===live.cameraStamp&&typeof receipt.cameraStamp==='string'&&receipt.cameraStamp.length>0&&receipt.domain===d&&live.domain===d&&receipt.width===d.width&&receipt.height===d.height&&live.width===d.width&&live.height===d.height&&receipt.sourceBottomUp===live.sourceBottomUp&&typeof receipt.sourceBottomUp==='boolean'&&typeof receipt.manifestSHA256==='string'&&/^[0-9a-f]{64}$/.test(receipt.manifestSHA256)&&receipt.manifestSHA256===live.manifestSHA256;
}
export function createPaperStripRenderer(gl){
 let program=null,vao=null,target=null,closed=false;
 function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const log=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(log);}return s;}
 function init(){if(program)return;let a=null,b=null,prog=null,v=null;
 try{a=shader(gl.VERTEX_SHADER,paperVS);b=shader(gl.FRAGMENT_SHADER,paperFS);prog=gl.createProgram();requireTrue(prog,'paper program allocation');gl.attachShader(prog,a);gl.attachShader(prog,b);gl.linkProgram(prog);requireTrue(gl.getProgramParameter(prog,gl.LINK_STATUS),'paper shader link');v=gl.createVertexArray();requireTrue(v,'paper VAO allocation');program=prog;vao=v;}
 catch(e){if(prog)gl.deleteProgram(prog);if(v)gl.deleteVertexArray(v);throw e;}
 finally{if(a)gl.deleteShader(a);if(b)gl.deleteShader(b);}}
 function retire(){if(target){gl.deleteFramebuffer(target.fb);gl.deleteTexture(target.tex);gl.deleteRenderbuffer(target.depth);target=null;}}
 function make(w,h){if(target&&target.width===w&&target.height===h)return target;retire();const tex=gl.createTexture(),fb=gl.createFramebuffer(),depth=gl.createRenderbuffer();
 try{requireTrue(tex&&fb&&depth,'paper target allocation');gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);requireTrue(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE,'paper target incomplete');return target={tex,fb,depth,width:w,height:h};}catch(e){if(fb)gl.deleteFramebuffer(fb);if(tex)gl.deleteTexture(tex);if(depth)gl.deleteRenderbuffer(depth);throw e;}}
 function render(plan,source,receipt,readLive){
  const current=()=>typeof readLive==='function'&&paperSourceCurrent(receipt,readLive(),source,plan);
  if(closed||!current()||gl.isContextLost())return null;
  const w=plan.domain.width,h=plan.domain.height;const cached={drawFB:gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),readFB:gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),rb:gl.getParameter(gl.RENDERBUFFER_BINDING),program:gl.getParameter(gl.CURRENT_PROGRAM),vao:gl.getParameter(gl.VERTEX_ARRAY_BINDING),viewport:gl.getParameter(gl.VIEWPORT),active:gl.getParameter(gl.ACTIVE_TEXTURE),blend:gl.isEnabled(gl.BLEND),depth:gl.isEnabled(gl.DEPTH_TEST),depthFunc:gl.getParameter(gl.DEPTH_FUNC),depthMask:gl.getParameter(gl.DEPTH_WRITEMASK),clear:gl.getParameter(gl.COLOR_CLEAR_VALUE),clearDepth:gl.getParameter(gl.DEPTH_CLEAR_VALUE),colorMask:gl.getParameter(gl.COLOR_WRITEMASK),scissor:gl.isEnabled(gl.SCISSOR_TEST),cull:gl.isEnabled(gl.CULL_FACE),stencil:gl.isEnabled(gl.STENCIL_TEST),dither:gl.isEnabled(gl.DITHER),rasterizer:gl.isEnabled(gl.RASTERIZER_DISCARD),polygonOffset:gl.isEnabled(gl.POLYGON_OFFSET_FILL)};
  gl.activeTexture(gl.TEXTURE0);cached.tex=gl.getParameter(gl.TEXTURE_BINDING_2D);cached.sampler=gl.getParameter(gl.SAMPLER_BINDING);
  try{
   init();const out=make(w,h);requireTrue(source!==out.tex,'feedback loop');if(!current())return null;
   gl.bindFramebuffer(gl.FRAMEBUFFER,out.fb);gl.viewport(0,0,w,h);gl.useProgram(program);gl.bindVertexArray(vao);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,source);gl.bindSampler(0,null);gl.disable(gl.BLEND);for(const k of [gl.SCISSOR_TEST,gl.CULL_FACE,gl.STENCIL_TEST,gl.DITHER,gl.RASTERIZER_DISCARD,gl.POLYGON_OFFSET_FILL])gl.disable(k);gl.colorMask(true,true,true,true);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   const U=n=>gl.getUniformLocation(program,n);gl.uniform1i(U('sourceUV'),0);gl.uniform2f(U('size'),w,h);gl.uniform1f(U('seamX'),plan.domain.seamX);gl.uniform1i(U('witness'),0);gl.uniform1i(U('material'),1);gl.uniform1i(U('sourceBottomUp'),receipt.sourceBottomUp?1:0);
   for(const p of plan.panels){
    gl.uniform1i(U('panel'),p.panel);gl.uniform4fv(U('bounds'),p.bounds);gl.uniform4fv(U('shape'),p.shape);gl.uniform2fv(U('shift'),p.shift);gl.uniform1f(U('yaw'),p.yaw);gl.uniform1f(U('cam'),p.cam);gl.uniform1i(U('cols'),p.cols);gl.uniform1i(U('rows'),p.rows);gl.drawArrays(gl.TRIANGLES,0,p.cols*p.rows*6);
   }
   if(gl.getError()!==gl.NO_ERROR||gl.isContextLost()||!current())return null;
   return Object.freeze({texture:out.tex,width:w,height:h,receipt,plan});
  }finally{gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,cached.drawFB);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,cached.readFB);gl.bindRenderbuffer(gl.RENDERBUFFER,cached.rb);gl.useProgram(cached.program);gl.bindVertexArray(cached.vao);gl.viewport(...cached.viewport);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,cached.tex);gl.bindSampler(0,cached.sampler);gl.activeTexture(cached.active);cached.blend?gl.enable(gl.BLEND):gl.disable(gl.BLEND);cached.depth?gl.enable(gl.DEPTH_TEST):gl.disable(gl.DEPTH_TEST);gl.depthFunc(cached.depthFunc);gl.depthMask(cached.depthMask);gl.clearColor(...cached.clear);gl.clearDepth(cached.clearDepth);gl.colorMask(...cached.colorMask);for(const [k,v] of [[gl.SCISSOR_TEST,cached.scissor],[gl.CULL_FACE,cached.cull],[gl.STENCIL_TEST,cached.stencil],[gl.DITHER,cached.dither],[gl.RASTERIZER_DISCARD,cached.rasterizer],[gl.POLYGON_OFFSET_FILL,cached.polygonOffset]])v?gl.enable(k):gl.disable(k);}
 }
 return Object.freeze({render,dispose(){if(closed)return;closed=true;retire();if(program)gl.deleteProgram(program);if(vao)gl.deleteVertexArray(vao);}});
}
