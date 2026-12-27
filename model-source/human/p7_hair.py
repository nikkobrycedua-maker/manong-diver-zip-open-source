# ================= hair: thick, untidy, black, made of locks that grow from the crown =================
ears=(ax>.066)&(y>1.58)&(y<1.70)&(z<.075)&(z>-.01); Vs=relax(V0,ears.astype(float),400,.9)
HAIR=Part(); hF=F0[fv(neckline>.0)&fv(~isarm)]; hT=BVHTree.FromPolygons([Vector(v) for v in Vs],[list(map(int,f)) for f in hF]); C0=np.array([0,1.660,.030]); hx=np.eye(len(NM))[IX['head']]
def surf(d): q=hT.ray_cast(Vector(C0),Vector(nz(np.asarray(d,float)))); return np.array(q[0]),np.array(q[1])
def closest(p): a,b,_,_=hT.find_nearest(Vector(p)); return np.array(a),np.array(b)
scalp=lambda p:(p[1]-1.60)-(p[2]-.005)*.95-.024 # above 0 where hair grows
rh=np.random.RandomState(11); PW,NW=surf((.10,1,-.50)); sn=lambda p,k,s:vnoise(np.asarray(p)[None]*k,s)[0]
strapY=lambda z:np.interp(z,[-.10,.05],[1.662,1.652])
hairC=lin(col(0x17191f)); 
def cap(): # dark hair close to the skin, so that no skin shows between the locks
    m=fv(neckline>.0)&fv(~isarm); a,b,c_,_,w=subdiv(Vs,F0[m],FU0[m],UV,WT); s=np.array([scalp(p) for p in a]); n=normals(a,b); u=np.unique(b); a=a.copy(); a[u]+=n[u]*(.0075*st(-.002,.022,s[u])+.0015*vnoise(a[u]*60,4))[:,None]; (V,N,Wt),T,e=cut([a,n,w],b,s+.001); HAIR.add(V,normals(V,T),T,np.tile(hx,(len(V),1)),C=hairC*.55,R=-6,U=np.stack([V[:,0]*9+V[:,2]*9,V[:,1]*6],1))
cap()
NL,NR,NS_=(150,6,5) if LITE else (300,10,6)
def lock(p,n,L,H,W_,k,curl,seed,aim=None,floor=0):
    away=p-PW; away=away-n*(away@n); l=np.linalg.norm(away); away=away/max(l,1e-6) if l>.004 else nz(np.array([.3,0,1.]))
    front=st(.045,.095,p[2]); side=np.sign(p[0]+.012)
    away=nz(away+np.array([side*.55*front+.25*side*st(.0,.05,abs(p[0])),0,0])+np.array([rh.randn(),rh.randn()*.3,rh.randn()])*.22)
    if aim is not None: away=nz(aim-n*(aim@n))
    d=nz(n*.80+away*.80); q=p-n*.003; P_=[q]; Ns=[n]; step=L/NR
    for i in range(NR):
        s=(i+1)/NR; a,na=closest(q); h=(q-a)@na; want=H*math.sin(math.pi*min(.10+s*.62,.72))*(1-.62*math.exp(-((q[1]-strapY(q[2]))/.013)**2)*(q[2]<.055))
        t=away-na*(away@na); d=nz(d+t*.30+np.array([0,-1,0])*(.14+.42*s)*(1-.3*front)+na*np.clip((want-h)*70,-1.2,1.2)*.55+np.cross(na,d)*curl*s*.55); q=q+d*step; q[1]=max(q[1],floor+.0)
        a,na=closest(q); h=(q-a)@na; lo_=.0045+.004*k; q=q+na*max(0,lo_-h); P_.append(q); Ns.append(na)
    P_=np.array(P_); Ns=np.array(Ns); T_=np.gradient(P_,axis=0); T_=nz(T_); s=np.linspace(0,1,NR+1); wd=W_*np.clip(.50+.62*np.sin(np.pi*np.clip(s*.92+.06,0,1)**.75),0,1.2)*np.sqrt(np.clip(1-s**3.2,0,1)); wd[-1]=.0004; sd=nz(np.cross(T_,Ns)); up=np.cross(sd,T_); an=np.arange(NS_)/NS_*2*np.pi+(math.pi/NS_ if NS_==6 else math.pi/2)
    ca,sa=np.cos(an),np.sin(an); V=(P_[:,None]+sd[:,None]*(ca*wd[:,None]/2)[...,None]+up[:,None]*(np.where(sa>0,sa*.23,sa*.07)*wd[:,None]-(abs(ca)**2)*wd[:,None]*.13)[...,None]).reshape(-1,3)
    i,j=np.meshgrid(np.arange(NR),np.arange(NS_),indexing='ij'); f=lambda i,j:i*NS_+j%NS_; F_=np.stack([f(i,j),f(i+1,j),f(i+1,j+1),f(i,j+1)],2).reshape(-1,4); N=normals(V,F_); c_=np.repeat(P_,NS_,0)
    if ((V-c_)*N).sum()<0: F_=F_[:,::-1]; N=-N
    tone=(.62+.55*st(0,.55,np.repeat(s,NS_)))*(.88+.30*rh.rand()); u0=rh.rand(); HAIR.add(V,N,F_,np.tile(hx,(len(V),1)),C=np.clip(hairC*tone[:,None],0,1),R=-6,U=np.stack([u0+np.tile(ca,NR+1)*.20,np.repeat(s,NS_)*L*7+u0],1))
