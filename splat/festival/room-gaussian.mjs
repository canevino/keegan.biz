import '../engine/geometry-kernel.js?v=r5-35a195a294ac';
// SPDX-License-Identifier: AGPL-3.0-only
// Original V39 xyz, anisotropic covariance, source alpha and DC pigment.
// Authenticated source chunks only; no extra geometry. Sorted translucent splats.
const manifestSHA='8da1b8c8a18795dbc163ed5d18cedf22618adc0f81e52e8ab08b8c08b505ce64';
const asset=f=>new URL('../assets/'+f,import.meta.url);
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('');
const pin=async(f,hash,bytes)=>{const r=await fetch(asset(f)),b=await r.arrayBuffer();if(!r.ok||bytes&&b.byteLength!==bytes||await sha(b)!==hash)throw Error('V39 room source mismatch');return b};
const sources=new Map();
async function geometry(step){
 const raw=await pin('manifest-room-v39-main.json',manifestSHA,59364);const manifest=JSON.parse(new TextDecoder().decode(raw));
 if(manifest.files.length!==19||manifest.source_layers.length!==144||manifest.files.reduce((n,f)=>n+f.count,0)!==2714302)throw Error('V39 inventory mismatch');
 const files=manifest.files.filter(f=>f.group<6&&!f.synthetic);
 const count=files.reduce((n,f)=>n+Math.ceil(f.count/step)+f.layer_ids.length,0),data=new Float32Array(count*13);let offset=0;
 for(const f of files){const buf=await pin(f.file,f.sha256,f.bytes),b=new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),v=new DataView(b.buffer),n=v.getUint32(8,true);if(v.getUint32(0,true)!==0x5053474e||v.getUint32(4,true)!==2||n!==f.count||b[12]!==1||b[13]!==12||b.length!==16+n*28)throw Error('Invalid V39 geometry');const a=16+9*n,c=a+n,s=c+3*n,q=s+3*n;let boundary=0,layer=0;
  for(let i=0;i<n;i++){if(i===boundary)boundary+=f.layer_ids[layer++].count;else if(i%step)continue;let k=s+3*i;for(let j=0;j<3;j++){const p=16+i*9+j*3;data[offset++]=((b[p]<<8|b[p+1]<<16|b[p+2]<<24)>>8)/4096}for(let j=0;j<3;j++)data[offset++]=Math.min(1.2,Math.exp(b[k+j]/16-10));for(let j=0;j<3;j++)data[offset++]=b[q+3*i+j]/127.5-1;for(let j=0;j<3;j++)data[offset++]=Math.min(1,Math.max(0,.5+(b[c+3*i+j]/255-.5)*(.2820948/.15)));data[offset++]=b[a+i]/255;}
 }
 return data.subarray(0,offset);
}
export async function gaussianRoom({density=null}={}){
 const c=document.createElement('canvas'),g=c.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false});if(!g)throw Error('WebGL2 unavailable');
 const memory=navigator.deviceMemory??8,small=innerWidth<750||innerWidth<innerHeight;const step=density===1?1:density===2?2:density===3?3:memory<=2?3:!small&&innerWidth>=950&&memory>=8?1:2;
 if(!sources.has(step))sources.set(step,geometry(step).catch(e=>{sources.delete(step);throw e}));const data=await sources.get(step),n=data.length/13;
 if(n!==({1:2704068,2:1352099,3:901452}[step]))throw Error('Unexpected V39 source sample count');
 const vertex=`#version 300 es
 precision highp float;in vec3 pos,sc,rotation;in vec4 ink;uniform vec3 eye,F,R,U;
 uniform vec3 roomMotion;
 ${globalThis.SplatGeometry.glsl}
 vec3 roomPose(vec3 p){
  if(roomMotion.x==0.)return p;
  return architecturePoint(p,13.,roomMotion.x,roomMotion.y,roomMotion.z);
 }
uniform vec2 viewport;uniform float focal,maxSize;out vec3 rgb;out float opacity;out vec3 inverseCov;out float radius;
 vec3 rot(vec3 x,vec3 q,float w){return x+2.*cross(q,cross(q,x)+w*x);}
 vec3 view(vec3 d){return vec3(dot(d,R),dot(d,U),dot(d,F));}
 vec2 jac(vec3 a,vec3 p){return focal*(a.xy*p.z-p.xy*a.z)/(p.z*p.z);}
 void main(){vec3 v=view(roomPose(pos)-eye);opacity=ink.a;rgb=ink.rgb;if(v.z<.035||v.z>32.||opacity<.002){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}vec2 px=focal*v.xy/v.z;if(any(greaterThan(abs(px),viewport*.5+vec2(maxSize)))){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
 vec3 q=rotation;float w=sqrt(max(0.,1.-dot(q,q))),qn=sqrt(dot(q,q)+w*w);q/=max(.001,qn);w/=max(.001,qn);
 vec2 A=jac(view(rot(vec3(sc.x,0.,0.),q,w)),v),B=jac(view(rot(vec3(0.,sc.y,0.),q,w)),v),C=jac(view(rot(vec3(0.,0.,sc.z),q,w)),v);
 float xx=A.x*A.x+B.x*B.x+C.x*C.x+.35,yy=A.y*A.y+B.y*B.y+C.y*C.y+.35,xy=A.x*A.y+B.x*B.y+C.x*C.y;
 float mid=(xx+yy)*.5,rad=sqrt(max(0.,(xx-yy)*(xx-yy)*.25+xy*xy)),l1=max(.35,mid+rad);
 radius=min(maxSize*.5,3.*sqrt(l1));float det=max(1e-6,xx*yy-xy*xy);inverseCov=vec3(yy,-xy,xx)/det;gl_PointSize=max(1.,radius*2.);radius=gl_PointSize*.5;gl_Position=vec4(px*2./viewport,0.,1.);}
 `;
 const frag=`#version 300 es
 precision highp float;in vec3 rgb;in float opacity;in vec3 inverseCov;in float radius;out vec4 color;
 void main(){vec2 p=(gl_PointCoord-.5)*2.*radius;p.y=-p.y;float d=inverseCov.x*p.x*p.x+2.*inverseCov.y*p.x*p.y+inverseCov.z*p.y*p.y;if(d>9.)discard;float a=min(.995,opacity*exp(-.5*d));if(a<.002)discard;color=vec4(rgb*a,a);}
 `;
 const prog=g.createProgram();for(const [t,s] of [[g.VERTEX_SHADER,vertex],[g.FRAGMENT_SHADER,frag]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(h));g.attachShader(prog,h);}g.linkProgram(prog);if(!g.getProgramParameter(prog,g.LINK_STATUS))throw Error(g.getProgramInfoLog(prog));g.useProgram(prog);
 const buf=g.createBuffer(),indices=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,data,g.STATIC_DRAW);for(const [name,k,o] of [['pos',3,0],['sc',3,3],['rotation',3,6],['ink',4,9]]){const a=g.getAttribLocation(prog,name);g.enableVertexAttribArray(a);g.vertexAttribPointer(a,k,g.FLOAT,false,52,o*4);}
 const maxSize=Math.min(144,g.getParameter(g.ALIASED_POINT_SIZE_RANGE)[1]);g.disable(g.DEPTH_TEST);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,indices);g.bufferData(g.ELEMENT_ARRAY_BUFFER,n*4,g.DYNAMIC_DRAW);
 const bins=2048,counts=new Uint32Array(bins),starts=new Uint32Array(bins),keys=new Uint16Array(n),ids=new Uint32Array(n);let previous=null,num=0;
 function order(eye,F){if(previous&&Math.hypot(...F.map((v,i)=>v-previous.F[i]))<.008&&Math.hypot(...eye.map((v,i)=>v-previous.eye[i]))<.008)return;previous={eye:eye.slice(),F:F.slice()};counts.fill(0);num=0;
  for(let i=0;i<n;i++){const k=i*13,d=(data[k]-eye[0])*F[0]+(data[k+1]-eye[1])*F[1]+(data[k+2]-eye[2])*F[2];if(d<.035||d>32.||data[k+12]<.002){keys[i]=65535;continue;}const q=Math.min(bins-1,Math.floor(d*128));keys[i]=q;counts[q]++;num++;}
  let at=0;for(let q=bins-1;q>=0;q--){starts[q]=at;at+=counts[q];}for(let i=0;i<n;i++){const q=keys[i];if(q!==65535)ids[starts[q]++]=i;}g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,indices);g.bufferSubData(g.ELEMENT_ARRAY_BUFFER,0,ids.subarray(0,num));
 }
 const loc=n=>g.getUniformLocation(prog,n);
 const render=(w,h,eye,F,fov=60,light=-1,spread=null,crop=null,motion=null)=>{if(g.isContextLost())throw Error('Room render context lost');if(c.width!==w||c.height!==h){c.width=w;c.height=h;}g.viewport(0,0,w,h);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);const l=Math.hypot(F[0],F[1]),R=[F[1]/l,-F[0]/l,0],U=[R[1]*F[2],-R[0]*F[2],l];for(const [k,v] of Object.entries({eye,F,R,U}))g.uniform3fv(loc(k),v);g.uniform3fv(loc('roomMotion'),motion??[0,0,0]);g.uniform2f(loc('viewport'),w,h);g.uniform1f(loc('focal'),h*.5/Math.tan(fov*Math.PI/360));g.uniform1f(loc('maxSize'),maxSize);order(eye,F);g.drawElements(g.POINTS,num,g.UNSIGNED_INT,0);if(g.getError()!==g.NO_ERROR)throw Error('Room Gaussian drawing failed');return c}; render.scanRows={data,stride:13};render.gaussian=true;render.sourceRows=n;render.sourceStep=step;render.maxPointSize=maxSize;render.dispose=()=>{g.deleteBuffer(buf);g.deleteBuffer(indices);g.deleteProgram(prog);g.getExtension('WEBGL_lose_context')?.loseContext();sources.delete(step);};return render;
}
