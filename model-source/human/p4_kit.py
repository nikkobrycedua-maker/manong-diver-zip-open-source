# ================= things he wears =================
VS=V1; NSf=normals(VS,F0); WK=ss.cKDTree(VS[uq])
def wat(p,k=6): d,i=WK.query(p,k=k); w=1/(d+2e-3)**2; return (WT[uq][i]*w[...,None]).sum(1)/w.sum(1)[:,None]
def near(p): # closest spot on the suit
    a,b,_,_=tree.find_nearest(Vector(p)); return np.array(a),np.array(b)
def cr(P_,n,closed=False): # a smooth line through the points
    P_=np.asarray(P_,float); m=len(P_); u=np.linspace(0,m if closed else m-1,n,endpoint=not closed); i=np.floor(u).astype(int); t=(u-i)[:,None]; g=(lambda k:P_[(i+k)%m]) if closed else (lambda k:P_[np.clip(i+k,0,m-1)]); a,b,c,d=g(-1),g(0),g(1),g(2); return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)
def even(q,n,closed=False):
    if closed: q=np.concatenate([q,q[:1]])
    d=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]); u=np.linspace(0,d[-1],n,endpoint=not closed); return np.stack([np.interp(u,d,q[:,k]) for k in range(3)],1)
def ribbon(P_,path,width,thick,color,R=-3,lift=0,n=60,closed=False,shift=0,flip=False,bands=None):
    q=cr(path,n*2,closed); q=np.array([near(p)[0] for p in q]); q=even(q,n,closed)
    for _ in range(3): r=(np.roll(q,1,0)+2*q+np.roll(q,-1,0))/4; q=r if closed else np.concatenate([q[:1],r[1:-1],q[-1:]])
    nn=np.array([near(p)[1] for p in q]); 
    for _ in range(4): r=nz(np.roll(nn,1,0)+2*nn+np.roll(nn,-1,0)); nn=r if closed else np.concatenate([nn[:1],r[1:-1],nn[-1:]])
    t=np.roll(q,-1,0)-np.roll(q,1,0); 
    if not closed: t[0]=q[1]-q[0]; t[-1]=q[-1]-q[-2]
    t=nz(t); ac=nz(np.cross(nn,t)); S_=[-1,-1,-.86,-.45,0,.45,.86,1,1]; H_=[-.8,.55,1,1,1,1,1,.55,-.8]; rows=[]
    for s_,h_ in zip(S_,H_):
        c=q+ac*(s_*width/2+shift); c=np.array([near(p)[0] for p in c]); hh=((c-q)*nn).sum(1); c=q+ac*(s_*width/2+shift)+nn*np.minimum(hh,0)[:,None]*.9; rows.append(c+nn*(lift+thick*h_)[...,None] if np.ndim(h_) else c+nn*(lift+thick*h_))
    G=np.stack(rows,1); m=len(S_); V=G.reshape(-1,3); a=np.arange(n if closed else n-1); F_=[]
    for k in range(m-1): i=a*m+k; j=((a+1)%n)*m+k; F_.append(np.stack([i,j,j+1,i+1],1))
    F_=np.concatenate(F_); N=normals(V,F_); mid=(G[:,4]-q); 
    if (N.reshape(n,m,3)[:,4]*nn).sum()<0: F_=F_[:,::-1]; N=-N
    P_.add(V,N,F_,wat(V,4),C=color,R=R); return q,nn,t
def rboxg(x,y,z,r=.006): # box with rounded edges
    K=[-1,-.98,-.6,.6,.98,1]; V=[];F_=[]
    h=np.array([x,y,z])/2; r=min(r,h.min()); pos=lambda q,H:np.array([-H,-H+r*.3,-H+r,H-r,H-r*.3,H])[q]
    for ax_ in range(3):
        for sg in(0,5):
            b=len(V); u_,v_=(ax_+1)%3,(ax_+2)%3
            for i in range(6):
                for j in range(6): p=np.zeros(3); p[ax_]=pos(sg,h[ax_]); p[u_]=pos(i,h[u_]); p[v_]=pos(j,h[v_]); V.append(p)
            for i in range(5):
                for j in range(5): a=b+i*6+j; f=[a,a+6,a+7,a+1]; F_.append(f if sg else f[::-1])
    V=np.array(V); c=np.clip(V,-(h-r),h-r); d=V-c; l=np.linalg.norm(d,axis=1,keepdims=True); l[l==0]=1; N=d/l; return c+N*np.minimum(r,h),N,np.array(F_)
