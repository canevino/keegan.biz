/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
/* One source-projected facial mask. The existing captured face footprint is
   the only optical material: no duplicate scan rows, new facial features,
   split panels, or reconstructed missing points. All motion is one pose. */
const keys=[
 [0,[0,0,0,0,0,0]],
 [.16,[.025,-.01,.05,.10,-.015,.018]],
 [.34,[.16,-.05,.32,.29,-.06,.08]],
 [.51,[.48,-.06,.62,.17,-.085,.14]],
 [.63,[.77,-.048,.90,.10,-.10,.19]],
 [.745,[.91,-.035,1.00,.04,-.12,.22]],
 [.82,[.75,-.038,.75,.11,-.085,.16]],
 [.91,[.24,-.026,.27,.15,-.035,.08]],
 [1,[0,0,0,0,0,0]]
];
const lerp=(a,b,t)=>a+(b-a)*t,clamp=x=>Math.max(0,Math.min(1,x));
function requireTrue(x,m){if(!x)throw new Error(m);}
const boundsValid=(b,w,h)=>Array.isArray(b)&&b.length===4&&b.every(Number.isInteger)&&b[0]>=0&&b[1]>=0&&b[2]<=w&&b[3]<=h&&b[2]>b[0]&&b[3]>b[1];
export function paperDomains(pixels,width,height){
 requireTrue(Number.isInteger(width)&&Number.isInteger(height)&&width>0&&height>0&&width<=8192&&height<=8192&&pixels instanceof Uint8Array&&pixels.length===width*height*4,'source pixels/dimensions');
 let full=[width,height,0,0];let n=0;for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(pixels[(y*width+x)*4+3]){full[0]=Math.min(full[0],x);full[1]=Math.min(full[1],y);full[2]=Math.max(full[2],x+1);full[3]=Math.max(full[3],y+1);n++;}
 requireTrue(n>0&&boundsValid(full,width,height),'empty source support');
 return Object.freeze({width,height,full:Object.freeze(full),bounds:Object.freeze([Object.freeze(full.slice())]),count:Object.freeze([n])});
}
export function paperStripPlan(u,domain){
 requireTrue(Number.isFinite(u)&&domain&&Array.isArray(domain.bounds)&&domain.bounds.length===1,'study frame plan');u=clamp(u);
 requireTrue(domain.bounds.every(x=>boundsValid(x,domain.width,domain.height)),'plan bounds');
 let state=keys[0][1];for(let i=1;i<keys.length;i++){let [a,x]=keys[i-1],[b,y]=keys[i];if(u>=a&&u<=b){let t=clamp((u-a)/(b-a));t=t*t*(3-2*t);state=x.map((v,k)=>lerp(v,y[k],t));break;}}
 const b=domain.full,w=b[2]-b[0],h=b[3]-b[1],cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2;
 const [dx,dy,yaw,pitch,roll,lift]=state;
 // Preserve room for the detached, face-shaped membrane on narrow and wide screens.
 // If the full trajectory cannot fit, move upward rather than cropping a mask.
 const safeRight=Math.max(0,domain.width-cx-w*.61-3),wanted=dx*w,shiftX=Math.min(safeRight,wanted);
 const safeUp=Math.max(0,cy-h*.63-3),shiftY=-Math.min(safeUp,-dy*h+Math.max(0,wanted-shiftX)*.64);
 return Object.freeze({u,bypass:u===0||u===1,domain,panels:Object.freeze([Object.freeze({panel:0,bounds:b,shape:Object.freeze([lift*w,pitch,roll,Math.min(w,h)*.10*clamp(u/.22)*clamp((1-u)/.17)]),shift:Object.freeze([shiftX,shiftY]),yaw,cam:6*Math.max(w,h),cols:Math.min(128,w),rows:Math.min(192,h)})])});
}
export const paperVS=`#version 300 es
precision highp float;uniform vec4 bounds,shape;uniform vec2 shift,size;uniform int cols,rows;uniform float yaw,cam;out vec2 texel;out float fold;
void main(){
 int id=gl_VertexID/6,k=gl_VertexID%6,c=id%cols,r=id/cols;
 ivec2 o=(k==0)?ivec2(0,0):k==1||k==4?ivec2(0,1):k==2||k==3?ivec2(1,0):ivec2(1,1);
 vec2 uv=mix(bounds.xy,bounds.zw,vec2(float(c+o.x)/float(cols),float(r+o.y)/float(rows)));texel=uv;
 vec2 center=.5*(bounds.xy+bounds.zw),halfSpan=.5*(bounds.zw-bounds.xy);
 vec2 local=uv-center,n=local/halfSpan;
 // A single shallow convex optical membrane turns away from its lower edge.
 // The source pixels remain attached to their original UVs through the lift.
 float dz=shape.x+shape.w*max(0.,1.-dot(n,n*vec2(1.,.72)));
 float cp=cos(shape.y),sp=sin(shape.y),side=local.y-halfSpan.y;
 vec3 p=vec3(local.x,halfSpan.y+cp*side+sp*dz,-sp*side+cp*dz);
 float cy=cos(yaw),sy=sin(yaw);
 p=vec3(cy*p.x+sy*p.z,p.y,cy*p.z-sy*p.x);
 float cr=cos(shape.z),sr=sin(shape.z);p.xy=mat2(cr,sr,-sr,cr)*p.xy;
 float d=max(cam*.6,cam-p.z);vec2 fixedCenter=center+shift;vec2 pos=(fixedCenter-size*.5)/(.5*size);
 gl_Position=vec4(pos.x*d+p.x*cam/(.5*size.x),-pos.y*d-p.y*cam/(.5*size.y),-p.z*.65,d);
 fold=length(vec2(shape.y,yaw))+abs(n.x)*shape.w/max(1.,halfSpan.x);
}`;
export const paperFS=`#version 300 es
precision highp float;precision highp int;uniform sampler2D sourceUV;uniform vec2 size;uniform int witness,material,sourceBottomUp;in vec2 texel;in float fold;layout(location=0)out vec4 color;
void main(){ivec2 p=ivec2(floor(texel));if(any(lessThan(p,ivec2(0)))||any(greaterThanEqual(p,ivec2(size))))discard;
 ivec2 texelP=sourceBottomUp==1?ivec2(p.x,int(size.y)-1-p.y):p;vec4 s=texelFetch(sourceUV,texelP,0);if(s.a<=0.)discard;
 if(witness==1){int id=1+p.x+int(size.x)*p.y;color=vec4(float(id&255),float((id>>8)&255),float((id>>16)&255),255.)/255.;return;}
 vec3 rgb=clamp(s.rgb/max(s.a,1./255.),0.,1.);float lum=dot(rgb,vec3(.2126,.7152,.0722));bool back=!gl_FrontFacing;
 // Keep the real face pigment visible on the entire front. Only a genuinely
 // back-facing region may show the unprinted dark mask backing.
 if(material==1&&back)rgb=mix(vec3(.16,.15,.14),vec3(.32,.30,.27),lum);
 ivec2 hi=ivec2(size)-1;
 float neighbor=min(min(texelFetch(sourceUV,clamp(texelP+ivec2(1,0),ivec2(0),hi),0).a,texelFetch(sourceUV,clamp(texelP-ivec2(1,0),ivec2(0),hi),0).a),min(texelFetch(sourceUV,clamp(texelP+ivec2(0,1),ivec2(0),hi),0).a,texelFetch(sourceUV,clamp(texelP-ivec2(0,1),ivec2(0),hi),0).a));
 float rim=smoothstep(.05,.45,s.a-neighbor)*smoothstep(.1,.5,fold);
 if(material==1)rgb=mix(rgb,vec3(.15,.13,.12),.55*rim);
 float light=1.-.14*clamp(fold,0.,1.);rgb*=material==1?light:1.;color=vec4(clamp(rgb,0.,1.)*s.a,s.a);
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
   const U=n=>gl.getUniformLocation(program,n);gl.uniform1i(U('sourceUV'),0);gl.uniform2f(U('size'),w,h);gl.uniform1i(U('witness'),0);gl.uniform1i(U('material'),1);gl.uniform1i(U('sourceBottomUp'),receipt.sourceBottomUp?1:0);
   for(const p of plan.panels){
    gl.uniform4fv(U('bounds'),p.bounds);gl.uniform4fv(U('shape'),p.shape);gl.uniform2fv(U('shift'),p.shift);gl.uniform1f(U('yaw'),p.yaw);gl.uniform1f(U('cam'),p.cam);gl.uniform1i(U('cols'),p.cols);gl.uniform1i(U('rows'),p.rows);gl.drawArrays(gl.TRIANGLES,0,p.cols*p.rows*6);
   }
   if(gl.getError()!==gl.NO_ERROR||gl.isContextLost()||!current())return null;
   return Object.freeze({texture:out.tex,width:w,height:h,receipt,plan});
  }finally{gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,cached.drawFB);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,cached.readFB);gl.bindRenderbuffer(gl.RENDERBUFFER,cached.rb);gl.useProgram(cached.program);gl.bindVertexArray(cached.vao);gl.viewport(...cached.viewport);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,cached.tex);gl.bindSampler(0,cached.sampler);gl.activeTexture(cached.active);cached.blend?gl.enable(gl.BLEND):gl.disable(gl.BLEND);cached.depth?gl.enable(gl.DEPTH_TEST):gl.disable(gl.DEPTH_TEST);gl.depthFunc(cached.depthFunc);gl.depthMask(cached.depthMask);gl.clearColor(...cached.clear);gl.clearDepth(cached.clearDepth);gl.colorMask(...cached.colorMask);for(const [k,v] of [[gl.SCISSOR_TEST,cached.scissor],[gl.CULL_FACE,cached.cull],[gl.STENCIL_TEST,cached.stencil],[gl.DITHER,cached.dither],[gl.RASTERIZER_DISCARD,cached.rasterizer],[gl.POLYGON_OFFSET_FILL,cached.polygonOffset]])v?gl.enable(k):gl.disable(k);}
 }
 return Object.freeze({render,dispose(){if(closed)return;closed=true;retire();if(program)gl.deleteProgram(program);if(vao)gl.deleteVertexArray(vao);}});
}
