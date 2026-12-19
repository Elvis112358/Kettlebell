"""Build the remaining training clips against the same rest mesh as the squat."""
from make import *
import gzip,base64,subprocess,sys
from pathlib import Path
from scipy.sparse import coo_matrix
root=Path(__file__).parent
def rz(a):return Rotation.from_rotvec([0,0,a]).as_matrix()
D=np.diag([-1.,1.,1.]);mir=np.diag([-1.,1.,1.,1.])
L1,L2=np.linalg.norm(K-A),np.linalg.norm(H-K)
l1,l2=np.linalg.norm(S-E),np.linalg.norm(E-W)
rest=sample(0)[0]
ref=M(rx(.045),V([0,0,0]),V(json.load(open('rig.json'))['markers'][0][:3]))
hand={key:np.linalg.inv(ref)@m for key,m in rest.items() if key.endswith('.L') and key.startswith(('finger','metacarpal','wrist'))}
def elbow(s,w,hint):
 d=w-s;u=unit(d);t=np.linalg.norm(d)
 m=(l1*l1-l2*l2+t*t)/(2*t)
 return s+m*u+unit(hint-u*(hint@u))*np.sqrt(max(0,l1*l1-m*m))
def calc(i,f):
 walk=i in [3,12,17];push=i>=14 and i<=16
 rows=i in [2,10,11]
 side=i in [3,4,11,13]
 sweep=np.sin(2*np.pi*f) if walk else 0
 width={8:.305,5:.235,3:.118,12:.118,17:.11}.get(i,.175)
 bend,fold,lean=.035,.10,.045
 if i in [1,8,9,5] or rows:
  q=1 if rows else f
  bend+=q*(.09 if i==9 or rows else .23 if i==5 else .38)
  fold+=q*(.62 if i==9 or rows else .89 if i==5 else 1.15)
  lean+=q*(.94 if rows or i==9 else .99 if i==5 else 1.035)
 if i==6:bend+=.49*f;fold+=1.36*f;lean+=.4*f
 if push:lean={14:.17+.235*f,15:.74+.203*f,16:1.01+.305*f}[i]
 shin=V([width,.088,0])
 k=shin+V([.034*bend,L1*np.cos(bend),L1*np.sin(bend)])
 o=V([0,k[1]+np.sqrt(L2**2-(k[0]-H[0])**2)*np.cos(fold),k[2]-L2*np.sin(fold)])
 if push:
  if i==16:k=V([.124,.062,0])
  else:k=V([.13,.086,0])+rx(lean)@V([0,L1,0])
  o=k*[0,1,1]+rx(lean)@V([0,L2,0])
 B=rx(lean);neckR=lean*(.96 if push else .75)
 body=M(B,O,o);neck=M(rx(neckR),N,at(body,N))
 sh=at(body,S);head=at(neck,j('head'))
 trans={};info=[*o,*head,neckR,lean]
 bell=V([0.,0.,0.]);br=0;by=0
 for s in [1,-1]:
  leg=k.copy();foot=shin.copy();footPitch=0;turn=.12 if i!=8 else .32
  if walk:
   up=max(0,sweep*s);alpha=.085+up*(.58 if i!=17 else .4)
   leg=o+V([width,-L2*np.cos(alpha),L2*np.sin(alpha)])
   foot=leg+rx(.04+.30*up)@V([0,-L1,0]);foot[1]=max(.088,foot[1])
   footPitch=up*.17;turn=.04
  if push:
   turn=0;footPitch=lean if i!=14 else .05
   if i==16:foot=leg+V([0,.08,-.426]);footPitch=1.52
   else:foot=V([.13,.10,0]);footPitch=0 if i==14 else .38
  hip=o+V([H[0],0,0])
  # Hands holding the two horns, the centre of a handle or a flat support.
  hint=V([.44,-1.,-.45]);palm=None;openhand=False
  gripR=V([[0,-1,0],[0,0,-1],[1,0,0]])
  target=None
  if push:
   palm=V([{14:.22,15:.235,16:.23}[i],{14:1.34,15:.766,16:.048}[i],{14:.76,15:1.29,16:.94}[i]])
   hint=V([.51,-.95,-.98]);openhand=True
  elif i==6:
   palm=sh+V([-.066,-.066,.49]);openhand=True
  elif i==12:
   target=o+B@V([.086,.473,.265]);gripR=B;bell=o+B@V([0,.473,.26])+V([0,-.116,0])
  elif i in [3,13] and s==1:
   target=sh+V([.128,-.564,.018]);gripR=ry(1.57)@gripR
   bell=target+V([0,-.178,0]);by=1.57
  elif i==4 and s==1:
   target=sh+V([-.042+.060*f,.065+.49*f,.166-.158*f])
   gripR=ry(1.57)@rx(np.pi)@gripR;bell=target+V([.092,-.152,0]);by=1.57
   hint=V([.7,-1,.35])
  elif i==17 or side and s==-1:
   if i==11:
    palm=V([.228,.726,.39]);openhand=True
   else:
    palm=sh+V([.057,-.475,.048+.146*sweep*s]);openhand=True
  elif rows:
   target=sh+V([-.133 if i!=11 else .016,-.555+.259*f,.076-.104*f])
   bell=target+V([0,-.178,0]);bell[0]=0 if i!=11 else target[0]
   hint=V([.22,.4,-1])
   if i==11:by=1.57;gripR=ry(1.57)@gripR
  elif i==5:
   theta=1.49*(1-f)-.48*f
   target=sh+V([-.134,-.542*np.cos(theta),.542*np.sin(theta)])
   br=-theta;bell=target+rx(br)@V([0,-.178,0]);bell[0]=0
   gripR=rx(br)@gripR
  else:
   target=sh+V([-.134,-.535,.130-.138*f])
   bell=target+V([0,-.178,0]);bell[0]=0
  if openhand:
   direction=V([0,1.,0]) if i==14 else V([0,0,1.]) if push or i in [6,11] else V([0,-1,.17])
   across=V([-.99,0,.04]) if push or i in [11,6] else V([0,.12,1.])
   R=basis(direction,across)@basis(j('finger3-1.L')-W,j('finger2-1.L')-j('finger5-1.L')).T
   handM=M(R,W,palm)
  else:
   h=M(gripR,V([.086,.473,.265]),target)
   handM=h@hand['wrist.L'];palm=at(handM,W)
  e=elbow(sh,palm,hint)
  upper=M(rot(E-S,e-sh),S,sh);fore=M(rot(W-E,palm-e),E,e)
  info.extend([*list(leg*[s,1,1]),*list(foot*[s,1,1]),footPitch,s*turn,*list(e*[s,1,1]),*list(palm*[s,1,1])])
  for key in weights:
   if key.endswith('.R')!=(s==-1):continue
   name=key.replace('.R','.L')
   m=body
   if name.startswith('upperleg'):m=M(rot(H-K,hip-leg),K,leg)
   elif name.startswith('lowerleg'):m=M(rot(K-A,leg-foot),A,foot)
   elif name.startswith(('foot','toe')):m=M(rx(footPitch)@ry(turn),A,foot)
   elif name.startswith('upperarm'):m=upper
   elif name.startswith('lowerarm'):m=fore
   elif name in hand:m=handM if openhand else h@hand[name]
   elif name.startswith(('head','neck','eye','jaw','oculi','oris','special','tongue','temporalis','levator','risorius','orbicularis')):m=neck
   trans[key]=(mir@m@mir if s==-1 else m).tolist()
 return trans,info+[*bell,br,by]