g_=(1+5**.5)/2; cand=[]
for i in range(6000):
    yy=1-2*(i+.5)/6000; r=math.sqrt(1-yy*yy); a=2*math.pi*i/g_; d=(r*math.cos(a),yy,r*math.sin(a))
    if yy<-.75: continue
    p,n=surf(d)
    if scalp(p)>.001 and not(abs(p[0])>.066 and p[1]<1.668 and -.012<p[2]<.055): cand.append((p,n))
rh.shuffle(cand); picks=[]; gap=.0175 if LITE else .0125 # evenly spread roots
for p,n in cand:
    if all(np.sum((p-q)**2)>gap*gap for q,_ in picks): picks.append((p,n))
picks=sorted(picks,key=lambda t:np.linalg.norm(t[0]-PW))[::-1] # the crown last, on top
for p,n in picks:
    fr=st(.040,.085,p[2])*st(1.66,1.70,p[1]); low=st(1.655,1.585,p[1]); sd_=st(.045,.068,abs(p[0]))*(1-fr); top=1-low; l=np.linalg.norm(p-PW)
    L_=.074+.012*rh.rand()+.010*fr-.034*low-.010*sd_; H=.024*top+.009*low+.005*fr*rh.rand()-.006*sd_; lock(p,n,L_*(.85+.3*rh.rand()),max(H,.008)*(.75+.5*rh.rand()),(.0280 if LITE else .0215)*(.65+.65*rh.rand())*(1-.25*low),rh.rand(),rh.randn()*.8,0)
# the fringe: longer locks from the front that part a little left of the middle and end above the mask
for i in range(13 if LITE else 24):
    x_=(-.060+.120*(i+.5)/(13 if LITE else 24))+rh.randn()*.004; p,n=surf((x_*1.0,.078-.30*x_*x_/.06,.070)); part_=np.tanh((x_-.012)/.022); aim=np.array([part_*(.35+.35*rh.rand())+rh.randn()*.10,-.55,.62]); lock(p,n,.080+.020*rh.rand()+.010*abs(part_),.013+.007*rh.rand(),(.0225 if LITE else .0170)*(.8+.5*rh.rand()),rh.rand(),part_*.30+rh.randn()*.35,0,aim,1.6935+.006*rh.rand()-.030*st(.052,.068,abs(x_)))
print('locks',len(picks))
