VEST=Part(); BELT=Part(); FEET=Part()
# a finer body to cut pads from, so that they fit him exactly and bend with him
tb=fv(armw<.5)&fv((neckline<.02)&(y>.40)); bV,bF,bFU,_,bW=subdiv(V1,F0[tb],FU0[tb],UV,WT)
if not LITE: bV,bF,bFU,_,bW=subdiv(bV,bF,bFU,UV if 0 else _,bW)
bN=normals(bV,bF); bK=np.unique(bF)
def shell(P_,field,lift,rnd,C,R,shade=None,dome=0): # field: metres from the edge, positive inside
    f=np.full(len(bV),-1.); f[bK]=field(bV[bK],bN[bK]); (V,N,Wt,fz),T,e=cut([bV,bN,bW,f[:,None]],bF,f); fz=fz[:,0]
    u=np.clip(fz/rnd,0,1); up=lift*np.sqrt(np.clip(1-(1-u)**2,0,1))+dome*st(0,rnd*5,fz)-.0012*(1-u); 
    V=V+nz(N)*up[:,None]; N=normals(V,T); g_=np.unique(V.round(5),axis=0,return_inverse=True)[1].reshape(-1); s_=np.zeros((g_.max()+1,3)); np.add.at(s_,g_,N); N=nz(s_[g_]); c=np.broadcast_to(np.asarray(C,float),(len(V),3)).copy()
    if shade is not None: c=shade(V,N,fz,c)
    P_.add(V,N,T,Wt,C=c,R=R)
smin=lambda a,b,k=.012:(lambda h:np.minimum(a,b)-h*h*k*.25)(np.maximum(k-abs(a-b),0)/k); smax=lambda a,b,k=.012:-smin(-a,-b,k)
def around(p): X=abs(p[:,0]); Y=p[:,1]; Z=p[:,2]; zc=np.interp(Y,[.8,1.0,1.15,1.3,1.5],[.02,.01,0,-.01,-.005]); return X,Y,Z,np.arctan2(Z-zc,X),np.hypot(X,Z-zc)
def jacket(p,n): # the buoyancy jacket: two shoulder straps, side wings, and a plate on the back
    X,Y,Z,a,R=around(p); front=Z>-.02
    xc=np.interp(Y,[1.0,1.12,1.25,1.36,1.46,1.52],[.128,.122,.116,.112,.098,.092]); hw_=np.interp(Y,[1.0,1.1,1.3,1.46],[.040,.034,.030,.036]); strap=np.minimum(hw_-abs(X-xc),Y-1.02)
    wing=np.minimum.reduce([X-np.interp(Y,[1.02,1.10,1.2,1.3],[.088,.080,.098,.13]),Y-1.022,np.interp(a,[-1.5,-.5,.0,.4,.8,1.2],[1.31,1.285,1.262,1.242,1.215,1.19])-Y])
    back=np.minimum.reduce([np.interp(Y,[1.02,1.1,1.25,1.40,1.46],[.15,.15,.135,.125,.085])-X,Y-1.022,1.455-Y,-.005-Z]); return smax(smax(strap,wing,.02),back,.02)
def jacketC(V,N,f,c):
    X,Y,Z,a,R=around(V); edge=st(.0095,.0065,f)*st(.0025,.0045,f); c=c*(1-edge[:,None])+web2*1.25*edge[:,None]; st_=abs(f-.0125)<.0012; c[st_]*=.6; pad=(st(.020,.024,f)); c=c*(1+.10*pad[:,None]); return c*(1+.10*vnoise(V*30,1)+.08*vnoise(V*110,2))[:,None]
shell(VEST,jacket,.0135,.011,web,-3,jacketC,dome=.004)
up_=(0,1,0)
def tri_ring(P_,at,nn,r=.016,c=steel): put(P_,torusg(r,.0026,22,7),at,nn,up_,c,-2,off=(0,.0,-r*1.05),rot=RX(-math.pi/2+.30))
def slide(P_,p,nn,upv,w=.046,h=.034): # a flat buckle with two bars, and the strap that runs through it
    put(P_,rboxg(w,.006,h,.0028),p,nn,upv,dark*.8,-5); 
    for q in(-.30,.30): put(P_,rboxg(w*1.02,.0085,h*.20,.0025),p,nn,upv,steel*.8,-2,off=(0,.001,h*q*1.35))
    put(P_,rboxg(w*.70,.0075,h*.30,.002),p,nn,upv,web2,-3)
