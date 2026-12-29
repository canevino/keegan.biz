# Standalone timings only. This executes the pinned synthetic GLES fixture.
from pathlib import Path
import hashlib,os,time,statistics
root=Path(__file__).resolve().parents[3]
os.chdir(root)
p=Path('splat/review-only/slit-history-dec29/verify-motion.py')
raw=p.read_bytes()
assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='c87dcdd4100842c4875e53c9a6dd394b3dfa458c'
s=raw.decode()
def insert(at,pre,post):
 global s
 assert s.count(at)==1
 s=s.replace(at,pre+at+post)
insert('   layer=r[\'layer\'];use(capture);','   start=time.perf_counter_ns()\n','')
insert('   draw(0x0004,0,3);assert error()==0','', '\n   captureTimes.append((time.perf_counter_ns()-start)/1e6)')
insert('  bindfb(0x8D40,0);viewport(0,0,W,H);use(display_prog)','  start=time.perf_counter_ns()\n','')
insert('read(0,0,W,H,0x1908,0x1401,out.ctypes.data_as(P));assert error()==0','','\n  displayTimes.append((time.perf_counter_ns()-start)/1e6)')
captureTimes=[];displayTimes=[]
start=time.perf_counter()
exec(compile(s,str(p),'exec'))
elapsed=time.perf_counter()-start
print('total seconds including synthetic generation and validation',round(elapsed,3))
for label,samples in [('capture submission',captureTimes),('display plus readback',displayTimes)]:
 print(label,len(samples),'median ms',round(statistics.median(samples),4))
