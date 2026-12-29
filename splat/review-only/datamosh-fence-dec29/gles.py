# Standalone GLES proof using the pinned study's EGL setup. No browser claims.
from pathlib import Path
import hashlib
root=Path(__file__).resolve().parent
study=root.parent/'datamosh-motion-dec29'
source=(study/'verify.py').read_bytes()
assert hashlib.sha1(b'blob '+str(len(source)).encode()+b'\0'+source).hexdigest()=='a3fb166570974ebd3f5db28e87d7c476a662dcd2'
prefix=source.decode().split(' # Original generated moving profile')[0]
smoke="""
 fence=bind(GL,'glFenceSync',P,U,U)
 poll=bind(GL,'glClientWaitSync',U,P,U,C.c_uint64)
 drop=bind(GL,'glDeleteSync',None,P)
 flush=bind(GL,'glFlush',None)
 fb=U()
 bind(GL,'glGenFramebuffers',None,I,C.POINTER(U))(1,C.byref(fb))
 switch=bind(GL,'glBindFramebuffer',None,U,U)
 attach=bind(GL,'glFramebufferTexture2D',None,U,U,U,U,I)
 complete=bind(GL,'glCheckFramebufferStatus',U,U)
 for unit in [2,3]:upload(unit,np.zeros((fh,fw,4),np.uint8))
 raw=np.random.default_rng(80).integers(0,256,(H,W,4),dtype=np.uint8)
 raw[:,:,3]=255
 upload(4,raw)
 done=None
 ready=0
 for i in range(8):
  if done:
   state=poll(done,0,0);drop(done)
   assert state in (0x911A,0x911B,0x911C)
   if state==0x911B:break
   ready+=1
  current=2+i%2
  upload(0,np.roll(raw,2*(i+1),axis=1));upload(1,np.roll(raw,2*i,axis=1))
  switch(0x8D40,fb.value)
  attach(0x8D40,0x8CE0,0x0DE1,tex[current].value,0)
  assert complete(0x8D40)==0x8CD5
  use(newflow);viewport(0,0,fw,fh);draw(4,0,3)
  switch(0x8D40,0)
  use(newcodec)
  for k,v in [(b'flow',current),(b'previousFlow',5-current),(b'previousFlowReady',int(i>0)),(b'keyframe',0),(b'diagnostic',0)]:
   u1i(loc(newcodec,k),v)
  u1f(loc(newcodec,b'amount'),1.);u1f(loc(newcodec,b'age'),i/30)
  viewport(0,0,W,H);draw(4,0,3)
  done=fence(0x9117,0);assert done;flush()
  assert error()==0
  # Evidence readback only. This can drain GPU work before the next poll.
  pixels=np.zeros((H,W,4),np.uint8);read(0,0,W,H,0x1908,0x1401,pixels.ctypes.data_as(P))
  assert pixels[:,:,:3].std()>5 and error()==0
 else:drop(done)
 bind(GL,'glDeleteFramebuffers',None,I,C.POINTER(U))(1,C.byref(fb))
 assert ready==7 and error()==0
 print(bind(GL,'glGetString',C.c_char_p,U)(0x1F01), '8 ping-pong draws, 7 signaled zero-time polls, GL clean')
"""
scope={}
exec(prefix+smoke,scope)
scope['run']((root.parents[1]/'engine/review-next1-ui2-effects-measured1.js').read_text(),(study/'study.mjs').read_text())
