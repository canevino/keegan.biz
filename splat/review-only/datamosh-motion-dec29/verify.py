# Source-only small-motion codec comparison, software EGL/GLES3 proof.
# Run from repository root: python splat/review-only/datamosh-motion-dec29/verify.py
import os,ctypes as C,ctypes.util,hashlib,re,json,sys,base64
import numpy as np
from pathlib import Path
def shader_source(base,study,name):
 h=re.search(r'const header=`(.*?)`;',base,re.S).group(1)
 b=(re.search(r'const '+name+r'=header\+`(.*?)`;',base,re.S) if name in ('flowFS','codecStudyFS') else re.search(r'export const '+name+r'=`(.*?)`;',study,re.S)).group(1)
 return (h+b).encode()
def run(base,study,output=None):
 os.environ['LIBGL_ALWAYS_SOFTWARE']='1'
 os.environ['EGL_PLATFORM']='surfaceless'
 EGL=C.CDLL(ctypes.util.find_library('EGL'));GL=C.CDLL(ctypes.util.find_library('GLESv2'))
 P=C.c_void_p;I=C.c_int;U=C.c_uint;F=C.c_float
 def bind(lib,n,r,*a):
  x=getattr(lib,n);x.restype=r;x.argtypes=a;return x
 display=bind(EGL,'eglGetDisplay',P,P)(None);assert display
 major=I();minor=I();assert bind(EGL,'eglInitialize',U,P,C.POINTER(I),C.POINTER(I))(display,C.byref(major),C.byref(minor))
 assert bind(EGL,'eglBindAPI',U,U)(0x30A0)
 attrs=(I*15)(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3038,0,0)
 config=P();count=I();assert bind(EGL,'eglChooseConfig',U,P,C.POINTER(I),C.POINTER(P),I,C.POINTER(I))(display,attrs,C.byref(config),1,C.byref(count)) and count.value
 W,H=192,128; HW,HH=W//2,H//2
 surf=bind(EGL,'eglCreatePbufferSurface',P,P,P,C.POINTER(I))(display,config,(I*5)(0x3057,W,0x3056,H,0x3038))
 ctx=bind(EGL,'eglCreateContext',P,P,P,P,C.POINTER(I))(display,config,None,(I*3)(0x3098,3,0x3038))
 assert ctx and surf and bind(EGL,'eglMakeCurrent',U,P,P,P,P)(display,surf,surf,ctx)
 get=bind(GL,'glGetString',C.c_char_p,U);renderer=get(0x1F01).decode();version=get(0x1F02).decode();assert 'llvmpipe' in renderer.lower() or 'soft' in renderer.lower(),renderer
 error=bind(GL,'glGetError',U)
 create=bind(GL,'glCreateShader',U,U);source=bind(GL,'glShaderSource',None,U,I,C.POINTER(C.c_char_p),C.POINTER(I));compile_=bind(GL,'glCompileShader',None,U);status=bind(GL,'glGetShaderiv',None,U,U,C.POINTER(I));log=bind(GL,'glGetShaderInfoLog',None,U,I,C.POINTER(I),C.c_char_p)
 def compile_shader(t,src):
  sh=create(t);ptr=C.c_char_p(src);source(sh,1,C.byref(ptr),None);compile_(sh);ok=I();status(sh,0x8B81,C.byref(ok))
  if not ok.value:
   buf=C.create_string_buffer(8192);log(sh,len(buf),None,buf);raise AssertionError(buf.value.decode())
  return sh
 vs=compile_shader(0x8B31,b'#version 300 es\nout vec2 uv;void main(){vec2 q=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); uv=q;gl_Position=vec4(q*2.-1.,0.,1.);}')
 def make_program(name):
  fs=compile_shader(0x8B30,shader_source(base,study,name))
  prog=bind(GL,'glCreateProgram',U)();att=bind(GL,'glAttachShader',None,U,U);att(prog,vs);att(prog,fs);bind(GL,'glLinkProgram',None,U)(prog)
  ok=I();bind(GL,'glGetProgramiv',None,U,U,C.POINTER(I))(prog,0x8B82,C.byref(ok));assert ok.value
  return prog

 oldflow=make_program('flowFS');newflow=make_program('fineFlowBody')
 oldcodec=make_program('codecStudyFS');newcodec=make_program('confidencePredictBody')
 fw,fh=W//16,H//16;reach=8.
 use=bind(GL,'glUseProgram',None,U);viewport=bind(GL,'glViewport',None,I,I,I,I)
 genVAO=bind(GL,'glGenVertexArrays',None,I,C.POINTER(U));vao=U();genVAO(1,C.byref(vao));bind(GL,'glBindVertexArray',None,U)(vao)
 loc=bind(GL,'glGetUniformLocation',I,U,C.c_char_p);u1i=bind(GL,'glUniform1i',None,I,I);u1f=bind(GL,'glUniform1f',None,I,F);u2f=bind(GL,'glUniform2f',None,I,F,F)
 gen=bind(GL,'glGenTextures',None,I,C.POINTER(U));active=bind(GL,'glActiveTexture',None,U);bt=bind(GL,'glBindTexture',None,U,U);param=bind(GL,'glTexParameteri',None,U,U,I);image=bind(GL,'glTexImage2D',None,U,I,I,I,I,I,U,U,P)
 tex=[]
 for unit in range(5):
  t=U();gen(1,C.byref(t));tex.append(t);active(0x84C0+unit);bt(0x0DE1,t.value)
  for k,v in [(0x2800,0x2601),(0x2801,0x2601),(0x2802,0x812F),(0x2803,0x812F)]:param(0x0DE1,k,v)
 def upload(unit,arr):
  active(0x84C0+unit);bt(0x0DE1,tex[unit].value)
  image(0x0DE1,0,0x8058,arr.shape[1],arr.shape[0],0,0x1908,0x1401,arr.ctypes.data_as(P))
 for prog in (oldflow,newflow,oldcodec,newcodec):
  use(prog);u2f(loc(prog,b'size'),W,H);u2f(loc(prog,b'fieldSize'),fw,fh);u1f(loc(prog,b'reach'),reach)
  for n,i in [(b'image',0),(b'previous',1),(b'flow',2),(b'previousFlow',3),(b'memory',4)]:u1i(loc(prog,n),i)
 draw=bind(GL,'glDrawArrays',None,U,I,I);read=bind(GL,'glReadPixels',None,I,I,I,I,U,U,P)
 bind(GL,'glDisable',None,U)(0x0BD0)
 def render(prog,w,h):
  use(prog);viewport(0,0,w,h);draw(0x0004,0,3)
  out=np.zeros((h,w,4),np.uint8);read(0,0,w,h,0x1908,0x1401,out.ctypes.data_as(P));assert error()==0
  return out
 def field(prog,cur,prev):
  upload(0,cur);upload(1,prev);return render(prog,fw,fh)
 def codec(prog,cur,prev,flow,last,mem,age,key=False,diag=False,ready=True):
  for i,a in enumerate([cur,prev,flow,last,mem]):upload(i,a)
  use(prog);u1f(loc(prog,b'amount'),0. if key and prog==oldcodec else 1.);u1f(loc(prog,b'age'),age)
  u1i(loc(prog,b'keyframe'),int(key));u1i(loc(prog,b'diagnostic'),int(diag));u1i(loc(prog,b'previousFlowReady'),int(ready))
  return render(prog,W,H)
 # Original generated moving profile-like shape with a textured surface.
 # Hue changes with nearly constant luma force the predictor to carry prior
 # chroma; its motion evidence must still measure current raw luma.
 y,x=np.mgrid[0:H,0:W]
 rng=np.random.default_rng(6402)
 tile=rng.integers(45,190,(H,W+100),dtype=np.int16)
 def source(n,epoch=0):
  dx=(n%12)*2;xx=x-dx
  shape=(((xx-86)/64)**2+((y-64)/50)**2<1)|((xx>=125)&(xx<153)&(abs(y-65)<(153-xx)*.44))
  a=tile[y,xx+48]
  # Red/green and blue/green pairs preserve approximate luma across changes.
  r=np.clip(a+(33 if n<2 or n==12 else -22),0,255)
  b=np.clip(a+(-32 if n<2 or n==12 else 37),0,255)
  g=np.clip(a-(.2126*(r-a)+.0722*(b-a))/.7152,0,255)
  img=np.zeros((H,W,4),np.uint8)
  img[:,:,:3]=np.stack((r,g,b),axis=-1)*shape[:,:,None]
  # flat, low-confidence region deliberately changes after first frame;
  # current revealed surface should refresh rather than lock stale texture.
  patch=(x>=16)&(x<48)&(y>=16)&(y<48)
  img[patch,:3]=(150,40,20) if n%12<2 else (25,108,195)
  # stable textured region proving legitimate zero motion, not blank field.
  static=(x>=160)&(x<184)&(y>=82)&(y<114)
  staticL=tile[y,x+48]
  img[static,:3]=np.stack((staticL,staticL,staticL),axis=-1)[static]
  img[:,:,3]=255
  return img
 def decode(f):return np.rint((f[:,:,:2].astype(float)/255.-.5)*4*reach).astype(int)
 blank=np.zeros((fh,fw,4),np.uint8);blank[:,:,:2]=128;blank[:,:,3]=255
 prev=source(0);om=nm=prev.copy();last=blank.copy();shots=[]
 measuredOld=measuredNew=eligible=0;staleOld=staleNew=knownCarry=stationaryCarry=rescueCarry=0;recovery=0;captured=0;exactAdvection=0
 # field centers near the moving shape interior, excluding flat and stationary controls.
 yy,xx=np.mgrid[0:fh,0:fw];cx=(xx+.5)*16;cy=(yy+.5)*16
 for n in range(24):
  cur=source(n);key=n in (0,12)
  if key:
   of=nf=blank.copy();last=blank.copy()
   om=codec(oldcodec,cur,prev,of,last,om,n/24,key=True)
   nm=codec(newcodec,cur,prev,nf,last,nm,n/24,key=True)
   assert np.array_equal(om,cur) and np.array_equal(nm,cur);recovery+=1
  else:
   of=field(oldflow,cur,prev);nf=field(newflow,cur,prev);captured+=2
   do,dn=decode(of),decode(nf)
   inner=(((cx-((n%12)*2)-86)/51)**2+((cy-64)/37)**2<1)&~((cx<49)&(cy<49))
   eligible+=int(inner.sum())
   measuredOld+=int((inner&(do[:,:,0]==-2)&(do[:,:,1]==0)&(of[:,:,2]>=31)).sum())
   measuredNew+=int((inner&(dn[:,:,0]==-2)&(dn[:,:,1]==0)&(nf[:,:,2]>=31)).sum())
   diag=codec(newcodec,cur,prev,nf,last,nm,n/24,diag=True,ready=n not in (1,13))
   oldprev=om;newprev=nm
   om=codec(oldcodec,cur,prev,of,last,om,n/24)
   nm=codec(newcodec,cur,prev,nf,last,nm,n/24,ready=n not in (1,13))
   state=np.rint(diag[:,:,0].astype(float)*3/255).astype(int)
   fresh=state==0
   assert np.array_equal(nm[fresh],cur[fresh]),n
   moving=state==2;stationary=state==1;rescued=state==3
   # Independent old-memory integer-coordinate oracle for every accepted block.
   dx=np.rint(diag[:,:,1].astype(float)/255.*4*reach-2*reach).astype(int)
   dy=np.rint(diag[:,:,2].astype(float)/255.*4*reach-2*reach).astype(int)
   accepted=state>0
   sx=np.clip(x+dx,0,W-1);sy=np.clip(y+dy,0,H-1)
   expected=newprev[sy,sx]
   assert np.max(np.abs(nm[accepted].astype(int)-expected[accepted].astype(int)),initial=0)<=1,n
   exactAdvection+=int(accepted.sum())
   knownCarry+=int((moving&np.any(nm[:,:,:3]!=cur[:,:,:3],axis=-1)).sum())
   stationaryCarry+=int(stationary.sum());rescueCarry+=int(rescued.sum())
   patch=(x>=18)&(x<46)&(y>=18)&(y<46)
   staleOld+=int((patch&np.any(om[:,:,:3]!=cur[:,:,:3],axis=-1)).sum())
   staleNew+=int((patch&np.any(nm[:,:,:3]!=cur[:,:,:3],axis=-1)).sum())
   last=nf.copy()
  if n in [0,3,6,11,12,15,18,23]:shots.append((n,np.concatenate((cur[:,:,:3],om[:,:,:3],nm[:,:,:3]),axis=1)[::-1]))
  prev=cur
 assert measuredNew>measuredOld+100 and measuredNew>eligible*.5,(measuredNew,measuredOld,eligible)
 assert knownCarry>10000 and stationaryCarry>1000 and staleNew<staleOld and recovery==2,(knownCarry,stationaryCarry,staleOld,staleNew)
 # Controlled exact low-confidence transient: use actual source frame pair,
 # but supply a deliberately suppressed current field and a prior vector.
 # This isolates the predictor decision from estimator performance.
 prev=source(5);cur=source(6)
 suppressed=blank.copy();prior=blank.copy();prior[:,:,:2]=[112,128];prior[:,:,2]=255
 mem=source(2)
 diagnostic=codec(newcodec,cur,prev,suppressed,prior,mem,.25,diag=True)
 candidate=codec(newcodec,cur,prev,suppressed,prior,mem,.25)
 state=np.rint(diagnostic[:,:,0].astype(float)*3/255).astype(int)
 rescued=state==3;assert rescued.sum()>500
 # Same source pair, no verified preceding field: exact clean fresh.
 noPrior=codec(newcodec,cur,prev,suppressed,prior,mem,.25,ready=False)
 assert np.array_equal(noPrior,cur)
 uncertain=state==0;assert np.array_equal(candidate[uncertain],cur[uncertain])
 # Deliberately wrong prior vector and abrupt change cannot be accepted on
 # a uniform disagreement control. Keyframe always refreshes even if vector valid.
 badcur=cur.copy();badcur[:,:,:3]=[255,255,255];badprev=prev.copy();badprev[:,:,:3]=0
 bad=codec(newcodec,badcur,badprev,suppressed,prior,mem,.25)
 assert np.array_equal(bad,badcur)
 reset=codec(newcodec,cur,prev,suppressed,prior,mem,.25,key=True)
 assert np.array_equal(reset,cur)
 if output:
  from PIL import Image,ImageDraw
  sheet=Image.new('RGB',(W*3,(H+18)*len(shots)),(236,231,215))
  for i,(n,shot) in enumerate(shots):
   ImageDraw.Draw(sheet).text((4,i*(H+18)+2),f'Frame {n} | current / exact existing / fine-motion confidence study',fill=(17,17,15))
   sheet.paste(Image.fromarray(shot),(0,i*(H+18)+18))
  if output=='-':
   import io
   b=io.BytesIO();sheet.save(b,format='PNG');print('PNG:'+base64.b64encode(b.getvalue()).decode())
  else:sheet.save(output)
 print(json.dumps({'renderer':renderer,'version':version,'source_frames':24,'actual_field_draws':captured,'eligible_moving_blocks':eligible,'exact_small_motion_existing':measuredOld,'exact_small_motion_candidate':measuredNew,'exact_integer_memory_advection_pixels':exactAdvection,'candidate_changed_measured_motion_pixels':knownCarry,'reliable_zero_motion_predict_pixels':stationaryCarry,'actual_source_one_frame_rescue_pixels':rescueCarry,'flat_patch_stale_pixels_existing':staleOld,'flat_patch_stale_pixels_candidate':staleNew,'controlled_rescue_pixels':int(rescued.sum()),'exact_keyframes':recovery+1,'no_prior_exact_current':True,'wrong_source_exact_current':True,'unknown_pixels_exact_current':True,'gl_error':0,'native':False,
 'sha256':{n:hashlib.sha256(shader_source(base,study,n)).hexdigest() for n in ['flowFS','codecStudyFS','fineFlowBody','confidencePredictBody']}}))
if __name__=='__main__':
 base=Path('splat/engine/review-next1-ui2-effects-measured1.js').read_bytes()
 assert hashlib.sha1(b'blob '+str(len(base)).encode()+b'\0'+base).hexdigest()=='86f8fa33d86a67ee94f59383e89b68fc2dd7867f'
 run(base.decode(),Path('splat/review-only/datamosh-motion-dec29/study.mjs').read_text(),sys.argv[1] if len(sys.argv)>1 else None)