OFF=.0165
for s_ in(1,-1):
    # webbing on the shoulder straps, with buckles and rings
    path=[(s_*.119,1.10,.2),(s_*.117,1.20,.2),(s_*.114,1.31,.2),(s_*.108,1.405,.13),(s_*.099,1.47,.03),(s_*.094,1.45,-.09)]; ribbon(VEST,path,.034,.0205,web2,n=64); ribbon(VEST,path[1:],.0035,.0218,web2*1.9,n=50,shift=.012); ribbon(VEST,path[1:],.0035,.0218,web2*1.9,n=50,shift=-.012)
    for yy,z0 in((1.395,.15),(1.250,.2)): p,nn=near((s_*np.interp(yy,[1.2,1.4],[.117,.109]),yy,z0)); t_=nz(np.array([0,1,-.45 if yy>1.35 else .02])); slide(VEST,p+nn*.0225,nn,t_)
    p,nn=near((s_*.115,1.325,.2)); tri_ring(VEST,p+nn*.026,nn)
    for yy in(1.36,1.215): p,nn=near((s_*.115,yy,.2)); put(VEST,rboxg(.040,.007,.012,.0028),p+nn*.021,nn,up_,black*1.3,-1)
    # a pocket on each side, with a flap and a pull tab
    a_=.62; p,nn=near((s_*.30*math.cos(a_),1.115,.30*math.sin(a_))); nn=nz(nn*[1,.25,1]); B_=lambda g,o,c,R:put(VEST,g,p+nn*.020,nn,up_,c,R,off=o)
    B_(rboxg(.092,.040,.118,.013),(0,.004,0),web*1.05,-3); B_(rboxg(.097,.043,.036,.011),(0,.0055,.046),web2,-3); B_(rboxg(.020,.007,.030,.003),(0,.0290,.026),dark,-5); B_(rboxg(.070,.0035,.0035,.0015),(0,.0245,-.018),web2*1.6,-3); B_(rboxg(.070,.0035,.0035,.0015),(0,.0235,-.040),web2*1.6,-3)
    # the belt that closes the jacket
    ribbon(VEST,[(s_*.150,1.062,.12),(s_*.105,1.060,.2),(s_*.055,1.058,.2),(s_*.012,1.057,.2)],.036,.0125,web2,n=34)
p,nn=near((0,1.057,.2)); buckle(VEST,p+nn*.0145,nn,(1,0,0),.040,.062); put(VEST,rboxg(.030,.020,.010,.003),p+nn*.0145,nn,up_,web2*1.8,-5)
def level(a,y0,out=0): # a spot on the body at one height, found from the side
    d=Vector((-math.cos(a),0,-math.sin(a))); q=tree.ray_cast(Vector((math.cos(a)*.5,y0,math.sin(a)*.5+.012)),d); return np.array(q[0])+np.array(q[1])*out
