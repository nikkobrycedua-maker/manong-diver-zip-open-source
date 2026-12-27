import sys, json, struct, math; sys.path.insert(0,'/home/user/diver2')
from body import *
import scipy.sparse as sp, scipy.spatial as ss
import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
from PIL import Image, ImageFilter
OUT=sys.argv[1]; FAST='--fast' in sys.argv; LITE='--lite' in sys.argv; rs=np.random.RandomState(7); D=P+'public/data/'
S=0.104
V0,UV,F,FM,FU,W,J,B,M=shaped(); bv=np.unique(F[FM==0]); V0=(V0-[0,V0[bv].min(0)[1],0])*S
bones,tips,eyes=skeleton(V0); NM=[b[0] for b in bones]; IX={n:i for i,n in enumerate(NM)}; Q={b[0]:b[2] for b in bones}; PA={b[0]:b[1] for b in bones}
WT=weights(W,J,B,NM)
F0,FU0=F[FM==0],FU[FM==0]; nz=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
st=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def normals(V,F):
    n=np.zeros_like(V); a=np.cross(V[F[:,2]]-V[F[:,0]],V[F[:,3]]-V[F[:,1]]) if F.shape[1]==4 else np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    for k in range(F.shape[1]): np.add.at(n,F[:,k],a)
    return nz(n)
def lap(n,F):
    i=np.concatenate([F[:,k] for k in range(F.shape[1])]*2); j=np.concatenate([np.roll(F,-1,1)[:,k] for k in range(F.shape[1])]+[np.roll(F,1,1)[:,k] for k in range(F.shape[1])])
    A=sp.csr_matrix((np.ones(len(i)),(i,j)),shape=(n,n)); A.data[:]=1; d=np.asarray(A.sum(1)).ravel(); d[d==0]=1; return sp.diags(1/d)@A
L=lap(len(V0),F0)
def relax(V,mask,it,k=.6):
    V=V.copy(); m=mask[:,None]*k
    for _ in range(it): V=V*(1-m)+(L@V)*m
    return V
N0=normals(V0,F0); x,y,z=V0.T; ax=abs(x)
hand=WT[:,[i for i,n in enumerate(NM) if n.startswith('hand') or (n[0]=='f' and n[1].isdigit())]].sum(1); foot=WT[:,[IX[a+s] for a in('foot','toe') for s in('.L','.R')]].sum(1); toe=WT[:,[IX['toe'+s] for s in('.L','.R')]].sum(1); headw=WT[:,IX['head']]+WT[:,IX['neck']]
def along(s): a,b=Q['fore'+s],Q['hand'+s]; return ((V0-a)@(b-a))/((b-a)@(b-a))
arm={s:(along(s) if 1 else 0) for s in('.L','.R')}; ft=np.where(x>0,arm['.L'],arm['.R']); isarm=WT[:,[IX[a+s] for a in('fore','twist','hand') for s in('.L','.R')]].sum(1)+hand>.3; reach=np.where(isarm,ft,0) # 1 at the wrist
shinT=np.clip((Q['shin.L'][1]-y)/(Q['shin.L'][1]-Q['foot.L'][1]),-9,9)
COLLAR=1.513
neckline=y-(COLLAR+0.040*st(.060,-.035,z)) # above 0: skin of the neck and head
isarm3=isarm; inbody=(neckline<0)|isarm

# ---- wetsuit surface: smoother than skin, a little thicker
torso=((WT[:,[IX[n] for n in('hips','spine1','spine2','chest')]].sum(1)>.5)&(y>.8)).astype(float); V1=relax(V0,torso*st(-.02,.05,z)*st(1.42,1.36,y),30,.6); V1=relax(V1,((ax>.05)&(ax<.17)&(y>1.17)&(y<1.34)&(z>.03)&~isarm).astype(float),700,.9); V1=relax(V1,((y>.78)&(y<.99)&(ax<.1)).astype(float),24,.6); V1=relax(V1,(inbody&(hand<.2)&(foot<.2)).astype(float),2,.4)
V1=V1+normals(V1,F0)*0.0038
fv=lambda m,f=F0:m[f].all(1)
suitF=fv((neckline<.012)|isarm)&fv(reach<1.0)&fv(~((foot>.55)&(shinT>.93)))
skinF=~suitF|fv(reach>.86)&fv(isarm); 
headF=fv(neckline>-.035)&fv(~isarm); handF=fv(reach>.80)&fv(isarm); footF=fv(foot+0*x>.02)&fv(shinT>.62)&fv(y<.3)

class Part:
    def __init__(s): s.p=[];s.n=[];s.u=[];s.c=[];s.r=[];s.w=[];s.f=[];s.k=0
    def add(s,V,N,F,W,C=(1,1,1),R=0,U=None):
        m=len(V); s.p.append(V);s.n.append(N);s.w.append(W); s.u.append(np.zeros((m,2)) if U is None else U); C=np.asarray(C,float); s.c.append(np.broadcast_to(C,(m,3)).copy()); s.r.append(np.broadcast_to(np.asarray(R,float),(m,)).copy())
        F=np.asarray(F); 
        if F.shape[1]==4: F=np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]])
        s.f.append(F+s.k); s.k+=m
    def done(s): return [np.concatenate(a) for a in(s.p,s.n,s.u,s.c,s.r,s.w,s.f)]
