# Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only
# Native software offscreen qualifier; no site/device/asset changes.
import ctypes as C, math, json, hashlib, struct, base64, sys
inputs=json.load(sys.stdin)
VERTEX,FRAG,BLOCKS,PACKED=(inputs[k] for k in ['vertex','frag','blocks','packed'])
E=C.CDLL('libEGL.so.1'); G=C.CDLL('libGLESv2.so.2')
def fn(lib,name,ret,args):
 f=getattr(lib,name); f.restype=ret; f.argtypes=args; return f
P=C.c_void_p; I=C.c_int; U=C.c_uint; F=C.c_float; B=C.c_ubyte; S=C.c_char_p
EI=lambda *xs:(I*len(xs))(*xs)
epa=fn(E,'eglGetPlatformDisplay',P,[U,P,P]); ei=fn(E,'eglInitialize',U,[P,P,P]); eb=fn(E,'eglBindAPI',U,[U]); ec=fn(E,'eglChooseConfig',U,[P,P,P,I,P]); ep=fn(E,'eglCreatePbufferSurface',P,[P,P,P]); ectx=fn(E,'eglCreateContext',P,[P,P,P,P]); em=fn(E,'eglMakeCurrent',U,[P,P,P,P]); ee=fn(E,'eglGetError',U,[])
d=epa(0x31DD,None,None); ma=I(); mi=I()
assert d and ei(d,C.byref(ma),C.byref(mi)),hex(ee())
assert eb(0x30A0),hex(ee())
cfg=P(); nc=I(); attrs=EI(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3038)
assert ec(d,attrs,C.byref(cfg),1,C.byref(nc)) and nc.value>=1,hex(ee())
W,H=64,32
surface=ep(d,cfg,EI(0x3057,W,0x3056,H,0x3038)); ctx=ectx(d,cfg,None,EI(0x3098,3,0x3038))
assert surface and ctx and em(d,surface,surface,ctx),hex(ee())

getstr=fn(G,'glGetString',S,[U]); geterr=fn(G,'glGetError',U,[])
cs=fn(G,'glCreateShader',U,[U]); ss=fn(G,'glShaderSource',None,[U,I,P,P]); comp=fn(G,'glCompileShader',None,[U]); gsi=fn(G,'glGetShaderiv',None,[U,U,P]); slog=fn(G,'glGetShaderInfoLog',None,[U,I,P,P])
cp=fn(G,'glCreateProgram',U,[]); at=fn(G,'glAttachShader',None,[U,U]); lk=fn(G,'glLinkProgram',None,[U]); gpi=fn(G,'glGetProgramiv',None,[U,U,P]); plog=fn(G,'glGetProgramInfoLog',None,[U,I,P,P]); use=fn(G,'glUseProgram',None,[U]); gul=fn(G,'glGetUniformLocation',I,[U,S])
def error(tag):
 v=geterr();assert v==0,(tag,hex(v))
def shader(kind,s):
 q=cs(kind); b=s.encode(); lines=(S*1)(b); size=I(len(b)); ss(q,1,lines,C.byref(size));comp(q); status=I();gsi(q,0x8B81,C.byref(status))
 loglen=I();gsi(q,0x8B84,C.byref(loglen)); log=C.create_string_buffer(max(1,loglen.value));slog(q,len(log),None,log)
 assert status.value,(kind,log.value.decode(errors='replace'))
 error('compile shader');return q,log.value.decode(errors='replace')

print(json.dumps({'EGL':[ma.value,mi.value],'GL_VENDOR':getstr(0x1F00).decode(),'GL_RENDERER':getstr(0x1F01).decode(),'GL_VERSION':getstr(0x1F02).decode(),'GLSL':getstr(0x8B8C).decode()}))
def program(vsrc,fsrc,name):
 v,vl=shader(0x8B31,vsrc);f,fl=shader(0x8B30,fsrc);p=cp();at(p,v);at(p,f);lk(p);status=I();gpi(p,0x8B82,C.byref(status));ll=I();gpi(p,0x8B84,C.byref(ll));log=C.create_string_buffer(max(1,ll.value));plog(p,len(log),None,log)
 assert status.value,(name,log.value.decode(errors='replace'));error('link '+name)
 return p,{'vertex':vl,'fragment':fl,'link':log.value.decode(errors='replace')}