# the wide belt with pouches and a silver buckle
ring=[level(a,.968-.012*math.sin(a)) for a in np.arange(40)/40*2*math.pi]; ribbon(BELT,ring,.050,.0100,web2,n=96,closed=True); ribbon(BELT,ring,.0035,.0112,web2*1.9,n=90,closed=True,shift=.020); ribbon(BELT,ring,.0035,.0112,web2*1.9,n=90,closed=True,shift=-.020)
p,nn=near((0,.957,.3)); 
for g,o,c,R in((rboxg(.078,.011,.050,.004),(0,.004,0),steel,-2),(rboxg(.030,.014,.036,.003),(0,.0055,0),steel*.55,-2),(rboxg(.006,.017,.040,.002),(-.019,.0055,0),steel*1.1,-2),(rboxg(.006,.017,.040,.002),(.019,.0055,0),steel*1.1,-2),(rboxg(.012,.017,.012,.003),(0,.0065,0),dark,-5)): put(BELT,g,p+nn*.012,nn,up_,c,R,off=o)
for s_ in(1,-1):
    for a_,wd,hh in((1.02,.046,.060),(.42,.062,.078)):
        p,nn=near((s_*math.cos(a_)*.3,.960,math.sin(a_)*.3)); nn=nz(nn*[1,0,1]); B_=lambda g,o,c,R:put(BELT,g,p+nn*.018,nn,up_,c,R,off=o); B_(rboxg(wd,.034,hh,.009),(0,0,-.004),web,-3); B_(rboxg(wd*1.06,.037,hh*.42,.008),(0,.0012,hh*.27),web2,-3); B_(rboxg(.013,.006,.020,.002),(0,.0200,hh*.10),dark,-5)
    p,nn=near((s_*.3,.965,-.12)); nn=nz(nn*[1,0,1]); put(BELT,rboxg(.050,.026,.052,.006),p+nn*.014,nn,up_,ink*2,-1); put(BELT,rboxg(.012,.030,.030,.003),p+nn*.014,nn,up_,dark,-5) # a weight on each hip
# on his right chest: the spare mouthpiece on its clip
def tube_on(P_,pts,r,c,R,n=40,m=9,rf=None,bone=None,k=6):
    V_,N_,F_=tubeg(pts,r,n,m,rf); w=wat(V_,k) if bone is None else np.tile(np.eye(len(NM))[IX[bone]],(len(V_),1)); P_.add(V_,N_,F_,w,C=c,R=R)
p,nn=near((-.118,1.262,.2)); p=p+nn*.030; x_=nz(np.cross(up_,nn)); at=lambda a,b,c:p+x_*a+np.array(up_)*b+nn*c; wt=wat(p[None],8)
def lump(P_,g,q,yv,zv,c,R): V_,N_,F_=g; y_=nz(yv); z_=nz(zv-y_*(zv@y_)); M_=np.stack([np.cross(y_,z_),y_,z_]); P_.add(V_@M_+q,N_@M_,F_,np.tile(wt,(len(V_),1)),C=c,R=R)
def ballg(rx,ry,rz,n=18,m=12): u,v=np.meshgrid(np.arange(n)/n*2*np.pi,np.linspace(0,np.pi,m),indexing='ij'); d=np.stack([np.cos(u)*np.sin(v),np.sin(u)*np.sin(v),np.cos(v)],2).reshape(-1,3); i,j=np.meshgrid(np.arange(n),np.arange(m-1),indexing='ij'); k=lambda i,j:(i%n)*m+j; return d*[rx,ry,rz],nz(d/[rx,ry,rz]),np.stack([k(i,j),k(i,j+1),k(i+1,j+1),k(i+1,j)],2).reshape(-1,4)
def cylg(r0,r1,h,n=24): # a short round piece along y, with soft edges
    pr=[(0,-h/2),(r0*.82,-h/2),(r0*.96,-h/2+h*.05),(r0,-h/2+h*.14),(r1,h/2-h*.14),(r1*.96,h/2-h*.05),(r1*.82,h/2),(0,h/2)]; a=np.arange(n)/n*2*np.pi; V_=np.concatenate([np.stack([np.cos(a)*r,0*a+y_,np.sin(a)*r],1) for r,y_ in pr]); m=len(pr); i,j=np.meshgrid(np.arange(m-1),np.arange(n),indexing='ij'); k=lambda i,j:i*n+j%n; F_=np.stack([k(i,j),k(i+1,j),k(i+1,j+1),k(i,j+1)],2).reshape(-1,4); return V_,normals(V_,F_),F_
