# Standalone GLES proof using the pinned study's EGL setup. No browser claims.
from pathlib import Path
import hashlib
root=Path(__file__).resolve().parent
study=root.parent/'datamosh-motion-dec29'
source=(study/'verify.py').read_bytes()
assert hashlib.sha1(b'blob '+str(len(source)).encode()+b'\0'+source).hexdigest()=='a3fb166570974ebd3f5db28e87d7c476a662dcd2'
prefix=source.decode().split(' prev=source(0);')[0]
smoke="""
 import time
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
 frames=[source(n) for n in range(24)]
 def trial(fine):
  duration=[];stale=0;matches=0;count=0;changed=0;promotions=0;done=None
  results=[]
  flow,codecprog=(newflow,newcodec) if fine else (oldflow,oldcodec)
  for n,cur in enumerate(frames):
   prior=False
   if done:
    status=poll(done,0,0);drop(done);done=None
    assert status in (0x911A,0x911C)
    prior=True;promotions+=1
   if n in (0,12):
    mem=cur.copy();results.append(mem);continue
   current=2+n%2 if fine else 2
   start=time.perf_counter_ns()
   upload(0,cur);upload(1,frames[n-1]);upload(4,mem)
   switch(0x8D40,fb.value)
   attach(0x8D40,0x8CE0,0x0DE1,tex[current].value,0)
   assert complete(0x8D40)==0x8CD5
   use(flow);viewport(0,0,fw,fh);draw(4,0,3)
   switch(0x8D40,0);use(codecprog)
   for k,v in [(b'flow',current),(b'previousFlow',5-current),(b'previousFlowReady',int(prior)),(b'keyframe',0),(b'diagnostic',0)]:
    u1i(loc(codecprog,k),v)
   u1f(loc(codecprog,b'amount'),1.);u1f(loc(codecprog,b'age'),n/24)
   viewport(0,0,W,H);draw(4,0,3)
   if fine and n not in (11,23):
    done=fence(0x9117,0);assert done;flush()
   mem=np.empty_like(cur);read(0,0,W,H,0x1908,0x1401,mem.ctypes.data_as(P))
   duration.append((time.perf_counter_ns()-start)/1e6)
   results.append(mem)
   switch(0x8D40,fb.value)
   raw=np.empty_like(blank);read(0,0,fw,fh,0x1908,0x1401,raw.ctypes.data_as(P))
   switch(0x8D40,0);assert error()==0
   yy,xx=np.mgrid[0:fh,0:fw];cx=(xx+.5)*16;cy=(yy+.5)*16
   inner=(((cx-((n%12)*2)-86)/51)**2+((cy-64)/37)**2<1)&~((cx<49)&(cy<49))
   d=decode(raw)
   matches+=int((inner&(d[:,:,0]==-2)&(d[:,:,1]==0)&(raw[:,:,2]>=31)).sum())
   count+=int(inner.sum())
   diff=np.any(mem[:,:,:3]!=cur[:,:,:3],axis=-1)
   stale+=int(diff[18:46,18:46].sum());changed+=int(diff.sum())
  print(dict(fine=fine,median_ms=round(float(np.median(duration)),3),p95_ms=round(float(np.percentile(duration,95)),3),changed=changed,stale=stale,matches=matches,count=count,promotions=promotions))
  assert count==488 and matches==(488 if fine else 0)
  if fine:assert stale==0 and promotions==20
  return np.stack(results)
 print(renderer,version,W,H,fw,fh)
 before=trial(False);after=trial(True)
 print('different RGB pixels',np.any(before[:,:,:,:3]!=after[:,:,:,:3],axis=-1).sum())
 bind(GL,'glDeleteFramebuffers',None,I,C.POINTER(U))(1,C.byref(fb))
 assert error()==0
"""
scope={}
exec(prefix+smoke,scope)
scope['run']((root.parents[1]/'engine/review-next1-ui2-effects-measured1.js').read_text(),(study/'study.mjs').read_text())