UNIFORM='uniform sampler2D opticalHistory; uniform float opticalStrength;'
TAIL='rgb=clamp(rgb,0.,1.)*arrivalExposure; color=vec4(rgb,alpha);'
full={'baseline':VERTEX,**{name:VERTEX.replace(UNIFORM,'uniform vec4 tvSurfacePacket;'+UNIFORM).replace(TAIL,block+TAIL) for name,block in BLOCKS.items()}}
expected={"vertex":"d74eac3d399a2f1c5d8bbfc58b42d24c0e2c6f11b2788705e427e987c087c938","frag":"c31b6477d5a3b9bf76ed4d06c01eaa9dad701d2bd81e946f0057e2e6b579e5de","legacy":"af2ba7a341cf9f6f722807f8e1321894c38d1c4f1fd9ecdf710b5967659f1a82","tear":"89b9fd660811b382c4f3c37099cce02737b35aec08f92029cf4ab94787bda6d1","fixed":"3621cb7dd2b9bfae846cb706d8c367d579f604749cec3184c7ce88fbd5356c4f"}
assert hashlib.sha256(VERTEX.encode()).hexdigest()==expected['vertex'] and hashlib.sha256(FRAG.encode()).hexdigest()==expected['frag']
for name in BLOCKS:assert hashlib.sha256(full[name].encode()).hexdigest()==expected[name]
for name,vs0 in full.items():
 p,logs=program(vs0,FRAG,'full '+name);print(json.dumps({'full_shader':name,'compile_link':'PASS','logs':logs,'tv_packet_location':gul(p,b'tvSurfacePacket')}))
FIX_HEADER="""#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec3 pointOrig;
layout(location=1) in uint word;
layout(location=2) in uint pointId;
layout(location=3) in vec3 inRGB;
layout(location=4) in vec3 inSource;
layout(location=5) in uint flags;
layout(location=6) in float inAlpha;
uniform vec4 tvSurfacePacket;
flat out vec4 fixtureColor;
void main(){
 vec3 orig=pointOrig,rgb=inRGB,sourceRGB=inSource;
 uint id=pointId,normalBits=word,slot=flags>>4u;
 uvec4 a=uvec4(0u,0u,0u,word);a.w&=255u;
 bool sourceInspection=(flags&1u)!=0u,subjectHead=(flags&2u)!=0u,piled=(flags&4u)!=0u,core=(flags&8u)!=0u;
"""
FIX_TAIL="""fixtureColor=vec4(rgb,inAlpha);
 int x=gl_VertexID%64,y=gl_VertexID/64;
 gl_Position=vec4((vec2(float(x)+.5,float(y)+.5)/vec2(64.,32.))*2.-1.,0.,1.);
 gl_PointSize=1.;
}"""
FIX_FRAG="""#version 300 es
precision highp float;flat in vec4 fixtureColor;out vec4 outColor;
void main(){outColor=fixtureColor;}"""
fixtures={}
for name,block in BLOCKS.items():
 p,logs=program(FIX_HEADER+block+FIX_TAIL,FIX_FRAG,'guard fixture '+name);fixtures[name]=p
 print(json.dumps({'guard_fixture':name,'compile_link':'PASS','logs':logs,'packet_loc':gul(p,b'tvSurfacePacket')}))
# Actual 857 layer44 coordinates packed losslessly from SHA/CRC-verified SPZ decode records.
raw=base64.b64decode(PACKED);assert len(raw)==857*10
def rgb(c):return tuple(max(0,min(1,.5+(v/255-.5)*(.2820948/.15))) for v in c)
START,END=1712146,1713003
points=[]
for k in range(857):
 x,y,z,r,g,b,a=struct.unpack_from('<hhhBBBB',raw,k*10)
 c=rgb((r,g,b));points.append({'orig':(x/4096,y/4096,z/4096),'id':START+k,'word':259,'rgb':c,'src':c,'flags':0,'alpha':a/255})
