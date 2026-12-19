import numpy as np,json
from glob import glob
f=open('base.obj').readlines()
v=np.array([l.split()[1:] for l in f if l.startswith('v ')],float)
for a in ['caucasian-male-young.target','universal-male-young-maxmuscle-averageweight.target']:
 t=np.loadtxt(a);v[t[:,0].astype(int)]+=t[:,1:]* (1.13 if 'maxmuscle' in a else 1)
v/=10
sk=json.load(open('default.mhskel'));weights=json.load(open('default_weights.mhw'))['weights']
def j(k,e='head'):return v[sk['joints'][sk['bones'][k][e]]].mean(0)
body=f[f.index('g body\n')+1:f.index('g helper-tights\n')]
faces=[[int(w.split('/')[0])-1 for w in l.split()[1:]] for l in body if l.startswith('f ')]
n=max(map(max,faces))+1
v-=np.array([0,v[:n,1].min(),j('foot.L')[2]])
