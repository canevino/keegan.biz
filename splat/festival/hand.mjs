import {classicRenderer} from './classic.mjs?v=solstice42';
export async function loadHand(...args){const hand=await originalRenderer(...args);return {...hand,draw:classicRenderer(hand.draw,'hand')};}
const SHA='8e1c0212dd4c78d290adf7485fe30418ad90230e62bd303937ab10ec66022cd3',W=640,H=432,P=7;
const sourceOnly=false,build=()=>Object.assign(document.createElement('canvas'),{width:W,height:H});
const roles=['130e20','3f2c56','b8644c','d59e60','f6d98e','f6edd6'],palette=roles.map(s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)));
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},lum=(a,b,c)=>(.2126*a+.7152*b+.0722*c)/255;
const lerp=(a,b,s)=>a+(b-a)*s,norm=v=>{let n=Math.hypot(...v);return v.map(x=>x/n)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
export function distortionAmount(t){return t<=0||t>=26?0:Math.pow(Math.sin(Math.PI*t/26),1.45)}
function viewProjection(t){const u=t/26,A=sourceOnly?0:distortionAmount(t),a=(-13+65*u)*Math.PI/180,look=[1.5*A,.3*A,0],pos=[16*Math.sin(a)+look[0],7+4*Math.sin(Math.PI*u)+look[1],16*Math.cos(a)],z=norm(pos.map((x,i)=>x-look[i])),x=norm(cross([0,1,0],z)),y=cross(z,x),r=(-12+39*u-16*A)*Math.PI/180,rx=x.map((v,i)=>v*Math.cos(r)+y[i]*Math.sin(r)),ry=y.map((v,i)=>v*Math.cos(r)-x[i]*Math.sin(r)),h=14.4-6.4*A,v=h*H/W,n=.1,f=100;
 return new Float32Array([2*rx[0]/h,2*ry[0]/v,-2*z[0]/(f-n),0,2*rx[1]/h,2*ry[1]/v,-2*z[1]/(f-n),0,2*rx[2]/h,2*ry[2]/v,-2*z[2]/(f-n),0,-2*dot(rx,pos)/h,-2*dot(ry,pos)/v,(2*dot(z,pos)-f-n)/(f-n),1])}
async function originalRenderer(){
 const resp=await fetch('/splat/real-source-study/hand-decoded.glb',{cache:'no-store'});if(!resp.ok)throw Error('source unavailable');const b=await resp.arrayBuffer(),actual=[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(n=>n.toString(16).padStart(2,'0')).join('');if(actual!==SHA||b.byteLength!==5299540)throw Error('source hash mismatch');
 const d=new DataView(b),n=d.getUint32(12,true),q=JSON.parse(new TextDecoder().decode(b.slice(20,20+n))),bin=20+n+8;if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||q.meshes.length!==1)throw Error('invalid source');
 const raw=build();let gl;try{gl=raw.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:true,preserveDrawingBuffer:true});}catch{}if(!gl)return softwareHand(q,b,bin);
 const vs=`#version 300 es
 precision highp float; layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 uv;uniform mat4 VP;uniform float deformation,phase;out vec3 N,P;out vec2 U;void main(){N=n;P=p;U=uv;if(deformation>0.){float A=deformation;vec3 v=vec3(p.x,-p.z,p.y),vn=vec3(n.x,-n.z,n.y);float u=(v.x+5.984)/11.968,phi=1.15*A*sin(3.14159265359*(u-.18))+.26*A*sin(phase*.29),der=1.15*A*3.14159265359/11.968*cos(3.14159265359*(u-.18)),c=cos(phi),s=sin(phi),stretch=1.+.28*A;float by=1.05*A*sin(3.14159265359*u),bz=1.45*A*sin(6.28318530718*u+.2),dy=1.05*A*3.14159265359/11.968*cos(3.14159265359*u),dz=1.45*A*6.28318530718/11.968*cos(6.28318530718*u+.2),yy=c*v.y-s*v.z,zz=s*v.y+c*v.z;mat3 J=mat3(vec3(stretch,-der*zz+dy,der*yy+dz),vec3(0.,c,s),vec3(0.,-s,c));vec3 w=normalize(transpose(inverse(J))*vn);P=vec3(stretch*v.x,zz+bz,-yy-by);N=vec3(w.x,w.z,-w.y);}gl_Position=VP*vec4(P,1.);}`;
 const fs=`#version 300 es
 precision highp float;in vec3 N,P;in vec2 U;uniform sampler2D colorMap;uniform vec3 key;out vec4 C;void main(){vec3 n=normalize(N);vec3 tex=texture(colorMap,U).rgb;float l=.30+.65*max(dot(n,normalize(key-P)),0.)+.20*max(dot(n,normalize(vec3(3.,4.,-5.))),0.);vec3 c=pow(max(vec3(0.),tex*l),vec3(1./2.2));C=vec4(c,1.);}`;
 function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const prim=q.meshes[0].primitives[0],vao=gl.createVertexArray();gl.bindVertexArray(vao);
 const slice=v=>b.slice(bin+(v.byteOffset||0),bin+(v.byteOffset||0)+v.byteLength);
 function attr(i,slot,size){const a=q.accessors[i],v=q.bufferViews[a.bufferView];if(a.componentType!==5126||a.count!==80808)throw Error('invalid source attribute');const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,slice(v),gl.STATIC_DRAW);gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,size,gl.FLOAT,false,0,0)}
 attr(prim.attributes.POSITION,0,3);attr(prim.attributes.NORMAL,1,3);attr(prim.attributes.TEXCOORD_0,2,2);
 const ia=q.accessors[prim.indices];if(ia.count!==450000||ia.componentType!==5125)throw Error('wrong triangle count');const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,slice(q.bufferViews[ia.bufferView]),gl.STATIC_DRAW);
 const im=q.images[0],tex=gl.createTexture(),bitmap=await createImageBitmap(new Blob([slice(q.bufferViews[im.bufferView])],{type:im.mimeType}));gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);bitmap.close();gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.clearColor(0,0,0,0);
 const vp=gl.getUniformLocation(program,'VP'),key=gl.getUniformLocation(program,'key'),deformation=gl.getUniformLocation(program,'deformation'),phase=gl.getUniformLocation(program,'phase'),raster=build().getContext('2d',{willReadFrequently:true});
 return {draw(t){if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('source GL invalid');gl.viewport(0,0,W,H);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(vp,false,viewProjection(t));gl.uniform1f(deformation,sourceOnly?0:distortionAmount(t));gl.uniform1f(phase,t);gl.uniform3f(key,-7+12*t/26,10,8);gl.drawElements(gl.TRIANGLES,ia.count,gl.UNSIGNED_INT,0);if(gl.getError()!==gl.NO_ERROR)throw Error('source draw not accepted');return raw},dispose(){gl.getExtension('WEBGL_lose_context')?.loseContext()}}
}// Software projection for devices without WebGL2. The caller has verified
// the complete GLB. Keep its triangle indices, UVs and orthographic camera.
async function softwareHand(q,b,bin){
 const data=id=>{const v=q.bufferViews[id];return b.slice(bin+v.byteOffset,bin+v.byteOffset+v.byteLength)};
 const prim=q.meshes[0].primitives[0],attr=id=>data(q.accessors[id].bufferView);
 const pos=new Float32Array(attr(prim.attributes.POSITION)),uv=new Float32Array(attr(prim.attributes.TEXCOORD_0)),indices=new Uint32Array(attr(prim.indices));
 const im=q.images[0],map=await createImageBitmap(new Blob([data(im.bufferView)],{type:im.mimeType}),{resizeWidth:1024,resizeQuality:'high'});
 const canvas=build(),ctx=canvas.getContext('2d',{willReadFrequently:true}),tw=canvas.width=map.width,th=canvas.height=map.height;
 ctx.drawImage(map,0,0);map.close();
 const tex=ctx.getImageData(0,0,tw,th).data;
 canvas.width=W;canvas.height=H;
 const pixels=ctx.createImageData(W,H),depth=new Float32Array(W*H),X=new Float32Array(pos.length/3),Y=X.slice(),Z=X.slice();
 const {min,max,sin,cos,PI}=Math;
 function draw(t){
  const m=viewProjection(t),A=sourceOnly?0:distortionAmount(t),phase=.26*A*sin(t*.29);
  pixels.data.fill(0);depth.fill(Infinity);
  for(let i=0;i<X.length;i++){
   const px=pos[i*3],py=pos[i*3+1],pz=pos[i*3+2],u=(px+5.984)/11.968;
   const phi=1.15*A*sin(PI*(u-.18))+phase,c=cos(phi),s=sin(phi);
   const x=(1+.28*A)*px,y=c*py-s*pz+1.45*A*sin(2*PI*u+.2),z=c*pz+s*py-1.05*A*sin(PI*u);
   X[i]=(1+m[0]*x+m[4]*y+m[8]*z+m[12])*W*.5-.5;
   Y[i]=(1-m[1]*x-m[5]*y-m[9]*z-m[13])*H*.5-.5;
   Z[i]=m[2]*x+m[6]*y+m[10]*z+m[14];
  }
  for(let i=0;i<indices.length;i+=3){
   const a=indices[i],b=indices[i+1],c=indices[i+2],x=X[a],y=Y[a],dx=X[b]-x,dy=Y[b]-y,ex=X[c]-x,ey=Y[c]-y;
   const det=dx*ey-dy*ex;if(Math.abs(det)<1e-7)continue;
   const x0=max(0,Math.ceil(min(x,X[b],X[c]))),x1=min(W-1,max(x,X[b],X[c]));
   const y0=max(0,Math.ceil(min(y,Y[b],Y[c]))),y1=min(H-1,max(y,Y[b],Y[c]));
   for(let j=y0;j<=y1;j++)for(let k=x0;k<=x1;k++){
    const v=((k-x)*ey-(j-y)*ex)/det,w=((j-y)*dx-(k-x)*dy)/det,u=1-v-w;
    if(u<0||v<0||w<0)continue;
    const d=u*Z[a]+v*Z[b]+w*Z[c],p=j*W+k;if(d>=depth[p])continue;
    depth[p]=d;
    const U=u*uv[2*a]+v*uv[2*b]+w*uv[2*c],V=u*uv[2*a+1]+v*uv[2*b+1]+w*uv[2*c+1];
    const q=4*(Math.floor((V-Math.floor(V))*th)*tw+Math.floor((U-Math.floor(U))*tw));
    for(let n=0;n<3;n++)pixels.data[4*p+n]=tex[q+n];
    pixels.data[4*p+3]=255;
   }
  }
  ctx.putImageData(pixels,0,0);return canvas;
 }
 return {draw,software:true};
}
