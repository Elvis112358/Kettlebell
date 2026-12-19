from read import *
from scipy.spatial import cKDTree
import gzip,base64
p=np.load('posed.npy')
x,y,z=v[:n].T;x=abs(x)
# Fitted shorts and training vest
arm=np.zeros(n)
for k,pairs in weights.items():
 if k.startswith(('upperarm','lowerarm','finger','wrist','metacarpal')):
  for i,w in pairs:
   if i<n:arm[i]+=w
cloth=(y<1.486)&(y>1.013)&(x<.169-np.maximum(0,y-1.30)*.145)&(arm<.53)&((y<1.408)|(x>.066*np.sqrt(np.maximum(0,1-((y-1.483)/.075)**2)))|(z<0))
short=(y<=1.013)&(y>.673)
# smooth fitted fabric across pelvis
F=np.array(faces)
from scipy.sparse import coo_matrix
adj=coo_matrix((np.ones(F.size),(F.flatten(),np.roll(F,1,axis=1).flatten())),shape=(n,n)).tocsr()
adj=adj.multiply(1/np.maximum(1,adj.sum(axis=1)).A).tocsr()
for k,frame in enumerate(p):
 a=frame.copy();mask=short&(y>.75)&(x<.12)&(z>0)
 for _ in range(16):a[mask]=(adj@a)[mask]
 frame[mask]=a[mask]
 for zone,strength in [((arm>.65)&(x<.454),1.21),((y>.2)&(y<.86),1.08)]:
  a=frame.copy()
  for _ in range(11):a=adj@a
  frame[zone]+=(frame[zone]-a[zone])*(strength-1)*2
 
def colors(mode):
 c=np.zeros((n,3),np.uint8)
 def fill(sel,h):c[sel]=list(bytes.fromhex(h))
 fill(...,'c48b6a' if mode==0 else '8b9096')
 fill((y<.117),'252831')
 fill((y<.036),'d1cec3')
 if mode==0:
  fill((y>1.534)&(y<1.581+.65*x)&(z>.045)&(x<.065),'815842')
  fill((y>1.535)&(y<1.56+.7*x)&(z>.048)&(x<.065),'573d31')
  fill((y>1.562)&(y<1.58)&(z>.133)&(x<.029),'965c4b')
  
  fill((y>1.613)&(z<.025)&(x<.077),'33251e')
 return c
ids=np.where(v[:n,0]>=-1e-6)[0];tree=cKDTree(v[ids]);distance,idx=tree.query(v[:n]*np.where(v[:n,0:1]<0,[-1,1,1],[1,1,1]));print(distance.max(),len(ids))
buf=[np.array([n,len(ids),len(F)],'<u2').tobytes(),(idx+32768*(v[:n,0]<0)).astype('<u2').tobytes(),F.astype('<u2').tobytes()]
for mode in [0,1,2]:buf.append(colors(mode)[ids].tobytes())
vest=np.minimum.reduce([1.489-y,y-1.008,.145-x+.035*np.clip((1.4-y)/.13,0,1),(.51-arm)*.2,np.sqrt((1.502-y)**2+(x*.98)**2)-.073+np.clip(-z,0,.06)*.5])
pants=np.minimum.reduce([y-.69,1.021-y])
quad=np.minimum.reduce([.09*(1-((y-.735)/.186)**2-((x-.137)/.103)**2),z-.009+.38*(x-.13), x-.055])
glute=np.minimum.reduce([.09*(1-((y-.908)/.114)**2-((x-.088)/.097)**2),-z-.033,x-.012])
core=np.minimum.reduce([y-1.057,1.267-y,z+.032,(.075-arm)*.32])
lats=np.minimum.reduce([.09*(1-((y-1.33)/.126)**2-((x-.092)/.084)**2),-z-.056,x-.019])
zones=np.stack([vest,pants,np.maximum(quad,glute),np.maximum(core,lats)],1)
buf.append(np.clip(np.rint(128+1000*zones[ids]),0,255).astype('u1').tobytes())
q=np.rint(p[:,ids,:]*16000).astype('<i2')
q[2:]=np.diff(q,n=2,axis=0)
q[1]-=q[0]
for frame in q:
 buf.append(frame.flatten().view('u1').reshape(-1,2).T.tobytes())
data=gzip.compress(b''.join(buf),mtime=0)
print(len(data))
json.dump(dict(markers=json.load(open('rig.json'))['markers'],data=base64.b64encode(data).decode()),open('athlete.json','w'))
