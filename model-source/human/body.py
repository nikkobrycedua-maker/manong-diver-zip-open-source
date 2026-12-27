# The diver's body: the CC0 MakeHuman base mesh, shaped into a fit young man, on a small skeleton.
import numpy as np, json, re
from load import *
TO=0.1
def shaped():
    V,UV,F,FM,FU,W,J,B,M=human(); V=V.copy()
    def add(n,k):
        i,v=target(n); V[i]+=v*k
    mus=0.62
    for eth,k in (('asian',0.5),('caucasian',0.5)): add(f'macrodetails/{eth}-male-young',k)
    for m,k in (('averagemuscle',1-mus),('maxmuscle',mus)):
        add(f'macrodetails/universal-male-young-{m}-averageweight',k)
        add(f'macrodetails/proportions/male-young-{m}-averageweight-idealproportions',0.6*k)
    for e in('asian','caucasian'):
        for q in('left','right'): add(f'expression/units/{e}/eye-{q}-opened-up',.24)
        add(f'expression/units/{e}/mouth-corner-puller',.05)
    return V,UV,F,FM,FU,W,J,B,M
def rigmap(n):
    s='.L' if n.endswith('.L') else '.R' if n.endswith('.R') else ''; b=n[:-2] if s else n
    if b in('root','pelvis'): return 'hips'
    if b in('spine05','spine04'): return 'spine1'
    if b=='spine03': return 'spine2'
    if b in('spine02','spine01','breast'): return 'chest'
    if b in('neck01','neck02'): return 'neck'
    if b in('clavicle','shoulder01'): return 'clav'+s
    if b.startswith('upperarm'): return 'uarm'+s
    if b=='lowerarm01': return 'fore'+s
    if b=='lowerarm02': return 'twist'+s
    if b=='wrist' or b.startswith('metacarpal'): return 'hand'+s
    m=re.match(r'finger(\d)-(\d)',b)
    if m: return f'f{m[1]}{m[2]}'+s
    if b.startswith('upperleg'): return 'thigh'+s
    if b.startswith('lowerleg'): return 'shin'+s
    if b=='foot': return 'foot'+s
    if b.startswith('toe'): return 'toe'+s
    return 'head'
def skeleton(V):
    r=json.load(open(P+'src/json/rigs/default.json')); jt=r['joints']
    def c(n): return V[jt[n]].mean(0)
    H=lambda b:c(b+'____head'); T=lambda b:c(b+'____tail')
    bones=[('hips',None,H('spine05')),('spine1','hips',H('spine04')),('spine2','spine1',H('spine03')),('chest','spine2',H('spine02')),('neck','chest',H('neck01')),('head','neck',H('head'))]
    for s in('.L','.R'):
        fa,wr=H('lowerarm01'+s),H('wrist'+s)
        bones+=[('clav'+s,'chest',H('clavicle'+s)),('uarm'+s,'clav'+s,H('upperarm01'+s)),('fore'+s,'uarm'+s,fa),('twist'+s,'fore'+s,fa*.45+wr*.55),('hand'+s,'fore'+s,wr)]
        for f in range(1,6):
            for k in range(1,4): bones.append((f'f{f}{k}'+s,'hand'+s if k==1 else f'f{f}{k-1}'+s,H(f'finger{f}-{k}'+s)))
        bones+=[('thigh'+s,'hips',H('upperleg01'+s)),('shin'+s,'thigh'+s,H('lowerleg01'+s)),('foot'+s,'shin'+s,H('foot'+s)),('toe'+s,'foot'+s,H('toe3-1'+s))]
    tips={f'f{f}3'+s:T(f'finger{f}-3'+s) for f in range(1,6) for s in('.L','.R')}; tips['head']=T('head'); tips.update({'toe'+s:T('toe3-3'+s) for s in('.L','.R')}); eyes={s:H('eye'+s) for s in('.L','.R')}
    return bones,tips,eyes
def weights(W,J,B,names):
    ix={n:i for i,n in enumerate(names)}; full=np.zeros((len(W),len(names)),np.float32); m=[]
    for n,p,_ in B:
        while n.endswith('____head') or n.endswith('____tail'): n=n[:-8]
        m.append(ix[rigmap(n)])
    m=np.array(m)
    for k in range(4): np.add.at(full,(np.arange(len(W)),m[J[:,k]]),W[:,k])
    s=full.sum(1,keepdims=True); s[s==0]=1; return full/s
if __name__=='__main__':
    V,UV,F,FM,FU,W,J,B,M=shaped(); b,t,e=skeleton(V); body=np.unique(F[FM==0]); print(V[body].min(0),V[body].max(0),len(body))
    for n,p,q in b: print(n,p,np.round(q-[0,V[body].min(0)[1],0],3))
    print(e)
