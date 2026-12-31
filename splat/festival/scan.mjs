import {points} from './decode.mjs';
import {lightUniforms,roomLightGLSL,lightFrame,roomLooks} from '../engine/lighting.js';
export const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
export async function scan(name,{fineRoom=false}={}){
 const safe=new URLSearchParams(location.search).get('safe')==='1';
 if(name==='room'&&!safe&&fineRoom){try{return await (await import('./room-gaussian.mjs?v=solstice20')).gaussianRoom();}catch(e){console.warn('Room Gaussian unavailable',e);}}
 const view=canvas(1,1),g=!safe&&view.getContext('webgl2',{preserveDrawingBuffer:false,antialias:false});
 const data=await points(name);
 const backup=async()=> Object.assign((await import("./software.mjs")).project(data,name==="room"),{software:true});
 if(!g)return backup();
 try{
 const p=g.createProgram();
 for(const [type,src] of [[g.VERTEX_SHADER,`#version 300 es
 precision highp float;
 in vec4 pos,ink; uniform vec3 eye,F,R,U;uniform vec4 lens; uniform float spread; uniform bool lit;
 out vec3 rgb; out float alpha;
 ${lightUniforms}
 ${roomLightGLSL}
 void main(){
 vec3 d=pos.xyz-eye;float z=dot(d,F);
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
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,data,g.STATIC_DRAW);
 for(const [i,k] of ['pos','ink'].entries()){const a=g.getAttribLocation(p,k);g.enableVertexAttribArray(a);g.vertexAttribPointer(a,4,g.FLOAT,false,32,i*16)}
 const locations=new Map();const u=k=>{if(!locations.has(k))locations.set(k,g.getUniformLocation(p,k));return locations.get(k)};g.enable(g.DEPTH_TEST);
 return (w,h,eye,F,fov=60,light=-1,spread=name==='room'?4.6:3.2,crop=null)=>{
 if(g.isContextLost())throw Error('Scan context lost');
 const b=crop?.size,tw=b??w,th=b??h;
 if(view.width!==tw||view.height!==th){view.width=tw;view.height=th}
 // Use the same full-frame projection with a smaller drawing buffer. The
 // source Ball crop is top-left based, WebGL viewports are bottom-left.
 g.viewport(crop?-crop.x:0,crop?b+crop.y-h:0,w,h);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
 const l=Math.hypot(F[0],F[1]),R=[F[1]/l,-F[0]/l,0],U=[R[1]*F[2],-R[0]*F[2],l],y=1/Math.tan(fov*Math.PI/360);
 for(const [k,v] of Object.entries({eye,F,R,U}))g.uniform3fv(u(k),v);
 g.uniform4f(u('lens'),y*h/w,y,h*y/2,0);g.uniform1f(u('spread'),spread);g.uniform1i(u('lit'),light>=0);
 if(light>=0){const a=roomLooks[light],q=lightFrame({room:a.gain,ambient:[a.ambient,0],head:Array(7).fill(0)},{},{neutral:true});
 for(const [k,v] of Object.entries({Pos:q.positions,Axis:q.axes,Plane:q.planes,Energy:q.room}))g.uniform4fv(u('roomLight'+k+'[0]'),v);g.uniform2fv(u('relightAmbient'),q.ambient)}
 g.drawArrays(g.POINTS,0,data.byteLength/32);return view}
 }catch(e){console.warn(e);return backup()}
}
