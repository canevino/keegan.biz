# Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only
# Offscreen GLES fixture. No WebGL/browser/native system-settings changes.
import ctypes as C, math, json, hashlib, re
from pathlib import Path
root=Path(__file__).resolve().parents[2]/'engine'
def pinned(name,digest):
 b=(root/name).read_bytes()
 if hashlib.sha256(b).hexdigest()!=digest: raise RuntimeError('Source changed: '+name)
 return b.decode('utf-8')
effect=pinned('review-next1-ui2-effects-asciitone1.js','57b5e13828976df470c3e3812c1628aa39f8af6589a8647a3181dbf958c947a0')
shaders=pinned('review-next1-shaders.js','6af38be124591198e5e9c2b30ee9d2493cd6e5a1f03330ab1b2ebec7136d0d85')
header=re.search(r'const header=`([\s\S]*?)`;',effect).group(1)
TONE=header+re.search(r'const asciiToneFS=header\+`([\s\S]*?)`;',effect).group(1)
OLD=header+re.search(r'const asciiReplaceFS=header\+`([\s\S]*?)`;',effect).group(1)
VERTEX=re.search(r'export const postVS=`([\s\S]*?)`;',shaders).group(1)
expected=['2f13c677ea25982597b5d95dde955edd3ef5cac6de64498bba04d54a9106fa9d','6eb20f62dd2b07db42c9329f261ca07e6a1fea89d5598a155ec9e1a296b4e440','768ac1f2a7168f8983ede07864569e26b0fc4ad38d0a8b9ed717aa615eb655a2']
assert [hashlib.sha256(s.encode()).hexdigest() for s in [VERTEX,TONE,OLD]]==expected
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
W,H=48,32
surface=ep(d,cfg,EI(0x3057,W,0x3056,H,0x3038)); ctx=ectx(d,cfg,None,EI(0x3098,3,0x3038))
assert surface and ctx and em(d,surface,surface,ctx),hex(ee())
getstr=fn(G,'glGetString',S,[U]); geterr=fn(G,'glGetError',U,[])
print(json.dumps({'EGL':[ma.value,mi.value],'GL_VENDOR':getstr(0x1F00).decode(),'GL_RENDERER':getstr(0x1F01).decode(),'GL_VERSION':getstr(0x1F02).decode(),'GLSL':getstr(0x8B8C).decode(),'source_sha256':[hashlib.sha256(s.encode()).hexdigest() for s in [VERTEX,TONE,OLD]]}))
cs=fn(G,'glCreateShader',U,[U]); ss=fn(G,'glShaderSource',None,[U,I,P,P]); comp=fn(G,'glCompileShader',None,[U]); gsi=fn(G,'glGetShaderiv',None,[U,U,P]); slog=fn(G,'glGetShaderInfoLog',None,[U,I,P,P])
cp=fn(G,'glCreateProgram',U,[]); at=fn(G,'glAttachShader',None,[U,U]); lk=fn(G,'glLinkProgram',None,[U]); gpi=fn(G,'glGetProgramiv',None,[U,U,P]); plog=fn(G,'glGetProgramInfoLog',None,[U,I,P,P]); use=fn(G,'glUseProgram',None,[U]); gul=fn(G,'glGetUniformLocation',I,[U,S])
def error(tag):
 v=geterr();assert v==0,(tag,hex(v))
def shader(kind,s):
 q=cs(kind); b=s.encode(); lines=(S*1)(b); size=I(len(b)); ss(q,1,lines,C.byref(size));comp(q); status=I();gsi(q,0x8B81,C.byref(status))
 loglen=I();gsi(q,0x8B84,C.byref(loglen)); log=C.create_string_buffer(max(1,loglen.value));slog(q,len(log),None,log)
 assert status.value,(kind,log.value.decode(errors='replace'))
 error('compile shader');return q,log.value.decode(errors='replace')
