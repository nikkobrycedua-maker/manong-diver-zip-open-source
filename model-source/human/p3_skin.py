skin0=np.asarray(Image.open(D+'skins/young_asian_male/textures/young_lightskinned_male_diffuse3.png').convert('RGB').resize((2048,2048),Image.BICUBIC),np.float32)/255
def skinpaint(p,n,uv,face):
    i=np.clip(((1-uv[:,1])*2048).astype(int),0,2047); j=np.clip((uv[:,0]*2048).astype(int),0,2047); C=lin(skin0[i,j]); C=C**1.12*np.array([.80,.70,.62]); k=len(p); X,Y,Z=p.T; X=abs(X); h=vnoise(p*420,1)*.00006+vnoise(p*1100,2)*.00004; C=C*(1+.05*vnoise(p*160,3)+.05*vnoise(p*520,4)+.06*vnoise(p*34,8))[:,None]
    if face:
        ey=eyes['.L']; bx=(X-.0085)/.047; by=ey[1]+.0185+.0065*np.sin(np.clip(bx,0,1)*2.3)-.004*np.clip(bx,0,1); thick=.0052*np.clip(1.15-.75*bx,0,1)*st(-.06,.08,bx)*st(1.03,.85,bx)+1e-5; b=st(1.25,.35,abs(Y-by)/thick)*(Z>.06); hair=.6+.25*np.sin((X*1.0+Y*-1.3)*2100+vnoise(p*420,5)*5)+.25*vnoise(p*1500,11); C=C*(1-(b*(.55+.45*hair))[:,None]*np.array([.86,.90,.93])); h+=b*.0003*hair
        lid=np.hypot((X-ey[0])/.0155,(Y-ey[1])/.0062); C=C*(1-.62*(st(.34,.0,abs(lid-1.0))*(Z>.09))[:,None]*np.array([.85,.95,1]))
        lip=np.exp(-((Y-1.5745)/.0045)**2)*st(.027,.017,X)*(Z>.10); C=C*(1-lip[:,None]*np.array([.10,.26,.24]))
        sc=st(0,1.,((Y-1.60)*1.0-(Z-.005)*.95-.03+vnoise(p*90,9)*.004)/.012); C=C*(1-sc[:,None]*.94)
    else: C=C*np.array([.96,.94,.93])
    return C,h
srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,None)**(1/2.4)-.055)
def painted(jobs,res,name,bg):
    col_=np.tile(np.asarray(bg,np.float32),(res,res,1)); H=np.zeros((res,res),np.float32); GX=np.ones((res,res),np.float32); GY=GX.copy(); own=np.full((res,res),-1,np.int32)
    for n_,(X,T_,fn) in enumerate(jobs):
        ys_,xs_,(p,n,uv,w),gx,gy,t=raster(X,T_,res,[X[0],X[1],X[2],X[3]],own); C,h=fn(p,nz(n),uv,w); C=C*(.42+.58*st(.15,.95,aoat(p)))[:,None]; col_[ys_,xs_]=C; H[ys_,xs_]=h; GX[ys_,xs_]=gx; GY[ys_,xs_]=gy; own[ys_,xs_]=n_
    dx=np.zeros_like(H); dy=np.zeros_like(H); dx[:,1:-1]=(H[:,2:]-H[:,:-2])/2; dy[1:-1]=(H[2:]-H[:-2])/2; ok=np.zeros_like(own,bool); ok[1:-1,1:-1]=(own[1:-1,2:]==own[1:-1,1:-1])&(own[1:-1,:-2]==own[1:-1,1:-1])&(own[2:,1:-1]==own[1:-1,1:-1])&(own[:-2,1:-1]==own[1:-1,1:-1])&(own[1:-1,1:-1]>=0); dx=np.where(ok,dx/GX,0).clip(-1.2,1.2); dy=np.where(ok,dy/GY,0).clip(-1.2,1.2)
    n=nz(np.stack([-dx,dy,np.ones_like(dx)],2)); Image.fromarray((srgb(col_).clip(0,1)*255+.5).astype(np.uint8)).save(f'{OUT}/{name}-color.jpg',quality=88,subsampling=0); Image.fromarray(((n*.5+.5)*255+.5).astype(np.uint8)).save(f'{OUT}/{name}-relief.jpg',quality=86,subsampling=0)
def piecesof(P_,i): return [np.asarray(a) for a in(P_.p[i],P_.n[i],P_.u[i],P_.w[i])]
RES=1024 if FAST else 2048
if '--keep' not in sys.argv: painted([(PX,PT,lambda p,n,uv,w:suitpaint(p,n,w)),(PH,PHT,lambda p,n,uv,w:skinpaint(p,n,uv,1)),(HX,HT,glovepaint)],RES,'diver',suit)
