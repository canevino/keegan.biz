# Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only
# Reproducible derived FACE J surface normals, without altering the original SPZ.
# Usage: python tools/derive_face_normals.py assets/maverick-head.spz assets/maverick-head-normals.bin
# Requires NumPy and SciPy. Two-byte signed octahedral encoding per source splat.
import gzip,sys,struct,pathlib
import numpy as np
from scipy.spatial import cKDTree
src,dst=map(pathlib.Path,sys.argv[1:3]);b=gzip.decompress(src.read_bytes());magic,version,n=struct.unpack_from('<III',b);assert magic==0x5053474e and version==2
raw=np.frombuffer(b,np.uint8,offset=16,count=9*n).reshape(-1,3,3).astype(np.int32);p=raw[:,:,0]+256*raw[:,:,1]+65536*raw[:,:,2];p=(p-(p>=2**23)*2**24)/2**b[13]
unit=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9)
ref=unit((p-np.array([-.65,-.44,1.53]))*np.array([1,1.10,.70]));tree=cKDTree(p);normal=np.zeros_like(p);confidence=np.zeros(n)
# Neighbourhood PCA, downweight far samples and unstable near-isotropic neighbourhoods.
for i in range(0,n,4096):
 d,ix=tree.query(p[i:i+4096],k=64,workers=-1);pts=p[ix];w=np.exp(-2*(d/np.maximum(d[:,-1:],.012))**2);w/=w.sum(1,keepdims=True);mu=(pts*w[:,:,None]).sum(1);q=pts-mu[:,None];cov=np.einsum('nki,nkj,nk->nij',q,q,w);val,vec=np.linalg.eigh(cov);r=ref[i:i+len(d)];nn=vec[:,:,0];nn*=np.where((nn*r).sum(1,keepdims=True)<0,-1,1);c=np.clip(1-val[:,0]/np.maximum(val[:,1],1e-9),0,1)*np.clip((np.abs((nn*r).sum(1))-.1)/.65,0,1);normal[i:i+len(d)]=nn;confidence[i:i+len(d)]=c
# Smooth the already oriented normals spatially, without averaging across unrelated subjects.
out=np.zeros_like(p)
for i in range(0,n,4096):
 d,ix=tree.query(p[i:i+4096],k=64,workers=-1);w=np.exp(-2*(d/np.maximum(d[:,-1:],.018))**2)*(.15+.85*confidence[ix]);mean=unit((normal[ix]*w[:,:,None]).sum(1));r=ref[i:i+len(d)];weight=(.33+.34*confidence[i:i+len(d)])[:,None];out[i:i+len(d)]=unit((1-weight)*r+weight*mean)
# Octahedral encoding, valid for both hemispheres.
o=out[:,:2]/np.maximum(np.abs(out).sum(1,keepdims=True),1e-9);neg=out[:,2]<0;o[neg]=(1-np.abs(o[neg,::-1]))*np.where(o[neg]>=0,1,-1);q=np.rint((o*.5+.5)*255).clip(0,255).astype(np.uint8);assert len(q)==n;dst.write_bytes(q.tobytes());print(f'{n} normals, {len(q.tobytes())} bytes')