v,vl=shader(0x8B31,VERTEX)
programs={};logs={}
for name,src in [('tone',TONE),('legacy',OLD)]:
 f,fl=shader(0x8B30,src); p=cp();at(p,v);at(p,f);lk(p);status=I();gpi(p,0x8B82,C.byref(status)); ll=I();gpi(p,0x8B84,C.byref(ll));log=C.create_string_buffer(max(1,ll.value));plog(p,len(log),None,log);assert status.value,(name,log.value.decode(errors='replace'));programs[name]=p;logs[name]={'fragment':fl,'link':log.value.decode(errors='replace')};error('link '+name)
print(json.dumps({'compile_and_link':'PASS','vertex_log':vl,'logs':logs,'tone_array_location':gul(programs['tone'],b'glyphCoverage[0]')}))
assert gul(programs['tone'],b'glyphCoverage[0]')>=0
gva=fn(G,'glGenVertexArrays',None,[I,P]); bva=fn(G,'glBindVertexArray',None,[U]); vao=U();gva(1,C.byref(vao));bva(vao)
viewport=fn(G,'glViewport',None,[I,I,I,I]);viewport(0,0,W,H);disable=fn(G,'glDisable',None,[U]);disable(0x0BE2);disable(0x0BD0)
gt=fn(G,'glGenTextures',None,[I,P]); bt=fn(G,'glBindTexture',None,[U,U]); ti=fn(G,'glTexImage2D',None,[U,I,I,I,I,I,U,U,P]); tp=fn(G,'glTexParameteri',None,[U,U,I]); active=fn(G,'glActiveTexture',None,[U]); pi=fn(G,'glPixelStorei',None,[U,I]);pi(0x0CF5,1);pi(0x0D05,1)
u1i=fn(G,'glUniform1i',None,[I,I]);u1f=fn(G,'glUniform1f',None,[I,F]);u2f=fn(G,'glUniform2f',None,[I,F,F]);u3f=fn(G,'glUniform3f',None,[I,F,F,F]);u1fv=fn(G,'glUniform1fv',None,[I,I,P]);draw=fn(G,'glDrawArrays',None,[U,I,I]);read=fn(G,'glReadPixels',None,[I,I,I,I,U,U,P]);finish=fn(G,'glFinish',None,[])
def texture(w,h,data):
 q=U();gt(1,C.byref(q));bt(0x0DE1,q);arr=(B*len(data)).from_buffer_copy(data);ti(0x0DE1,0,0x8058,w,h,0,0x1908,0x1401,arr)
 for k,v in [(0x2801,0x2601),(0x2800,0x2601),(0x2802,0x812F),(0x2803,0x812F)]:tp(0x0DE1,k,v)
 error('texture upload');return q.value
atlas=bytearray(800*320*4);rows=[]
for r in range(8):
 row=[round(255*(.40+.045*r)*(i/15)**(.7+.15*r)) for i in range(16)]
 assert row[0]==0 and row[-1]>0
 rows.append(row)
 for c in range(20):
  a=row[c] if c<16 else 255
  for y in range(40):
   start=((r*40+y)*800+c*40)*4
   atlas[start:start+160]=bytes([255,255,255,a])*40
glyphs=texture(800,320,atlas)
def uniform_source(rgb,a=255):
 return bytes([*rgb,a])*(W*H),bytes([0,0,0,a])*(W*H)
def upload_src(data,coverage):return texture(W,H,data),texture(W,H,coverage)
def render(name,source,cov,row=0,amount=1,bg=(0,0,0)):
 p=programs[name];use(p)
 for unit,key,tex in [(5,'image',source),(6,'glyphs',glyphs),(7,'coverageTex',cov)]:
  active(0x84C0+unit);bt(0x0DE1,tex);u1i(gul(p,key.encode()),unit)
 u2f(gul(p,b'size'),W,H);u1f(gul(p,b'asciiAmount'),amount);u1f(gul(p,b'cellPx'),8.);u1i(gul(p,b'glyphRow'),row);u3f(gul(p,b'previewBg'),*bg)
 if name=='tone':u1fv(gul(p,b'glyphCoverage[0]'),16,(F*16)(*[v/255 for v in rows[row]]))
 draw(4,0,3);finish();error('draw '+name)
 out=(B*(W*H*4))();read(0,0,W,H,0x1908,0x1401,out);error('readback '+name);return bytes(out)