bad=[dict(p,id=END+i) for i,p in enumerate(points)]
seed=points[400]
negative=[
 dict(seed,id=START-1),dict(seed,id=END),dict(seed,word=3),dict(seed,word=771),dict(seed,flags=1),dict(seed,flags=2),dict(seed,flags=4),dict(seed,flags=8),dict(seed,flags=16),
 dict(seed,rgb=(0,0,0)),dict(seed,src=(0,0,0)),dict(seed,orig=(-1.1465,-2.25,1.3)),dict(seed,orig=(-.3845,-2.25,1.3)),dict(seed,orig=(-.8,-2.268,1.3)),dict(seed,orig=(-.8,-2.241,1.3)),dict(seed,orig=(-.8,-2.25,1.074)),dict(seed,orig=(-.8,-2.25,1.563))]
data=points+bad+negative
assert len(data)<W*H
buf=b''.join(struct.pack('<3fII3f3fIf',*p['orig'],p['word'],p['id'],*p['rgb'],*p['src'],p['flags'],p['alpha']) for p in data);assert len(buf)==52*len(data)
gva=fn(G,'glGenVertexArrays',None,[I,P]);bva=fn(G,'glBindVertexArray',None,[U]);gb=fn(G,'glGenBuffers',None,[I,P]);bb=fn(G,'glBindBuffer',None,[U,U]);bd=fn(G,'glBufferData',None,[U,C.c_ssize_t,P,U]); vap=fn(G,'glVertexAttribPointer',None,[U,I,U,B,I,P]);vaip=fn(G,'glVertexAttribIPointer',None,[U,I,U,I,P]);ena=fn(G,'glEnableVertexAttribArray',None,[U]);vao=U();vbo=U();gva(1,C.byref(vao));bva(vao);gb(1,C.byref(vbo));bb(0x8892,vbo);arr=(B*len(buf)).from_buffer_copy(buf);bd(0x8892,len(buf),arr,0x88E4)
for loc,n,off,integer in [(0,3,0,False),(1,1,12,True),(2,1,16,True),(3,3,20,False),(4,3,32,False),(5,1,44,True),(6,1,48,False)]:
 if integer:vaip(loc,n,0x1405,52,C.c_void_p(off))
 else:vap(loc,n,0x1406,0,52,C.c_void_p(off))
 ena(loc)
viewport=fn(G,'glViewport',None,[I,I,I,I]);viewport(0,0,W,H);disable=fn(G,'glDisable',None,[U]);disable(0x0BE2);disable(0x0BD0)
clear=fn(G,'glClear',None,[U]);clearcol=fn(G,'glClearColor',None,[F,F,F,F]);clearcol(0,0,0,0);u4=fn(G,'glUniform4f',None,[I,F,F,F,F]);draw=fn(G,'glDrawArrays',None,[U,I,I]);read=fn(G,'glReadPixels',None,[I,I,I,I,U,U,P]);finish=fn(G,'glFinish',None,[])
error('fixture setup')
def render(name,packet):
 p=fixtures[name];use(p);u4(gul(p,b'tvSurfacePacket'),*packet);clear(0x4000);draw(0,0,len(data));finish();error('draw '+name)
 b=(B*(4*W*H))();read(0,0,W,H,0x1908,0x1401,b);error('read '+name);return bytes(b)
def pix(out,i):return tuple(out[4*i:4*i+4])
def byte(v):return round(max(0,min(1,v))*255)
def close(a,b,t=1):return all(abs(x-y)<=t for x,y in zip(a,b))
checks=0
def check(cond,msg):
 global checks
 checks+=1
 if not cond:raise AssertionError(msg)
def color(p,t):
 x0,y0,z0=p['orig'];sx=(x0+1.1455)/.760;sy=(z0-1.0757)/.4861;by=max(0,min(.999999,sy))*10;row=math.floor(by);edge=by-row;beat=math.floor(t*2)
 shift=math.floor((math.sin(row*1.31+beat*.37)+.45*math.sin(row*.67-beat*.21))*3+.5)/32;x=sx+shift
 split=math.floor((.28+.44*(.5+.5*math.sin(row*1.9+t*.25)))*16+.5)/16
 runner=(.34+t*.075+row*.071)%1
 c=(.008,.009,.025);kind='ground'
 if x>=split and x<split+.25:c=(.04,.14,.95);kind='cobalt'
 if abs(x-(split-.07))<.075:c=(.98,.035,.49);kind='magenta'
 if abs(x-runner)<.0375:c=(.035,.92,.98);kind='cyan'
 if edge<.085 or edge>.93 or x<0 or x>1 or abs(x-(split+.255))<.02:c=(0,0,0);kind='gap'
 return c,kind
