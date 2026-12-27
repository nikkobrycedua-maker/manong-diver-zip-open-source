import numpy as np, json
H='/home/user/hum/'
P=H+'md/package/'
_z=np.load(H+'mh/makehuman/data/targets.npz')
def target(n):
    i=_z['targets/'+n+'.index'].astype(int); v=_z['targets/'+n+'.vector']; return i,(v.astype(np.float32)*1e-3 if v.dtype.kind=='i' else v.astype(np.float32))
def names(p): return [k[8:-6] for k in _z.files if k.endswith('.index') and p in k]
def human():
    d=json.load(open(P+'public/data/models/human_full_size.json'))
    V=np.array(d['vertices'],np.float32).reshape(-1,3); UV=np.array(d['uvs'][0],np.float32).reshape(-1,2)
    F=np.array(d['faces'],np.int64).reshape(-1,10) # type, 4 verts, mat, 4 uvs
    assert (F[:,0]==11).all()
    W=np.array(d['skinWeights'],np.float32).reshape(-1,4); J=np.array(d['skinIndices'],int).reshape(-1,4)
    B=[(b['name'],b['parent'],b['pos']) for b in d['bones']]; M=[m['DbgName'] for m in d['materials']]
    return V,UV,F[:,1:5],F[:,5],F[:,6:10],W,J,B,M