def torusg(R_,r,n=26,m=8): a=np.arange(n)/n*2*np.pi; b=np.arange(m)/m*2*np.pi; A_,B_=np.meshgrid(a,b,indexing='ij'); N=np.stack([np.cos(A_)*np.cos(B_),np.sin(A_)*np.cos(B_),np.sin(B_)],2); V=np.stack([np.cos(A_)*R_,np.sin(A_)*R_,0*A_],2)+N*r; i,j=np.meshgrid(np.arange(n),np.arange(m),indexing='ij'); q=lambda i,j:(i%n)*m+j%m; return V.reshape(-1,3),N.reshape(-1,3),np.stack([q(i,j),q(i+1,j),q(i+1,j+1),q(i,j+1)],2).reshape(-1,4)
def tubeg(path,r,n=60,m=10,rf=None):
    q=even(cr(path,n*3),n); t=np.gradient(q,axis=0); t=nz(t); u=np.cross(t[0],[0,1,.3]); u/=np.linalg.norm(u); V=[];N=[]
    for i in range(n): u=u-t[i]*(u@t[i]); u/=np.linalg.norm(u); v=np.cross(t[i],u); a=np.arange(m)/m*2*np.pi; d=np.cos(a)[:,None]*u+np.sin(a)[:,None]*v; N.append(d); V.append(q[i]+d*(rf(i/(n-1)) if rf else r))
    i,j=np.meshgrid(np.arange(n-1),np.arange(m),indexing='ij'); k=lambda i,j:i*m+j%m; return np.concatenate(V),np.concatenate(N),np.stack([k(i,j),k(i+1,j),k(i+1,j+1),k(i,j+1)],2).reshape(-1,4)
def put(P_,g,at,out,up,color,R=0,off=(0,0,0),bone=None,w=None,rot=None): # g is modelled with +y pointing away from the body and z along "up"
    V,N,F_=g; y_=np.asarray(out,float)/np.linalg.norm(out); z_=np.asarray(up,float); z_=z_-y_*(z_@y_); z_/=np.linalg.norm(z_); x_=np.cross(y_,z_); M_=np.stack([x_,y_,z_],0)
    if rot is not None: V=V@rot; N=N@rot
    V=(V+np.array(off))@M_+np.asarray(at); N=N@M_
    if w is None:
        if bone: w=np.zeros(len(NM)); w[IX[bone]]=1
        else: w=wat(np.asarray(at)[None],8)[0]
    P_.add(V,N,F_,np.tile(w,(len(V),1)),C=color,R=R); return M_
RX=lambda a:np.array([[1,0,0],[0,math.cos(a),math.sin(a)],[0,-math.sin(a),math.cos(a)]]); RZ=lambda a:np.array([[math.cos(a),math.sin(a),0],[-math.sin(a),math.cos(a),0],[0,0,1]]); RY=lambda a:np.array([[math.cos(a),0,-math.sin(a)],[0,1,0],[math.sin(a),0,math.cos(a)]])
def buckle(P_,at,nn,up,w=.05,h=.036,sc=1): w*=sc;h*=sc; put(P_,rboxg(w,.012,h,.004),at,nn,up,dark,-5); put(P_,rboxg(w*.56,.016,h*.62,.004),at,nn,up,black,-5); put(P_,rboxg(w*.16,.02,h*.4,.003),at,nn,up,dark,-5)
armw=WT[:,[IX[a+q] for a in('uarm','fore','twist','hand') for q in('.L','.R')]].sum(1)+hand; T_only=[list(map(int,f)) for f in F0[(armw[F0].max(1)<.45)&(headw[F0].max(1)<.9)]]; full_=(tree,WK,uq); tree=BVHTree.FromPolygons([Vector(v) for v in V1],T_only); uq=np.unique(np.array(T_only)); WK=ss.cKDTree(VS[uq])