lump(VEST,ballg(.019,.017,.020),at(0,-.004,0),nn,np.array(up_),blue*1.1,-5); lump(VEST,cylg(.0135,.0125,.012),at(0,-.004,.016),nn,np.array(up_),web2,-5); lump(VEST,rboxg(.012,.012,.030,.004),at(0,.022,-.004),nn,np.array(up_),dark,-5)
tube_on(VEST,[at(-.010,-.014,.004),at(-.026,-.032,.008),at(-.022,-.056,.010),at(.002,-.064,.010),at(.022,-.050,.008),at(.018,-.026,.004)],.0062,yellow,-5,34,9)
# down his left side: the yellow hose, with the spare second stage clipped at the hip
p,nn=near((.135,1.002,.2)); p=p+nn*.034; x_=nz(np.cross(up_,nn)); x_=x_*(1 if x_[0]>0 else -1)
hp=[near(q)[0]+near(q)[1]*l for q,l in(((.150,1.415,-.12),.040),((.170,1.32,-.12),.028),((.168,1.21,-.10),.028),((.164,1.11,-.05),.030),((.166,1.045,.01),.032))]
hp=[np.array([.026,1.478,-.215]),np.array([.060,1.506,-.200]),np.array([.108,1.488,-.175])]+hp+[p+x_*.075+np.array([0,.004,-.012]),p+x_*.026]; tube_on(VEST,hp,.0074,yellow,-5,110,10)
for q in(4,6): c_=hp[q+0]; d_=nz(hp[q+1]-hp[q-1]); wt=wat(c_[None],8); lump(VEST,torusg(.0092,.0032,18,7),c_,np.cross(d_,[.3,.2,1.]),d_,black,-1)
wt=wat(p[None],8); lump(VEST,cylg(.030,.027,.024,26),at(0,0,0),nn,np.array(up_),pale*.8,-5); lump(VEST,cylg(.019,.018,.008,22),at(0,0,.014),nn,np.array(up_),web2,-5); lump(VEST,torusg(.0235,.0030,26,7),at(0,0,.0115),x_,nn,steel,-2); lump(VEST,rboxg(.030,.020,.022,.007),at(.004,-.030,-.002),nn,np.array(up_),pale*.8,-5); lump(VEST,rboxg(.034,.014,.012,.004),at(.004,-.042,-.002),nn,np.array(up_),yellow,-5)
# down his left strap: the ribbed hose that fills the jacket, with its button block
inf=[(.050,1.41,-.16),(.078,1.468,-.09),(.083,1.480,.0),(.082,1.432,.115),(.081,1.33,.165),(.079,1.23,.170),(.077,1.165,.165)]; inf=[(near(q)[0]+near(q)[1]*.024) for q in inf]
tube_on(VEST,inf,.0112,black*1.2,-1,110 if LITE else 170,10,lambda t:.0112+.0020*math.sin(t*(150 if LITE else 230)),k=4); p=inf[-1]; nn=near(p)[1]; put(VEST,rboxg(.028,.026,.052,.008),p,nn,up_,web2,-5,off=(0,0,-.02)); put(VEST,cylg(.0085,.0085,.012,16),p,nn,up_,steel,-2,off=(0,.015,-.010)); put(VEST,cylg(.0075,.0075,.010,16),p,nn,up_,blue*1.2,-5,off=(0,.015,-.030))
# a gauge on a black hose, clipped on his right
g_=[(-.05,1.40,-.16),(-.15,1.36,-.10),(-.172,1.26,.02),(-.165,1.16,.07),(-.150,1.05,.10)]; g_=[near(q)[0]+near(q)[1]*.024 for q in g_]; tube_on(VEST,g_,.0056,black*1.2,-1,60,7,k=4)
p,nn=near((-.142,1.000,.2)); p=p+nn*.030; x_=nz(np.cross(up_,nn)); wt=wat(p[None],8); lump(VEST,cylg(.031,.029,.022,28),at(0,0,0),nn,np.array(up_),ink*1.5,-1); lump(VEST,cylg(.025,.025,.004,28),at(0,0,.0115),nn,np.array(up_),pale,-5); lump(VEST,rboxg(.0024,.002,.018,.0008),at(.003,.005,.0140),nn,np.array(up_)+x_*.4,np.array([.6,.03,.02]),-5); lump(VEST,torusg(.0265,.0030,28,7),at(0,0,.0125),x_,nn,dark,-5)
# the frame on his back that carries the tank
for yy,wd in((1.33,.20),(1.12,.19)): ribbon(VEST,[(x_,yy,-.3) for x_ in np.linspace(-wd/2,wd/2,7)],.050,.022,web2,n=26)
p,nn=near((0,1.23,-.3)); put(VEST,rboxg(.088,.034,.330,.012),p+nn*.020,(0,.05,-1),up_,ink*2.2,-1); put(VEST,rboxg(.060,.018,.030,.007),p+nn*.030,(0,.05,-1),up_,web2,-3,off=(0,0,.185))
# knee pads: hard plates with a ridge
def knee(V,N): X=abs(V[:,0]); Y=V[:,1]; Z=V[:,2]; lx=np.interp(Y,[.07,.507,.94],[.196,.150,.112]); lz=np.interp(Y,[.07,.507,.94],[.012,.022,-.005]); at_=np.arctan2(Z-lz,X-lx); r=np.hypot(X-lx,Z-lz); u=abs(np.arctan2(np.sin(at_-1.45),np.cos(at_-1.45)))*r; v=Y-.505; return u,v
def kneeF(V,N): u,v=knee(V,N); return np.minimum.reduce([.043-u,.080-abs(v),.098-abs(v)*.86-u*.80])
def kneeC(V,N,f,c): u,v=knee(V,N); e=st(.0145,.0125,f)*st(.0095,.0115,f); return (c*(1+.35*st(.014,.020,f))[:,None])*(1-.6*e)[:,None]*(1+.10*vnoise(V*60,3))[:,None]
shell(BELT,kneeF,.0065,.007,web2*.9,-1,kneeC,dome=.0035)
shell(BELT,lambda V,N:(lambda u,v:np.minimum.reduce([.021-u,.050-abs(v),.056-abs(v)*.86-u*.8]))(*knee(V,N)),.0125,.004,web2*1.15,-1)

