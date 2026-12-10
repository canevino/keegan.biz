# SPDX-License-Identifier: AGPL-3.0-only
# Convert the supplied head PLY to the renderer's degree-1 SPZ, retaining every point.
import gzip,struct,sys,pathlib,re,hashlib,json,numpy as np
from scipy.spatial.transform import Rotation
source=pathlib.Path(sys.argv[1]); assets=pathlib.Path(sys.argv[2]); assets.mkdir(exist_ok=True,parents=True)
b=source.read_bytes(); hdr,raw=b.split(b'end_header\n',1); n=int(re.search(rb'element vertex (\d+)',hdr)[1]); a=np.frombuffer(raw,dtype='<f4').reshape(n,62); assert np.isfinite(a).all()
# Original face points along +X, top towards -Y. Map to front -Y and up +Z.
R=np.array([[0,0,1],[-1,0,0],[0,-1,0]],float); assert np.linalg.det(R)>0
lo,hi=np.quantile(a[:,:3],[.01,.99],axis=0); center=(lo+hi)/2; factor=9.; C=np.array([-.65,-.55,1.45]);
# Same-coordinate replacement scans can retain the existing canonical transform.
if len(sys.argv)>3:
    ref=json.loads(pathlib.Path(sys.argv[3]).read_text())["transform"]; center=np.array(ref["center"]); factor=float(ref["scale"]); R=np.array(ref["rotation"]); C=np.array(ref["destination"])
pos=(a[:,:3]-center)@R.T*factor+C
q=lambda x:np.rint(x).clip(0,255).astype(np.uint8)
xyz=np.rint(pos*4096).astype(np.int32); assert np.abs(xyz).max()<8388608
xyz=(xyz[:,:,None]>>np.array([0,8,16],dtype=np.int32)).astype(np.uint8)
op=q(255/(1+np.exp(-np.clip(a[:,54],-80,80)))); color=q((.5+.15*a[:,6:9])*255); scale=q((a[:,55:58]+np.log(factor)+10)*16)
rot=a[:,58:62].copy(); rot/=np.maximum(np.linalg.norm(rot,axis=1,keepdims=True),1e-8); zero=np.linalg.norm(rot,axis=1)<.5; rot[zero]=[1,0,0,0]; rot=(Rotation.from_matrix(R)*Rotation.from_quat(rot[:,[1,2,3,0]])).as_quat(); rot*=np.where(rot[:,3:]<0,-1,1); rotation=q((rot[:,:3]+1)*127.5)
# Rotate the first-order spherical harmonic coefficients with their coordinate basis.
B=np.array([[0,-1,0],[0,0,1],[-1,0,0]],float); sh0=a[:,9:54].reshape(n,3,15)[:,:,:3]; sh=q((sh0@B@R.T@B.T).transpose(0,2,1)*128+128)
f=assets/'maverick-head.spz'; f.write_bytes(gzip.compress(struct.pack('<IIIBBBB',0x5053474e,2,n,1,12,0,0)+b''.join(x.tobytes() for x in [xyz,op,color,scale,rotation,sh]),compresslevel=6,mtime=0)); manifest={'version':'84.10','files':[{'file':f.name,'group':0,'count':n,'bytes':f.stat().st_size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()}],'source':source.name,'source_sha256':hashlib.sha256(b).hexdigest(),'transform':{'scale':factor,'center':center.tolist(),'rotation':R.tolist(),'destination':C.tolist()}};(assets/'head-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');print(n, pos.min(0),pos.max(0),f.stat().st_size)
