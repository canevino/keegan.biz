
const {sin,cos,min,max,round,abs,PI}=Math;
const profiles={panel:[.38,.020,.14,'fabric'],telegraph:[.70,0,.24,'rigid'],orchid:[.48,.055,.12,'leaf'],chair:[.70,0,.12,'rigid'],vase:[.88,0,.08,'rigid'],shell:[.55,.022,.16,'contour'],coral:[.45,.026,.12,'radial'],fossil:[.48,.025,.18,'shear'],refrigerator:[.75,0,.18,'rigid'],mansion:[.52,0,.12,'rigid']};
const smooth=(a,b,x)=>{const q=max(0,min(1,(x-a)/(b-a)));return q*q*(3-2*q)};
export function prepareLegacyProjection(name,data,pose){
 const [a,b,roll,,palette]=pose,[yaw,amp]=profiles[name],n=data.byteLength/9,ink=[[255,74,23],[33,151,232],[187,201,41]][palette],X=new Float32Array(n),Y=X.slice(),Z=X.slice(),L=X.slice(),C=new Uint32Array(n);
 let ex=0,ey=0;
 for(let i=0;i<n;i++){const k=i*9,x=data.getInt16(k,true)/32000,y=data.getInt16(k+2,true)/32000,z=data.getInt16(k+4,true)/32000,u=x*cos(roll)-y*sin(roll),v=x*sin(roll)+y*cos(roll),d=u*sin(a)+z*cos(a),r=data.getUint8(k+6),g=data.getUint8(k+7),bl=data.getUint8(k+8);
 X[i]=u*cos(a)-z*sin(a);Y[i]=v*cos(b)-d*sin(b);Z[i]=v*sin(b)+d*cos(b);L[i]=.29*r+.6*g+.11*bl;C[i]=0xff000000|(bl<<16)|(g<<8)|r;
 for(let j=-8;j<=8;j++){const th=yaw*j/8,px=X[i]*cos(th)-Z[i]*sin(th),pz=Z[i]*cos(th)+X[i]*sin(th),f=3.7/max(.05,3.7-pz-amp);ex=max(ex,(abs(px)+amp)*f);ey=max(ey,(abs(Y[i])+amp)*f);}
 }
 const colors=new Uint32Array(256);for(let i=0;i<256;i++){const f=min(1,i/144),h=max(0,(i-144)/111),[r,g,bl]=ink.map((k,j)=>round((10+f*(k-10))*(1-h)+[255,231,185][j]*h));colors[i]=0xff000000|(bl<<16)|(g<<8)|r;}
 return {X,Y,Z,C,L,colors,n,ex,ey};
}
export function renderLegacyProjection(name,m,W,H,t,plan,pixels,depth,ids=null){
 const [yaw,amount,inkMix,kind]=profiles[name],u=max(0,min(1,t/26)),e=smooth(.02,.25,u)*(1-smooth(.74,.98,u)),p=max(0,min(1,Number(plan?.pressure)||0)),turn=yaw*e*sin(2*PI*u+.65),ca=cos(turn),sa=sin(turn),size=min(W*.40/m.ex,H*.40/m.ey)*(1+.035*e*sin(2*PI*u)),warp=amount*e*(.75+.25*p),colorMix=inkMix*e;
 pixels.fill(0xff10090b);depth.fill(-4);if(ids)ids.fill(-1);
 function put(k,z,c,i){if(z<depth[k])return;depth[k]=z;pixels[k]=c;if(ids)ids[k]=i;}
 for(let i=0;i<m.n;i++){let y=m.Y[i],z=m.Z[i]*ca+m.X[i]*sa,x=m.X[i]*ca-m.Z[i]*sa,dx=0,dy=0;const phase=t*.36;
 if(kind==='fabric'){dx=warp*sin(y*5+phase)*cos(x*2);z+=warp*.55*sin(y*4+phase);}
 else if(kind==='leaf'){const q=max(0,min(1,(y+.5)*.8));dx=warp*q*sin(x*3+y*4+phase);dy=warp*.28*q*sin(x*4+phase);}
 else if(kind==='contour'){dx=warp*sin(y*3+phase);dy=warp*.32*sin(x*3+phase);}
 else if(kind==='radial'){const r=sin(x*4+y*3+phase);dx=warp*x*r;dy=warp*y*r;}
 else if(kind==='shear')dx=warp*y*sin(phase);
 if(z>=3.65)continue;const f=size*3.7/(3.7-z),vx=round(W/2+f*(x+dx)),vy=round(H/2-f*(y+dy));
 if(vx<1||vy<1||vx>=W-3||vy>=H-3)continue;
 const k=vy*W+vx,raw=m.C[i];let color=raw;
 if(colorMix>0){const tone=m.colors[min(255,max(0,round(57+m.L[i]*.91+z*28)))];color=0xff000000;for(let j=0;j<3;j++){const b=j*8;color|=round(((raw>>>b)&255)*(1-colorMix)+((tone>>>b)&255)*colorMix)<<b;}}
 put(k,z,color,i);put(k+1,z,color,i);put(k+W,z,color,i);put(k+W+1,z,color,i);
 if(z>0){put(k+2,z,color,i);put(k+W+2,z,color,i);put(k+2*W+1,z,color,i);}
 }
 return {e,turn,warp,colorMix};
}