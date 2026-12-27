# ================= the suit: black, with blue on the arms and legs =================
def suitpaint(p,n,w):
    q=p.copy(); q[:,0]=abs(q[:,0]); X,Y,Z=q.T; k=len(p); wrap=lambda a:np.arctan2(np.sin(a),np.cos(a)); pt=np.interp
    g=lambda *a:sum(w[:,IX[m]] if m in IX else w[:,IX[m+'.L']]+w[:,IX[m+'.R']] for m in a)
    arm_=g('uarm','fore','twist','hand'); C=np.tile(suit,(k,1)); h=np.zeros(k); seam=np.full(k,9.); metal=np.zeros(k)
    def panel(f,c,on,lift=.0004): # f in metres, below zero inside
        nonlocal C,h,seam
        f=np.where(on,f,1); m=st(.0010,-.0010,f)[:,None]; C=C*(1-m)+c*m; h=h+lift*st(.002,-.004,f); seam=np.where(on,np.minimum(seam,abs(f)),seam)
    T=(arm_<.5)&(Y>.80); zc=pt(Y,[.8,1.0,1.15,1.3,1.5],[.02,.01,0,-.01,-.005]); a=np.arctan2(Z-zc,X); R=np.hypot(X,Z-zc)
    # body: a lighter chest with curved seams, stretch panels down the sides, a collar
    c=pt(Y,[.84,.95,1.06,1.18,1.29,1.38,1.44],[.030,.060,.076,.080,.100,.122,.070]); panel(np.maximum.reduce([X-c,-Z,Y-1.452]),panel_,T,.0005)
    panel(np.maximum.reduce([abs(a+.05)*R-pt(Y,[.86,1.05,1.2,1.33],[.050,.034,.046,.010]),Y-1.33,.85-Y]),ink*1.5,T,.0003)
    panel(np.maximum.reduce([X-pt(Y,[.9,1.05,1.2,1.4],[.07,.05,.075,.09]),Z-.0,Y-1.43,.93-Y]),panel_,T,.0004)
    panel(1.468+.022*st(.05,-.03,Z)-Y,ink*1.6,T|(Y>1.44),.0006); seam=np.where(Y>1.46,np.minimum(seam,abs(Y-1.500-.030*st(.055,-.035,Z))),seam)
    panel(np.maximum(abs(X)-.0009,abs(Y-1.03)-.12),ink,T&(Z>0),0)
    # hips and thighs: a blue band that starts at the front of the belt, runs down the outside, and ends behind the knee
    lx=pt(Y,[.07,.507,.94],[.196,.150,.112]); lz=pt(Y,[.07,.507,.94],[.012,.022,-.005]); at=np.arctan2(Z-lz,X-lx); r=np.hypot(X-lx,Z-lz); LG=(arm_<.5)&(Y<=.99)
    fr=pt(Y,[.55,.62,.70,.80,.88,.96],[-.42,-.05,.30,.78,1.18,1.48]); bk=pt(Y,[.55,.62,.70,.80,.88,.96],[-.46,-.78,-.90,-.62,.28,.92])
    panel(np.maximum.reduce([(at-fr)*r,(bk-at)*r,.553-Y,Y-.975]),blue,LG,.0005)
    fr2=pt(Y,[.30,.36,.43],[-.60,-.30,-.10]); bk2=pt(Y,[.30,.36,.43],[-.62,-1.00,-.75]); panel(np.maximum.reduce([(at-fr2)*r,(bk2-at)*r,.302-Y,Y-.43]),blue,LG,.0005)
    panel(np.maximum((abs(wrap(at-2.75))-1.0)*r,Y-.93),panel_,LG&(Y>.60),.0003); panel(np.maximum.reduce([(abs(wrap(at+1.6))-.95)*r,Y-.44,.20-Y]),panel_,LG,.0003); panel(np.maximum.reduce([(abs(wrap(at-1.5))-.55)*r,Y-.40,.20-Y]),ink*1.4,LG,.0004)
    # knees: the edge of the pad (the pad itself is a piece of its own)
    kn=np.sqrt((abs(wrap(at-1.45))*r/.050)**2.6+(abs(Y-.505)/.090)**2.6)-1; panel(kn*.05,ink*1.5,LG&(Y<.63),.0004)
    # arms: a blue V on the outside of the upper arm, stretch panels inside, a pad on the elbow
    ar=arm_>=.5; t1,o1,r1,l1=seg(q,Q['uarm.L'],Q['fore.L'],np.array([1,.6,0])); t2,o2,r3,l2=seg(q,Q['fore.L'],Q['hand.L'],np.array([1,.6,0])); up=ar&(t2<0.02)&(t1<1.05); lo=ar&(t2>-.12)&(t1>.86)
    dv=np.clip(abs(wrap(o1-1.45))/1.55,0,1); top=.60-.52*dv**.9; low=.97-.70*dv**.9; panel(np.maximum.reduce([(top-t1)*l1,(t1-low)*l1,(dv-.98)*.05]),blue,up,.0005)
    panel((abs(wrap(o1+1.7))-.85)*r1,panel_,up,.0003); panel(np.maximum(abs(t1+.02+.10*np.cos(o1-1.4))*l1-.0008,-(o1*0+1)),ink,up,0)
    panel((abs(wrap(o2+1.75))-1.0)*r3,panel_,lo&(t2>.10),.0003); el=np.sqrt((abs(wrap(o2-2.5))*.046/.034)**2.4+(abs(t2*l2-.004)/.050)**2.4)-1; panel(el*.04,ink*1.5,lo|(ar&(t1>.8)),.0014); panel(np.maximum.reduce([(abs(wrap(o2-1.3))-.42)*r3,.22-t2,t2-.74]),ink*1.6,lo,.0005)
    # the silver mark on the chest: a slanted oval, split by a bolt
    u=(p[:,0])*.94+(Y-1.348)*.34; v=(Y-1.348)*.94-(p[:,0])*.34; u=-u; e=np.sqrt((u/.0400)**2+(v/.0165)**2)-1; bolt=abs(v+.55*u*(abs(u)<.011)-.006*np.sign(u)*(abs(u)>=.011))-.0021; hole=np.sqrt(((abs(u)-.020)/.013)**2+((v-np.sign(u)*-.0030)/.0048)**2)-1; mk=np.maximum.reduce([e*.012,-bolt,-hole*.004]); m=st(.0006,-.0006,mk)*(T&(Z>.05)); C=C*(1-m[:,None])+lin(col(0xc6ccd4))*m[:,None]; h=h+.0005*m; seam=np.where(m>.01,9,seam)
    # seams, worn cloth, folds
    C=C*(1-.62*st(.0014,.0005,seam))[:,None]; C=C*(1+.55*(st(.0042,.0030,seam)*st(.0016,.0026,seam)*(.5+.5*np.sin((X+Y+Z)*2600))))[:,None]; h=h-.0006*st(.0022,.0008,seam); C=C*(1+.10*vnoise(p*30,1)+.07*vnoise(p*90,2)+.05*vnoise(p*300,3))[:,None]
    e1=vnoise(p*26,4); e2=vnoise(p*55,5); fold=lambda s,lam:(1-abs(np.sin(np.pi*s/lam+e1*1.5+e2*.5)))**1.5; gau=lambda x,c,s_:np.exp(-((x-c)/s_)**2); f=np.zeros(k)
    f+=np.where(lo|up,gau(t2*l2,0,.055)*(.35+.65*st(.4,-1,np.cos(o2-2.5)))*fold(t2*l2,.017)*.0020,0); f+=np.where(ar,gau(t2,.8,.13)*fold(t2*l2,.013)*.0009+gau(t1,.15,.18)*fold(t1*l1+o1*.012,.026)*.0011,0)
    K=Y<.62; f+=np.where(K,gau(Y,.50,.07)*(.05+.95*st(.2,-.8,np.sin(at)))*fold(Y,.018)*.0024+gau(Y,.17,.05)*fold(Y,.014)*.0013+gau(Y,.33,.08)*fold(Y+at*.01,.03)*.0006,0)
    f+=np.where(T,gau(Y,1.075,.06)*fold(Y+X*.18,.021)*.0014*(.3+.7*st(.05,.13,X))+gau(X,.17,.05)*gau(Y,1.29,.07)*fold(Y*.7+X*.8,.022)*.0020,0); f+=np.where(~ar&(Y<1),gau(Y,.90,.055)*fold(Y-X*.55,.022)*.0016,0)
    h=h+f+vnoise(p*13,6)*.0005+vnoise(p*170,7)*.00005; C=C*(1+.10*np.clip(f/.002,0,1)[:,None])
    return C,h
