import look
s=look.scene(); s.cycles.samples=16
def vcadd(nm,P_,rough=.55):
    if not P_.p: return
    V,N,U,C,R,Wt,Ff=P_.done(); o=look.add(s,nm,V,Ff,(1,1,1),rough); m=o.data; ca=m.color_attributes.new('c','FLOAT_COLOR','POINT'); ca.data.foreach_set('color',np.concatenate([C,np.ones((len(C),1))],1).astype(np.float32).reshape(-1)); mt=m.materials[0]; nd=mt.node_tree.nodes.new('ShaderNodeVertexColor'); nd.layer_name='c'; mt.node_tree.links.new(nd.outputs[0],mt.node_tree.nodes['Principled BSDF'].inputs['Base Color']); print(nm,len(V),len(Ff))
for nm,P_ in(('suit',A),('head',HD)):
    V,N,U,C,R,Wt,Ff=P_.done(); print(nm,len(V),len(Ff)); look.add(s,nm,V,Ff,(1,1,1),.6,img=OUT+'/diver-color.jpg',UV=U,FU=Ff)
for nm in('VEST','BELT','FEET','HANDS','HAIR','EYE'):
    if nm in globals(): vcadd(nm,globals()[nm],.62 if nm=='HAIR' else .45)
VIEWS={'full':[((0,1,4),(0,.9,0),1.9),((3,1,2.6),(0,.9,0),1.9),((-2,1.2,-3.6),(0,.9,0),1.9)],'top':[((0,1.25,4),(0,1.22,0),.75),((2.6,1.5,2.6),(0,1.22,0),.75),((1.2,1.4,-3.6),(0,1.22,0),.75)],'head':[((.0,1.65,3),(0,1.64,0),.36),((2.,1.75,2.2),(0,1.64,0),.36),((1.8,1.9,-2.6),(0,1.64,0),.36)]}
for k in [a[2:] for a in sys.argv if a[2:] in VIEWS]:
    for i,(f,a,sc) in enumerate(VIEWS[k]): look.shoot(s,OUT+f'/{k}{i}.jpg',f,a,sc,(500,900) if k=='full' else (640,760))
