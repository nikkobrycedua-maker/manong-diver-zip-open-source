# ================= pictures =================
def vnoise(p,seed=0): # smooth random values from -1 to 1
    p=np.asarray(p,np.float64)+seed*17.3; i=np.floor(p).astype(np.int64); f=p-i; f=f*f*(3-2*f); r=0
    def h(a): q=(a[:,0]*374761393+a[:,1]*668265263+a[:,2]*1274126177)&0xffffffff; q=((q^(q>>13))*1103515245)&0xffffffff; return ((q^(q>>16))&0xffff)/32767.5-1
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): r=r+h(i+[a,b,c])*(f[:,0] if a else 1-f[:,0])*(f[:,1] if b else 1-f[:,1])*(f[:,2] if c else 1-f[:,2])
    return r
def raster(X,T,res,attrs,over=None): # which triangle covers each picture point, and the values there
    U=X[2]; px=np.stack([U[:,0]*res,(1-U[:,1])*res],1); tid=np.full((res,res),-1,np.int32); ba=np.zeros((res,res,3),np.float32); a,b,c=px[T[:,0]],px[T[:,1]],px[T[:,2]]; den=(b[:,1]-c[:,1])*(a[:,0]-c[:,0])+(c[:,0]-b[:,0])*(a[:,1]-c[:,1])
    lo=np.floor(np.minimum(np.minimum(a,b),c)-1.2).astype(int).clip(0,res-1); hi=np.ceil(np.maximum(np.maximum(a,b),c)+1.2).astype(int).clip(0,res-1)
    for t in range(len(T)):
        d=den[t]
        if abs(d)<1e-9: continue
        gy,gx=np.mgrid[lo[t,1]:hi[t,1]+1,lo[t,0]:hi[t,0]+1]; X_=gx+.5; Y_=gy+.5
        l0=((b[t,1]-c[t,1])*(X_-c[t,0])+(c[t,0]-b[t,0])*(Y_-c[t,1]))/d; l1=((c[t,1]-a[t,1])*(X_-c[t,0])+(a[t,0]-c[t,0])*(Y_-c[t,1]))/d; l2=1-l0-l1; m=np.minimum(np.minimum(l0,l1),l2); inside_=m>=-1e-4; soft=(m>-.35)&(tid[gy,gx]<0); k=inside_|soft
        if over is not None: k=inside_|(soft&(over[gy,gx]<0))
        tid[gy[k],gx[k]]=t; ba[gy[k],gx[k]]=np.stack([l0[k],l1[k],l2[k]],1)
    ys_,xs_=np.where(tid>=0); t=tid[ys_,xs_]; w=ba[ys_,xs_][...,None]; vals=[(at[T[t]]*w).sum(1) for at in attrs]
    e1,e2=px[T[:,1]]-px[T[:,0]],px[T[:,2]]-px[T[:,0]]; P1,P2=X[0][T[:,1]]-X[0][T[:,0]],X[0][T[:,2]]-X[0][T[:,0]]; det=e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0]; det[abs(det)<1e-9]=1e-9; dx=(P1*e2[:,1:2]-P2*e1[:,1:2])/det[:,None]; dy=(-P1*e2[:,0:1]+P2*e1[:,0:1])/det[:,None]
    return ys_,xs_,vals,np.linalg.norm(dx,axis=1)[t],np.linalg.norm(dy,axis=1)[t],t
def ao(V,N,tree,rays=40,far=.35):
    g=(np.arange(rays)+.5)/rays; ph=np.arange(rays)*2.39996; d=np.stack([np.sqrt(1-g*g)*0+np.sqrt(g)*np.cos(ph),np.sqrt(g)*np.sin(ph),np.sqrt(1-g)],1); out=np.empty(len(V))
    for i,(v,n) in enumerate(zip(V,N)):
        t=np.cross(n,[0,1,0] if abs(n[1])<.9 else [1,0,0]); t/=np.linalg.norm(t); b=np.cross(n,t); dirs=d[:,:1]*t+d[:,1:2]*b+d[:,2:]*n; o=Vector(v+n*.004); s=0
        for q in dirs:
            r=tree.ray_cast(o,Vector(q),far)[3]
            if r is not None: s+=1-(r/far)**.7
        out[i]=1-s/rays
    return out
body_=np.unique(F0); tree=BVHTree.FromPolygons([Vector(v) for v in V1],[list(map(int,f)) for f in F0]); uq=np.unique(np.concatenate([F0.reshape(-1)])); aoV=np.ones(len(V0)); aoV[uq]=ao(V1[uq],normals(V1,F0)[uq],tree,20 if FAST else 48)
kd=ss.cKDTree(V1[uq]); aoat=lambda p:(lambda d,i:(aoV[uq][i]*(1/(d+1e-4))).sum(1)/(1/(d+1e-4)).sum(1))(*kd.query(p,k=4))
def seg(p,a,b,out): # along the limb, and the angle around it: 0 front, a quarter turn outside
    d=(b-a)/np.linalg.norm(b-a); r=p-a; t=r@d; r=r-t[:,None]*d; f=np.array([0,0,1.])-d[2]*d; f/=np.linalg.norm(f); o=np.cross(d,f); o=o if o@out>0 else -o; return t/np.linalg.norm(b-a),np.arctan2(r@o,r@f),np.linalg.norm(r,axis=1),np.linalg.norm(b-a)