def pixel(data,x,y):return tuple(data[(y*W+x)*4:(y*W+x)*4+4])
def close3(a,b,t=1):return all(abs(a[i]-b[i])<=t for i in range(3))
checks=0
def check(v,msg):
 global checks
 checks+=1
 if not v: raise AssertionError(msg)
rgb=(40,130,180); raw,cov=uniform_source(rgb); st,ct=upload_src(raw,cov); results=[]
for row in range(8):
 peak=max(rgb);target=peak/255*rows[row][-1]
 i=min(range(16),key=lambda i:abs(rows[row][i]-target))
 expected=[round(x/peak*rows[row][i]) for x in rgb]; calibrated=render('tone',st,ct,row); baseline=render('legacy',st,ct,row)
 c=pixel(calibrated,20,16);old=pixel(baseline,20,16)
 check(close3(c,expected),('tone center',row,c,expected))
 check(all(close3(pixel(calibrated,x,y),expected) and pixel(calibrated,x,y)[3]==255 for y in range(H) for x in range(W)),('flat field',row))
 ideal=[x/255*rows[row][-1] for x in rgb];target_error=sum(abs(c[k]-ideal[k]) for k in range(3));old_error=sum(abs(old[k]-ideal[k]) for k in range(3))
 check(target_error<old_error,('not closer to measured ideal',row,target_error,old_error))
 results.append({'row':row,'glyph':i,'native':c,'expected':expected,'legacy':old,'calibrated_error':round(target_error,3),'old_error':round(old_error,3)})
# Real framebuffer comparisons: synthetic premultiplied source, opaque core, partial alpha edges and a hole.
src=bytearray(W*H*4); mask=bytearray(W*H*4)
for y in range(H):
 for x in range(W):
  if 5<=x<=42 and 4<=y<=27 and not (22<=x<=25 and 12<=y<=19):
   a=51 if x in [5,42] or y in [4,27] else 255
   rgb2=tuple(round(v*a/255) for v in (45,165,205))
   k=(y*W+x)*4;src[k:k+4]=bytes([*rgb2,a]);mask[k+3]=a
st2,ct2=upload_src(src,mask);bg=(.1,.6,.8)
b0=render('tone',st2,ct2,3,0);c0=render('tone',st2,ct2,3,0,bg);b1=render('tone',st2,ct2,3,1);c1=render('tone',st2,ct2,3,1,bg);legacy1=render('legacy',st2,ct2,3,1)
outside=0;inside=0;partial=0
for y in range(H):
 for x in range(W):
  k=(y*W+x)*4;a=src[k+3];original=src[k:k+3];bg_expected=tuple(round(original[i]+bg[i]*255*(1-a/255)) for i in range(3))
  check(close3(pixel(b0,x,y),original,0),('amount0 black recovery',x,y))
  check(close3(pixel(c0,x,y),bg_expected,1),('amount0 background recovery',x,y))
  if a==0:
   outside+=1;check(close3(pixel(b1,x,y),(0,0,0),0),('outside black',x,y));check(close3(pixel(c1,x,y),tuple(round(v*255) for v in bg),1),('outside vivid',x,y))
  else:
   inside+=1;check(all(0<=v<=255 for v in pixel(b1,x,y)),('inside finite',x,y))
   if a<255:partial+=1
check(any(pixel(b1,x,y)[:3]!=pixel(legacy1,x,y)[:3] for y in range(H) for x in range(W) if mask[(y*W+x)*4+3]==255),'new output never differs')
zsrc,zcov=uniform_source((0,0,0));zt,zc=upload_src(zsrc,zcov)
for row in range(8):
 out=render('tone',zt,zc,row,1,bg);check(all(close3(pixel(out,x,y),tuple(round(v*255) for v in bg),1) for y in range(H) for x in range(W)),('black source uses blank glyph',row))
 print('row blank',row,'PASS')
print(json.dumps({'result':'PASS','assertions':checks,'rows':results,'outside_pixels':outside,'inside_pixels':inside,'partial_alpha_pixels':partial,'size':[W,H],'all_gl_errors_zero':True,'fixture':'synthetic flat-alpha glyph tile atlas; real GLES3 offscreen outputs; no actual browser or real fonts'}))
error('final');em(d,None,None,None)
