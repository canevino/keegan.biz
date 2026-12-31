import {classicRenderer} from './classic.mjs?v=solstice40';
export async function scan(...args){const draw=await originalRenderer(...args);return args[1]?.rawDisplay?draw:classicRenderer(draw,'scan');}
import '../engine/geometry-kernel.js?v=r5-35a195a294ac';
import {points} from './decode.mjs';
import {lightUniforms,roomLightGLSL,lightFrame,roomLooks} from '../engine/lighting.js';
export const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
// Reduced legacy room only. Conservative axis-aligned bounds over
// contiguous original submitted rows. Retain every chunk with any possible
// raster reach, and preserve original row order/ranges; never alter a point.
function sourceChunks(data,block=512){
 const chunks=[];for(let first=0,N=data.length/8;first<N;first+=block){
  const count=Math.min(block,N-first),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];let finite=true;
  for(let i=first;i<first+count;i++)for(let j=0;j<3;j++){const v=data[i*8+j];if(!Number.isFinite(v))finite=false;else{lo[j]=Math.min(lo[j],v);hi[j]=Math.max(hi[j],v)}}
  chunks.push({first,count,finite,mid:lo.map((v,j)=>(v+hi[j])/2),ext:lo.map((v,j)=>(hi[j]-v)/2)});
 }return chunks;
}
function visibleRanges(chunks,eye,F,R,U,w,h,lensY){
 const lensX=lensY*h/w,mx=1+16/w,my=1+16/h;
 const plane=(D,s,k)=>D.map((v,j)=>s*v*k-F[j]*(D===R?mx:my));
 const planes=[plane(R,1,lensX),plane(R,-1,lensX),plane(U,1,lensY),plane(U,-1,lensY)];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],abs=v=>v.map(Math.abs),absF=abs(F),ab=planes.map(abs);let range=null,out=[],rows=0;
 for(const c of chunks){
  let keep=true;
  if(c.finite){
   const d=c.mid.map((v,j)=>v-eye[j]);
   // Entire chunk behind the view, or beyond a single expanded clip plane.
   // 16px NDC margin exceeds the maximum 14px GL point diameter; small
   // numeric margin retains borderline float32 centers conservatively.
   if(dot(d,F)+dot(c.ext,absF)<-1e-4)keep=false;
   else for(let j=0;j<planes.length;j++)if(dot(d,planes[j])-dot(c.ext,ab[j])>1e-4){keep=false;break;}
  }
  if(!keep){range=null;continue}rows+=c.count;
  if(range&&range.first+range.count===c.first)range.count+=c.count;else{range={first:c.first,count:c.count};out.push(range);}
 }return {ranges:out,rows};
}
async function originalRenderer(name,{fineRoom=false,reducedRoomCulling=false,density=null}={}){
 const safe=new URLSearchParams(location.search).get('safe')==='1';
 if(name==='room'&&!safe&&fineRoom){try{return await (await import('./room-gaussian.mjs?v=solstice39b')).gaussianRoom({density});}catch(e){console.warn('Room Gaussian unavailable',e);}}
 const view=canvas(1,1);let g;
 if(!safe)try{g=view.getContext('webgl2',{preserveDrawingBuffer:false,antialias:false});}catch(e){console.warn('Using software projection',e);}
 const data=await points(name),chunks=name==='room'&&reducedRoomCulling===true?sourceChunks(data):null;
 const backup=async()=> Object.assign((await import("./software.mjs?v=solstice39b")).project(data,name==="room",chunks?(w,h,eye,F,R,U,lensY)=>visibleRanges(chunks,eye,F,R,U,w,h,lensY).ranges:null),{software:true,scanRows:name==="room"?{data,stride:8}:null});
 if(!g)return backup();
 try{
 const p=g.createProgram();
 for(const [type,src] of [[g.VERTEX_SHADER,`#version 300 es
 precision highp float;
 in vec4 pos,ink; uniform vec3 eye,F,R,U;
 uniform vec3 roomMotion;
 ${globalThis.SplatGeometry.glsl}
 vec3 roomPose(vec3 p){
  if(roomMotion.x==0.)return p;
  return architecturePoint(p,13.,roomMotion.x,roomMotion.y,roomMotion.z);
 }
uniform vec4 lens; uniform float spread; uniform bool lit;
 out vec3 rgb; out float alpha;
 ${lightUniforms}
 ${roomLightGLSL}
 void main(){
 vec3 d=roomPose(pos.xyz)-eye;float z=dot(d,F);
 gl_Position=vec4(dot(d,R)*lens.x,dot(d,U)*lens.y,z-.019,z);
 gl_PointSize=clamp(pos.w*lens.z*spread/max(.01,z),1.45,14.);
 alpha=ink.a;rgb=ink.rgb;
 if(lit){vec3 power=roomIrradiance(pos.xyz,vec3(0.,0.,1.),1.,0.,1.);
 rgb*=sqrt(3.5*power);}
 }`],[g.FRAGMENT_SHADER,`#version 300 es
 precision highp float;in vec3 rgb;in float alpha;out vec4 color;
 void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.||alpha<.07)discard;
 gl_FragDepth=gl_FragCoord.z+0.000006*r*r;color=vec4(rgb*(1.-.10*r*r),1.);}`]]){
 const s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));g.attachShader(p,s)}
 g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));g.useProgram(p);
 const sourceBuffer=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,sourceBuffer);g.bufferData(g.ARRAY_BUFFER,data,g.STATIC_DRAW);
 for(const [i,k] of ['pos','ink'].entries()){const a=g.getAttribLocation(p,k);g.enableVertexAttribArray(a);g.vertexAttribPointer(a,4,g.FLOAT,false,32,i*16)}
 const locations=new Map();const u=k=>{if(!locations.has(k))locations.set(k,g.getUniformLocation(p,k));return locations.get(k)};g.enable(g.DEPTH_TEST);
 let lastCull=null;const render=(w,h,eye,F,fov=60,light=-1,spread=name==='room'?4.6:3.2,crop=null,motion=null)=>{
 if(g.isContextLost()||g.getError()!==g.NO_ERROR)throw Error('Scan context lost or invalid');
 const b=crop?.size,tw=b??w,th=b??h;
 if(view.width!==tw||view.height!==th){view.width=tw;view.height=th}
 // Use the same full-frame projection with a smaller drawing buffer. The
 // source Ball crop is top-left based, WebGL viewports are bottom-left.
 g.viewport(crop?-crop.x:0,crop?b+crop.y-h:0,w,h);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
 const l=Math.hypot(F[0],F[1]),R=[F[1]/l,-F[0]/l,0],U=[R[1]*F[2],-R[0]*F[2],l],y=1/Math.tan(fov*Math.PI/360);
 for(const [k,v] of Object.entries({eye,F,R,U}))g.uniform3fv(u(k),v);
 g.uniform3fv(u('roomMotion'),motion??[0,0,0]);g.uniform4f(u('lens'),y*h/w,y,h*y/2,0);g.uniform1f(u('spread'),spread);g.uniform1i(u('lit'),light>=0);
 if(light>=0){const a=roomLooks[light],q=lightFrame({room:a.gain,ambient:[a.ambient,0],head:Array(7).fill(0)},{},{neutral:true});
 for(const [k,v] of Object.entries({Pos:q.positions,Axis:q.axes,Plane:q.planes,Energy:q.room}))g.uniform4fv(u('roomLight'+k+'[0]'),v);g.uniform2fv(u('relightAmbient'),q.ambient)}
 if(chunks&&!crop){const selected=visibleRanges(chunks,eye,F,R,U,w,h,y);for(const q of selected.ranges)g.drawArrays(g.POINTS,q.first,q.count);lastCull={rows:selected.rows,total:data.length/8,drawCalls:selected.ranges.length};}
 else {g.drawArrays(g.POINTS,0,data.byteLength/32);lastCull={rows:data.length/8,total:data.length/8,drawCalls:1};}return view};
 if(name==="room")render.scanRows={data,stride:8};
 render.roomCull=()=>lastCull;
 render.dispose=()=>{g.deleteBuffer(sourceBuffer);g.deleteProgram(p);g.getExtension('WEBGL_lose_context')?.loseContext();};
 return render;
 }catch(e){console.warn(e);g.getExtension('WEBGL_lose_context')?.loseContext();return backup()}
}