# a glove: black rubber, stitched panels, grip on the palm and fingertips
def glovepaint(p,n,uv,w):
    s_=np.where(p[:,0]>0,1,-1); q=p*np.stack([s_,s_*0+1,s_*0+1],1); k=len(p); C=np.tile(black*1.25,(k,1)); h=vnoise(p*160,1)*.00008; d=nz((Q['f31.L']-Q['hand.L'])[None])[0]; t=(q-Q['hand.L'])@d; fw={f:sum(w[:,IX[f'f{f}{j}'+e]] for j in(1,2,3) for e in('.L','.R')) for f in range(1,6)}; fing=sum(fw.values())
    pm=nz(np.cross(Q['f21.L']-Q['hand.L'],Q['f51.L']-Q['hand.L'])[None])[0]; pm=pm*(1 if pm@(Q['f13.L']-Q['f31.L'])>0 else -1); pal=n*np.stack([s_,s_*0+1,s_*0+1],1)@pm
    seam=np.minimum.reduce([abs(t+.006),np.where(fing<.6,abs(t-.062),9),np.where(abs(pal)<.5,abs(pal)*.012,9)]); C=C*(1-.55*st(.0013,.0004,seam))[:,None]; h-=.0005*st(.002,.0006,seam)
    m=st(-.010,-.014,t)[:,None]; C=C*(1-m)+web2*m; h+=.0005*m[:,0]
    for f in range(1,6): # a rib over each joint of the fingers
        for j in(2,3): c=Q[f'f{f}{j}.L']; r=np.linalg.norm(q-c,axis=1); a=((q-c)@nz((Q[f'f{f}{j}.L']-Q[f'f{f}{j-1}.L'])[None])[0]); on=(r<.017)&(pal<-.2)&(fw[f]>.5); h+=np.where(on,.0006*np.exp(-(((a+.004)/.0016)**2))+.0006*np.exp(-(((a-.001)/.0016)**2)),0)
    dots=np.cos(q@nz(np.cross(d,pm)[None])[0]*1500)*np.cos(t*1500); m=st(.25,.45,pal)*(t>.004)*(.5+.5*st(-.1,.4,dots)); h+=.0004*m; C=C*(1+.5*m*0+.25*st(.25,.45,pal)*(t>.004))[:,None]*(1+.10*vnoise(p*60,2)+.06*vnoise(p*300,3))[:,None]; return C,h
