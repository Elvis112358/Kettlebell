from read import *
from scipy.spatial.transform import Rotation
def rx(a):return Rotation.from_rotvec([a,0,0]).as_matrix()
def ry(a):return Rotation.from_rotvec([0,a,0]).as_matrix()
def unit(a):return a/np.linalg.norm(a)
def rot(x,y):
 a=unit(x);b=unit(y);t=np.cross(a,b)
 return Rotation.from_rotvec(t*(np.arctan2(np.linalg.norm(t),a@b)/(np.linalg.norm(t)+1e-10))).as_matrix()
def basis(u,v):
 z=unit(u);x=unit(np.cross(v,z));return np.stack([x,np.cross(z,x),z],1)
def M(R,p,q):
 t=np.eye(4);t[:3,:3]=R;t[:3,3]=q-R@p;return t
def at(m,p):return m[:3,:3]@p+m[:3,3]
V=np.array
H,K,A=j('upperleg01.L'),j('lowerleg01.L'),j('foot.L')
S,E,W=j('upperarm01.L'),j('lowerarm01.L'),j('wrist.L')
N=j('neck01')
O=H*[0,1,1]
def sample(f):
 a=V([.201,.088,0])
 k=V([.199+.068*f,0,.012+.22*f]);k[1]=a[1]+np.sqrt(np.linalg.norm(A-K)**2-(k[0]-a[0])**2-k[2]**2)
 r=np.sqrt(np.linalg.norm(H-K)**2-(k[0]-H[0])**2);t=.12+1.37*f
 hip=V([H[0],k[1]+r*np.cos(t),k[2]-r*np.sin(t)])
 o=hip*[0,1,1]
 B=rx(.045+.4*f)
 body=M(B,O,o)
 neck=M(rx(.025+.075*f),N,at(body,N))
 # arm target and two segment elbow
 palm=V([.116,.43+.025*f,.19-.012*f]); shoulder=S-O;D=palm-shoulder
 a1,a2=np.linalg.norm(S-E),np.linalg.norm(E-W)
 dist=np.linalg.norm(D);mid=(dist**2+a1*a1-a2*a2)/(2*dist)
 elbow=shoulder+unit(D)*mid+unit(V([.13,-1.,0])-unit(D)@V([.13,-1.,0])*unit(D))*np.sqrt(a1*a1-mid*mid)
 arm=M(B@rot(E-S,elbow-shoulder),S,o+B@shoulder)
 fore=M(B@rot(W-E,palm-elbow),E,o+B@elbow)
 u=j('finger3-1.L')-W;across=j('finger2-1.L')-j('finger5-1.L')
 wristR=B@basis([-.01,.044,.088],[0,1,0])@basis(u,across).T
 wrist=M(wristR,W,o+B@palm)
 grip=V([.086,.473+.025*f,.265-.012*f])
 fingers={}
 for i in range(1,6):
  m=wrist
  center=o+B@(grip+[0,(3.5-i)*.019,0])
  for b in (1,2,3):
   key='finger%d-%d.L'%(i,b);p=j(key);q=j(key,'tail');start=at(m,p)
   if i==1: target=o+B@(V([0,.018+.025*f,-.028-.012*f])+V([[.08,.503,.265],[.05,.495,.289],[.052,.472,.306]][b-1]))
   else:target=center+B@V([[.009,0,.028],[-.017,0,.021],[-.026,0,-.005]][b-1])
   R=rot(m[:3,:3]@(q-p),target-start)@m[:3,:3]
   m=M(R,p,start); fingers[key]=m
 mirror=np.diag([-1,1,1,1])
 transforms={}
 for key in weights:
  name=key.replace('.R','.L')
  m=body
  if name.startswith('upperleg'):m=M(rot(H-K,hip-k)@Rotation.from_rotvec(unit(H-K)*.19).as_matrix(),K,k)
  elif name.startswith('lowerleg'):m=M(rot(K-A,k-a)@Rotation.from_rotvec(unit(K-A)*.21).as_matrix(),A,a)
  elif name.startswith(('foot','toe')):m=M(ry(.235),A,a)
  elif name.startswith('upperarm'):m=arm
  elif name.startswith('lowerarm'):m=fore
  elif name.startswith(('wrist','metacarpal')):m=wrist
  elif name.startswith('finger'):m=fingers[name]
  elif name.startswith(('head','neck','eye','jaw','oculi','oris','special','tongue','temporalis','levator','risorius','orbicularis')):m=neck
  transforms[key]=(mirror@m@mirror if '.R' in key else m).tolist()
 return transforms,[*o,*k,*at(neck,j('head'))]
frames,markers=zip(*[sample(i/8) for i in range(9)])
json.dump(dict(v=v[:n].tolist(),faces=faces,frames=frames,weights=weights,markers=markers),open('rig.json','w'))