def split(V,N,F,FU,W): # one vertex for every (position, uv) pair
    k=F.reshape(-1).astype(np.int64)*100000+FU.reshape(-1); u,i=np.unique(k,return_inverse=True); vi=(u//100000).astype(int); ui=(u%100000).astype(int); return V[vi],N[vi],i.reshape(F.shape),W[vi],UV[ui]
def subdiv(V,F,FU,UV,W): # one Catmull-Clark step, open edges stay put
    n=len(V); fc=V[F].mean(1); e=np.sort(np.stack([F,np.roll(F,-1,1)],2).reshape(-1,2),1); ue,ei,ec=np.unique(e,axis=0,return_inverse=True,return_counts=True); ei=ei.reshape(F.shape); m=len(ue)
    fs=np.zeros((m,3)); np.add.at(fs,ei.reshape(-1),np.repeat(fc,4,0)); mid=V[ue].mean(1); inn=(ec==2)[:,None]; ep=np.where(inn,(mid*2+fs)/4,mid)
    val=np.zeros(n); np.add.at(val,F.reshape(-1),1); Fs=np.zeros((n,3)); np.add.at(Fs,F.reshape(-1),np.repeat(fc,4,0)); Es=np.zeros((n,3)); ne=np.zeros(n)
    for k in(0,1): np.add.at(Es,ue[:,k],mid); np.add.at(ne,ue[:,k],1)
    v=np.maximum(val,1)[:,None]; nv=(Fs/v+2*Es/np.maximum(ne,1)[:,None]+(v-3)*V)/v; b=np.zeros(n,bool); be=ue[ec==1]; b[be.reshape(-1)]=True
    if len(be):
        s=np.zeros((n,3)); np.add.at(s,be[:,0],V[be[:,1]]); np.add.at(s,be[:,1],V[be[:,0]]); nv[b]=V[b]*.75+s[b]*.125
    nv[val==0]=V[val==0]; NV=np.concatenate([nv,ep,fc]); NW=np.concatenate([W,W[ue].mean(1),W[F].mean(1)])
    a=np.arange(len(F))+n+m; NF=np.concatenate([np.stack([F[:,k],ei[:,k]+n,a,ei[:,k-1]+n],1) for k in range(4)])
    uf=UV[FU]; ub=len(UV); cu=uf.mean(1); mu=(uf+np.roll(uf,-1,1))/2; q=len(F); NU=np.concatenate([UV,mu.reshape(-1,2),cu]); mi=ub+np.arange(q*4).reshape(q,4); ci=ub+q*4+np.arange(q); NFU=np.concatenate([np.stack([FU[:,k],mi[:,k],ci,mi[:,k-1]],1) for k in range(4)])
    return NV,NF,NFU,NU,NW
col=lambda h:np.array([((h>>s)&255)/255 for s in(16,8,0)]); lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
ink,suit,panel_,blue,black,web,web2,steel,dark,yellow,pale=[lin(col(h)) for h in(0x101319,0x20242c,0x2d323c,0x2f57c4,0x14161b,0x1e2127,0x30343d,0xb8c0c8,0x4a515b,0xf2c230,0xdce1e7)]


def tri(F): return np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]]) if F.shape[1]==4 else F
def cut(X,F,s): # keep the side where s > 0, with a clean edge. X: list of per-vertex arrays
    F=tri(F); X=[np.asarray(a,float) for a in X]; n=len(s); pos=s>0; k=pos[F].sum(1); out=[F[k==3]]; new={}; ea=[];eb=[]
    def mid(a,b):
        key=(a,b) if a<b else (b,a)
        if key not in new: new[key]=n+len(ea); ea.append(key[0]); eb.append(key[1])
        return new[key]
    add=[]; edge=[]
    for f in F[(k==1)|(k==2)]:
        i=[int(q) for q in f]; c=pos[i]
        r=next(j for j in range(3) if c[j]!=c[j-1] and c[j]!=c[(j+1)%3]); a,b,d=i[r],i[(r+1)%3],i[(r+2)%3]; p,q=mid(a,b),mid(a,d)
        if c[r]: add.append((a,p,q)); edge.append((p,q))
        else: add+=[(p,b,d),(p,d,q)]; edge.append((q,p))
    ea=np.array(ea,int); eb=np.array(eb,int)
    if len(ea): t=(s[ea]/(s[ea]-s[eb]))[:,None]; X=[np.concatenate([a,a[ea]*(1-t)+a[eb]*t]) for a in X]
    F=np.concatenate(out+([np.array(add)] if add else [])); u,i=np.unique(F.reshape(-1),return_inverse=True); m=np.full(len(X[0]),-1); m[u]=np.arange(len(u)); e=m[np.array(edge)] if edge else np.zeros((0,2),int)
    return [a[u] for a in X],i.reshape(F.shape),e
