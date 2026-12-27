# boots
Vb=relax(V0,(.5*(foot>.4)),40,.8); Vb=Vb+normals(Vb,F0)*.0078; Nb=normals(Vb,F0); m_=fv(foot+(shinT>.6)>.01)&fv(y<.33)&fv(~isarm); d0=nz((Q['toe.L']-Q['foot.L'])*[1,0,1]); fwd=((np.stack([abs(V0[:,0]),V0[:,1],V0[:,2]],1)-Q['foot.L'])@d0)
BX,BT,_=piece(Vb,Nb,F0[m_],FU0[m_],[.195-y,np.maximum(y-.055,.035-fwd)]); lipped(FEET,BX,BT,openedges(BX[0],BT),.004,.08)
sec=np.array([[-.071,.004,.030,.030],[-.064,.026,.060,.012],[-.045,.037,.088,.003],[-.01,.040,.106,.001],[.03,.0405,.106,.003],[.07,.044,.088,.005],[.11,.0495,.070,.004],[.15,.0525,.060,.001],[.19,.049,.053,.003],[.22,.040,.045,.009],[.238,.023,.034,.015],[.245,.004,.025,.024]]) # how far along the foot, half width, top, bottom
for s_,sd in((1,'.L'),(-1,'.R')):
    d_=d0*[s_,1,1]; x_=np.cross([0,1.,0],d_); nr,ns=34,28; u=np.linspace(0,1,nr); u=u*len(sec[1:]); i=np.floor(u).astype(int).clip(0,len(sec)-2); t=(u-i)[:,None]; g_=lambda k:sec[np.clip(i+k,0,len(sec)-1)]; c=.5*(2*g_(0)+(g_(1)-g_(-1))*t+(2*g_(-1)-5*g_(0)+4*g_(1)-g_(2))*t*t+(3*g_(0)-g_(-1)-3*g_(1)+g_(2))*t**3); an=np.arange(ns)/ns*2*np.pi; V_=[]
    for z_,w_,tp,bt_ in c: ca,sa=np.cos(an),np.sin(an); w_=max(w_,.003); mid=bt_+(tp-bt_)*.36; yy=np.where(sa>0,mid+(tp-mid)*sa**1.05,mid-(mid-bt_)*np.abs(sa)**.45); xx=np.sign(ca)*np.abs(ca)**.8*w_*(1-.18*np.clip((yy-mid)/(tp-mid+1e-6),0,1)); toein=-.010*np.clip((z_-.10)/.14,0,1)*s_; V_.append(np.array([Q['foot'+sd][0],0,Q['foot'+sd][2]])+d_*z_+(xx+toein)[:,None]*x_+np.stack([0*yy,yy,0*yy],1))
    V_=np.concatenate(V_); i,j=np.meshgrid(np.arange(nr-1),np.arange(ns),indexing='ij'); k=lambda i,j:i*ns+j%ns; F_=np.stack([k(i,j),k(i,j+1),k(i+1,j+1),k(i+1,j)],2).reshape(-1,4); N_=normals(V_,F_); cen=V_.reshape(nr,ns,3).mean(1).repeat(ns,0)
    if ((V_-cen)*N_).sum()<0: F_=F_[:,::-1]; N_=-N_
    w_=np.zeros((len(V_),len(NM))); tt=st(.105,.165,(V_-Q['foot'+sd])@d_); w_[:,IX['toe'+sd]]=tt; w_[:,IX['foot'+sd]]=1-tt; FEET.add(V_,N_,F_,w_)
for i in range(len(FEET.c)): p=FEET.p[i]; sl=st(.0165,.0145,p[:,1])[:,None]; FEET.c[i][:]=dark*.5*sl+black*1.2*(1-sl); FEET.r[i][:]=-1
bt=BVHTree.FromPolygons([Vector(v) for v in Vb],[list(map(int,f)) for f in F0]); svt=tree; tree=bt
for c_,sd in((.196,'.L'),(-.196,'.R')):
    for yy in(.183,.125): ribbon(FEET,[(c_+math.cos(a)*.12,yy,.015+math.sin(a)*.12) for a in np.arange(12)/12*2*math.pi],.016 if yy>.15 else .02,.0035,web2*1.6 if yy>.15 else web2,n=36,closed=True,R=-1)
tree=svt