# gloves: a strap round each wrist, and hard pads over the knuckles
HANDS=Part(); PALM={}; ht=BVHTree.FromPolygons([Vector(v) for v in hv],[list(map(int,f)) for f in hf]); hk=ss.cKDTree(hv)
def hnear(p): a,b,_,_=ht.find_nearest(Vector(p)); return np.array(a),np.array(b)
for s_,sd in((1,'.L'),(-1,'.R')):
    wr=Q['hand'+sd]; kn1=[Q[f'f{f}1'+sd] for f in(2,3,4,5)]; back_=nz(np.cross(kn1[0]-wr,kn1[3]-wr)*s_); pm=nz(Q['f13'+sd]-kn1[0]); back_=back_*(-1 if back_@pm>0 else 1); PALM[sd]=-back_
    for i,f in enumerate((2,3,4,5)):
        k1=Q[f'f{f}1'+sd]; k2=Q[f'f{f}2'+sd]; p,nn=hnear(k1+back_*.03); put(HANDS,rboxg(.0138,.0050,.018,.0023),p+nn*.0010,nn,k2-k1,web2*.9,-1,w=hw[hk.query(p)[1]]); c=k1*.45+k2*.55; p,nn=hnear(c+back_*.03); put(HANDS,rboxg(.0105,.0036,.011,.0017),p+nn*.0006,nn,k2-k1,web2*.8,-1,w=hw[hk.query(p)[1]])
    c=wr*.5+(kn1[1]+kn1[2])/4; p,nn=hnear(c+back_*.05); put(HANDS,rboxg(.036,.0050,.028,.0024),p+nn*.0010,nn,kn1[1]-wr,web2*.8,-1,w=hw[hk.query(p)[1]]); put(HANDS,rboxg(.022,.0030,.005,.0012),p+nn*.0040,nn,kn1[1]-wr,blue,-1,w=hw[hk.query(p)[1]])
    d_=nz(wr-Q['fore'+sd]); u_=nz(np.cross(d_,[0,0,1.])); v_=np.cross(d_,u_); c=wr-d_*.010; ring=[c+(u_*math.cos(a)+v_*math.sin(a))*.06 for a in np.arange(12)/12*2*math.pi]; svt=tree; tree=ht; svw=wat; wat=lambda p,k=4:hw[hk.query(p,k=4)[1]].mean(1); ribbon(HANDS,ring,.026,.0038,web2,n=36,closed=True); p,nn=hnear(c+back_*.06); put(HANDS,rboxg(.022,.006,.020,.002),p+nn*.0045,nn,d_,dark,-5); tree=svt; wat=svw