def lipped(P_,X,F,e,depth=.006,shade=.45): # add the piece, and turn its cut edges inward so you never see that it is thin
    V,N,U,W=X; P_.add(V,nz(N),F,W,U=U)
    if len(e): a,b=e[:,0],e[:,1]; k=len(e); r=np.arange(k); Ni=nz(N); P_.add(np.concatenate([V[a],V[b],V[a]-Ni[a]*depth,V[b]-Ni[b]*depth]),np.concatenate([Ni[a],Ni[b],Ni[a],Ni[b]]),np.stack([r+k,r,r+2*k,r+3*k],1),np.concatenate([W[a],W[b]]*2),C=(shade,)*3,U=np.concatenate([U[a],U[b]]*2))
def loops(V,e): # cut edges joined into closed or open lines
    key=np.unique(V.round(5),axis=0,return_inverse=True)[1].reshape(-1); nx=defaultdict(list); at={}
    for a,b in e: a2,b2=key[a],key[b]; nx[a2].append(b2); nx[b2].append(a2); at[a2]=a; at[b2]=b
    seen=set(); L_=[]
    for s0 in sorted(nx,key=lambda q:len(nx[q])):
        if s0 in seen: continue
        c=[s0]; seen.add(s0)
        while True:
            q=[w for w in nx[c[-1]] if w not in seen]
            if not q: break
            c.append(q[0]); seen.add(q[0])
        L_.append(np.array([at[i] for i in c]))
    return sorted(L_,key=len,reverse=True)
from collections import defaultdict
# ---- parts that use the painted picture: suit and hands, head
A=Part(); HD=Part(); EAR=Part(); EDGES={}
def piece(V,N,F,FU,fields,uv=UV,W=WT): # split along uv seams, then cut by every field in turn
    Vi=np.arange(len(V)); k=F.reshape(-1).astype(np.int64)*100000+FU.reshape(-1); u,i=np.unique(k,return_inverse=True); vi=(u//100000).astype(int); X=[V[vi],N[vi],uv[(u%100000).astype(int)],W[vi]]; T=i.reshape(F.shape); E_=[]
    S=[f[vi] for f in fields]
    for j in range(len(S)):
        n0=len(X); Y,T,e=cut(X+[q[:,None] for q in S],T,S[j]); 
        if len(E_): E_=[] # earlier edges get new numbers: found again below by position
        X=Y[:4]; S=[q[:,0] for q in Y[4:]]
    e=np.sort(np.stack([T,np.roll(T,-1,1)],2).reshape(-1,2),1); return X,T,S
def openedges(V,T):
    e=np.stack([T,np.roll(T,-1,1)],2).reshape(-1,2); g=np.unique(V.round(5),axis=0,return_inverse=True)[1].reshape(-1)[e]; _,i,c=np.unique(np.sort(g,1),axis=0,return_inverse=True,return_counts=True); return e[c[i.reshape(-1)]==1]
NS=normals(V1,F0); suitField=np.minimum(np.where(isarm,.95-reach,1),np.where(isarm,1,np.minimum(-(neckline-.006)*20,(y-.155)*8+0*x)))
PX,PT,_=piece(V1,NS,F0,FU0,[suitField+np.where(isarm,0,.30)]); X,T_,_=piece(V1,NS,F0,FU0,[suitField]); lipped(A,X,T_,openedges(X[0],T_)); SUIT=(X,T_)
hv,hf,hfu,huv,hw=subdiv(V0,F0[fv(reach>.6)&fv(isarm)],FU0[fv(reach>.6)&fv(isarm)],UV,WT); hn=normals(hv,hf); a_=Q['fore.L']; b_=Q['hand.L']; m_=np.array([-1,1,1]); hr=np.where(hv[:,0]>0,((hv-a_)@(b_-a_))/((b_-a_)@(b_-a_)),((hv*m_-a_)@(b_-a_))/((b_-a_)@(b_-a_)))
# gloves: a thin rubber skin over the whole hand, with a cuff that lies over the sleeve
hv=hv+hn*(.0012+.0046*st(.99,.90,hr))[:,None]; hn=normals(hv,hf); HX,HT,_=piece(hv,hn,hf,hfu,[hr-.80],huv,hw); lipped(A,HX,HT,openedges(HX[0],HT),.004,.3)
headF=fv(neckline>-.04)&fv(~isarm); V0h=V0-N0*(.004*st(.006,-.004,neckline))[:,None]; X,T_,_=piece(V0h,N0,F0[headF],FU0[headF],[neckline+.014]); HD.add(X[0],nz(X[1]),T_,X[3],R=-4,U=X[2]); PH,PHT,_=piece(V0h,N0,F0[headF],FU0[headF],[neckline-.0135])
