# AGPL-3.0-only. Generate optional synthetic light surfaces behind measured window panes.
# Usage: python tools/generate_window_lights.py assets
import gzip, hashlib, json, struct, sys
from pathlib import Path
import numpy as np
root=Path(sys.argv[1]); pts=[]
# Each panel is inside the measured sash; leave the original mullions open.
for xs,zs in [([(.14,.34),(.37,.57),(.60,.77)],[(1.17,1.48),(1.53,1.88),(1.93,2.27)]),([(-2.28,-2.09),(-2.04,-1.83),(-1.79,-1.60)],[(1.14,1.46),(1.51,1.84),(1.89,2.21)])]:
 for x0,x1 in xs:
  for z0,z1 in zs:
   for x in np.linspace(x0,x1,max(2,int((x1-x0)/.025)+1)):
    for z in np.linspace(z0,z1,max(2,int((z1-z0)/.025)+1)):
     pts.append((x,-3.035,z))
p=np.array(pts); n=len(p); xyz=(np.rint(p*4096).astype(np.int32)[:,:,None]>>np.array([0,8,16])).astype(np.uint8)
# Thin world-space plane, no invented outdoor texture. Color is supplied only by active light rig.
scale=np.tile(np.rint((np.log([.019,.003,.019])+10)*16).astype(np.uint8),(n,1))
raw=struct.pack('<IIIBBBB',0x5053474e,2,n,0,12,0,0)+xyz.tobytes()+bytes([224])*n+bytes([128])*(3*n)+scale.tobytes()+bytes([128])*(3*n)
name='window-light-backing.spz'; b=gzip.compress(raw,compresslevel=5,mtime=0);(root/name).write_bytes(b)
m=json.loads((root/'manifest.json').read_text());m['files']=[f for f in m['files'] if f['file']!=name]+[dict(file=name,group=1,count=n,bytes=len(b),sha256=hashlib.sha256(b).hexdigest(),synthetic='window-light-backing')];(root/'manifest.json').write_text(json.dumps(m,indent=2)+'\n');print(n)