baseline=render('tear',(START,END,0,0))
for i,p in enumerate(data):check(close(pix(baseline,i),tuple(map(byte,p['rgb']))+(byte(p['alpha']),)),('source baseline',i,pix(baseline,i)))
check(all(v==0 for v in baseline[len(data)*4:]),'unused pixels not clear')
legacy=render('legacy',(START,END,.94,18));check(legacy==baseline,'legacy original raw-mask guard was not inert')
fixed=render('fixed',(START,END,.94,18));changed_fixed=sum(pix(fixed,i)!=pix(baseline,i) for i in range(857));check(changed_fixed>=800,'separate raw-flag repair not active')
for i in range(857,len(data)):check(pix(fixed,i)==pix(baseline,i),('legacy repair non-screen/neg changed',i))
frames=[];mismatches=[]
for age in [7,12,18,24,29]:
 out=render('tear',(START,END,.94,age));counts={};changed=0
 for i,p in enumerate(points):
  expected_color,kind=color(p,age);expected_pixel=tuple(map(byte,expected_color))+(byte(p['alpha']),)
  actual=pix(out,i)
  counts[kind]=counts.get(kind,0)+1;changed+=actual!=pix(baseline,i)
  if not close(actual,expected_pixel):mismatches.append((age,i,actual,expected_pixel))
  check(actual[3]==pix(baseline,i)[3],('alpha changed',age,i))
 for i in range(857,len(data)):check(pix(out,i)==pix(baseline,i),('non-screen or forbidden point changed',age,i))
 check(out[len(data)*4:]==baseline[len(data)*4:],'unused framebuffer changed')
 check(changed>800 and counts.get('cyan',0)>10 and counts.get('magenta',0)>40 and counts.get('cobalt',0)>80 and counts.get('gap',0)>50,('missing authored regions',age,counts))
 frames.append({'age':age,'changed':changed,'cpu_categories':counts})
check(not mismatches,('GPU/oracle pixel mismatch',len(mismatches),mismatches[:5]))
# Actual existing packet envelope 2-7s fade in, 29-34s fade out. No signal is exact.
for packet in [(START,END,0,36),(START,END,0,2),(0,0,0,18),(START-1,END,.94,18),(START,END+1,.94,18),(START,END,.95,18),(START,END,.94,37),(START,END,.94,-1),(START,END,.00005,18)]:
 check(render('tear',packet)==baseline,('invalid/no-signal changed source',packet))
for age in [3.,32.]:
 e=lambda z:max(0,min(1,z))**2*(3-2*max(0,min(1,z)))
 amount=e((age-2)/5)*(1-e((age-29)/5));out=render('tear',(START,END,.94*amount,age))
 for i,p in enumerate(points):
  c,_=color(p,age);expected_pixel=tuple(byte(p['rgb'][j]*(1-amount)+c[j]*amount) for j in range(3))+(byte(p['alpha']),)
  check(close(pix(out,i),expected_pixel),('fade pixel',age,i,pix(out,i),expected_pixel))
 for i in range(857,len(data)):check(pix(out,i)==pix(baseline,i),('partial fade non-screen changed',age,i))
print(json.dumps({'result':'PASS','checks':checks,'actual_layer44_points':857,'non_screen_id_fixtures':857,'guard_negative_fixtures':len(negative),'total_points':len(data),'framebuffer':[W,H],'original_legacy_inert':True,'separate_legacy_guard_repair_changed':changed_fixed,'tear_frames':frames,'gpu_cpu_mismatches':len(mismatches),'all_gl_errors_zero':True,'alpha_unchanged':True,'fixture':'actual extracted signal vertex blocks on real decoded points and adversarial IDs; original complete vertex and MRT fragment compiled/linked but not full scene drawn'}))
error('final');em(d,None,None,None)
