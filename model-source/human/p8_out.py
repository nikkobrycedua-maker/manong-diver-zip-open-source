# ================= eyes, pictures, and the file =================
def proxy(path): # a MakeHuman part, fitted to this face
    d=json.load(open(path)); r=np.array(d['ref_vIdxs']); w=np.array(d['weights'],float); o=np.array(d['offsets'],float)*S; V=(V0[r]*w[...,None]).sum(1)+o; U=np.array(d['uvs'][0],float).reshape(-1,2); f=d['faces']; i=0; F_=[];FU_=[]
    while i<len(f):
        t=f[i]; i+=1; k=4 if t&1 else 3; a=f[i:i+k]; i+=k; i+=1 if t&2 else 0; 
        if t&8: b=f[i:i+k]; i+=k
        else: b=[0]*k
        i+=(1 if t&16 else 0)+(k if t&32 else 0)+(1 if t&64 else 0)+(k if t&128 else 0)
        for z_ in range(1,k-1): F_.append([a[0],a[z_],a[z_+1]]); FU_.append([b[0],b[z_],b[z_+1]])
    F_,FU_=np.array(F_),np.array(FU_); N=normals(V,F_); k=F_.reshape(-1).astype(np.int64)*100000+FU_.reshape(-1); u,i=np.unique(k,return_inverse=True); vi=(u//100000).astype(int); return V[vi],N[vi],U[(u%100000).astype(int)],i.reshape(F_.shape)
EYE=Part(); a=proxy(D+'proxies/eyes/HighPolyEyes/HighPolyEyes.json'); k_=~((a[2][:,0]>.86)&(a[2][:,1]<.14))[a[3]].any(1); EYE.add(a[0],a[1],a[3][k_],np.tile(hx,(len(a[0]),1)),U=a[2],R=-5)

e_=np.asarray(Image.open(D+'proxies/eyes/HighPolyEyes/textures/brown_eye.png').convert('RGB').resize((512,512)),np.float32); m_=np.clip((e_[...,0]-1.35*e_[...,1]-8)/25,0,1)[...,None]; e_=e_*(1-m_)+m_*(e_.max(2,keepdims=True)*np.array([.80,.47,.26])); Image.fromarray(e_.clip(0,255).astype(np.uint8)).save(OUT+'/eye.jpg',quality=90); 
# the strands of the hair: a small picture that repeats, and its relief
def strands(n=512):
    r_=np.random.RandomState(3); x_=np.arange(n)/n; h=np.zeros((n,n),np.float32); yy=np.arange(n)[:,None]/n
    for f,a_ in((9,.5),(23,.8),(47,1.),(90,.7),(150,.45)):
        for _ in range(3): k=max(1,int(f*(.8+.4*r_.rand()))); h+=a_*np.sin(2*np.pi*(k*x_[None]+.35*np.sin(2*np.pi*(yy*r_.randint(1,3)+r_.rand()))/ (1+f*.06)+r_.rand()))*(.6+.4*np.sin(2*np.pi*(yy*r_.randint(1,4)+r_.rand())))
    h=(h-h.min())/(h.max()-h.min()); dx=(np.roll(h,-1,1)-np.roll(h,1,1))*n*.0155; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*n*.0155; nn=nz(np.stack([-dx,dy,np.ones_like(h)],2)); c_=(.52+.48*h**1.1)
    Image.fromarray((np.repeat(c_[...,None],3,2)*255).astype(np.uint8)).resize((256,256),Image.LANCZOS).save(OUT+'/hair-color.jpg',quality=84); Image.fromarray(((nn*.5+.5)*255+.5).astype(np.uint8)).resize((256,256),Image.LANCZOS).save(OUT+'/hair-relief.jpg',quality=84)
strands()

WEAR=Part()
for P_ in(BELT,HANDS,FEET):
    for i in range(len(P_.p)): WEAR.add(P_.p[i],P_.n[i],P_.f[i]-P_.f[i].min(),P_.w[i],P_.c[i],P_.r[i],P_.u[i])
def save(path,parts):
    bin_=bytearray(); views=[]; acc=[]
    def put_(a,t,ct,target,mm=False,norm=False):
        while len(bin_)%4: bin_.append(0)
        views.append({'buffer':0,'byteOffset':len(bin_),'byteLength':a.nbytes,**({'target':target} if target else {})}); bin_.extend(a.tobytes()); d={'bufferView':len(views)-1,'componentType':ct,'count':len(a),'type':t}
        if norm: d['normalized']=True
        if mm: d['min']=a.min(0).tolist(); d['max']=a.max(0).tolist()
        acc.append(d); return len(acc)-1
    nodes=[{'name':n,'translation':[float(v) for v in(Q[n]-(Q[PA[n]] if PA[n] else 0))],'children':[IX[m] for m in NM if PA[m]==n]} for n in NM]
    for n in nodes:
        if not n['children']: del n['children']
    ib=np.tile(np.eye(4,dtype=np.float32),(len(NM),1,1)); ib[:,3,:3]=-np.array([Q[n] for n in NM]); skin={'joints':list(range(len(NM))),'skeleton':0,'inverseBindMatrices':put_(ib.reshape(-1,16).astype(np.float32),'MAT4',5126,None)}; meshes=[]; top=[0]; tot=0
    for name,P_ in parts.items():
        V,N,U,C,R,W_,F_=P_.done(); o=np.argsort(-W_,1)[:,:4]; w=np.take_along_axis(W_,o,1); w=w/np.maximum(w.sum(1,keepdims=True),1e-9); wi=np.floor(w*255+.5).astype(int); wi[:,0]+=255-wi.sum(1); o=np.where(wi>0,o,0); tot+=len(F_)
        n4=np.zeros((len(V),4),np.int8); n4[:,:3]=np.round(nz(N)*127); c4=np.ones((len(V),4),np.uint16)*65535; c4[:,:3]=np.round(C.clip(0,1)*65535); r4=np.zeros((len(V),4),np.int8); r4[:,0]=np.round(R)
        def strided(a,t,ct,**k): return put_(a,t,ct,34962,**k)
        at={'POSITION':strided(V.astype(np.float32),'VEC3',5126,mm=True),'NORMAL':None,'JOINTS_0':strided(o.astype(np.uint8),'VEC4',5121),'WEIGHTS_0':strided(wi.astype(np.uint8),'VEC4',5121,norm=True),'COLOR_0':strided(c4,'VEC4',5123,norm=True)}
        at['NORMAL']=strided(nz(N).astype(np.float32),'VEC3',5126); at['TEXCOORD_0']=strided(U.astype(np.float32),'VEC2',5126); at['_RAY']=strided(np.round(R).astype(np.float32),'SCALAR',5126); idx=F_.reshape(-1); idx=idx.astype(np.uint16 if len(V)<65535 else np.uint32); ia=put_(idx,'SCALAR',5123 if idx.dtype==np.uint16 else 5125,34963)
        meshes.append({'name':'m_'+name,'primitives':[{'attributes':at,'indices':ia}]}); nodes.append({'name':'m_'+name,'mesh':len(meshes)-1,'skin':0}); top.append(len(nodes)-1); print(name,len(V),len(F_))
    info={'palm':{k:v.tolist() for k,v in PALM.items()},'tips':{k:v.tolist() for k,v in tips.items()},'eyes':{k:v.tolist() for k,v in eyes.items()},'back':[float(near((0,h_,-.4))[0][2]) for h_ in(1.40,1.30,1.15,1.05)]}
    js={'asset':{'version':'2.0','generator':'Manong Diver make.py'},'scene':0,'scenes':[{'nodes':top,'extras':info}],'nodes':nodes,'meshes':meshes,'skins':[skin],'accessors':acc,'bufferViews':views,'buffers':[{'byteLength':len(bin_)}]}
    while len(bin_)%4: bin_.append(0)
    js['buffers'][0]['byteLength']=len(bin_); j=json.dumps(js,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); open(path,'wb').write(struct.pack('<III',0x46546c67,2,28+len(j)+len(bin_))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(bin_),0x4e4942)+bin_); print('triangles',tot,'bytes',len(bin_))
save(OUT+('/diver-lite0.glb' if LITE else '/diver0.glb'),{'body':A,'head':HD,'vest':VEST,'wear':WEAR,'eyes':EYE,'hair':HAIR})