clips={};allframes=[]
for i in [1,2,3,4,5,6,8,9,11,12,13,14,15,16,17]:
 times=np.linspace(0,1,13 if i in [3,12,17] else 3 if i==13 else 7)
 t,markers=zip(*(calc(i,f) for f in times))
 clips[i]=(len(allframes),np.round(markers,5).tolist());allframes.extend(t)
json.dump(dict(v=v[:n].tolist(),faces=faces,frames=allframes,weights=weights),open('rig.json','w'))
subprocess.run(['blender','-b','-t','3','--python-exit-code','1','-P',root/'bake.py'],check=True)
frames=np.load('posed.npy')
src=json.load(open('athlete.json'));data=gzip.decompress(base64.b64decode(src['data']))
N,half,nfaces=map(int,np.frombuffer(data[:6],'<u2'));mapping=np.frombuffer(data[6:6+2*N],'<u2')
ids=np.where(v[:n,0]>=-1e-6)[0]
F=np.array(faces);adj=coo_matrix((np.ones(F.size),(F.flatten(),np.roll(F,1,axis=1).flatten())),shape=(n,n)).tocsr()
adj=adj.multiply(1/np.maximum(1,adj.sum(axis=1)).A).tocsr()
x,y,z=v[:n].T;mask=(y>.75)&(y<1.02)&(abs(x)<.12)&(z>0)
for i,(start,markers) in clips.items():
 poses=frames[start:start+len(markers)]
 for frame in poses:
  for _ in range(12):frame[mask]=(adj@frame)[mask]
 sym=i not in [3,4,11,12,13,17]
 q=np.rint((poses[:,ids,:] if sym else poses)*8000).astype('<i2')
 q[2:]=np.diff(q,n=2,axis=0);q[1]-=q[0]
 raw=b''.join(a.flatten().view('u1').reshape(-1,2).T.tobytes() for a in q)
 json.dump(dict(sym=sym,markers=markers,data=base64.b64encode(gzip.compress(raw,mtime=0)).decode()),open('move%d.json'%i,'w'))
