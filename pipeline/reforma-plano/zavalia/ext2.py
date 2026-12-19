from PIL import Image, ImageDraw
import numpy as np, json
from collections import deque
src=Image.open('zip/nucleo-zavalia/plano.png').convert('L'); a=np.array(src).astype(int)
H,W=a.shape
m=(a<200); m[:130,:]=False; m[515:,:]=False; m[:, :44]=False; m[:, 905:]=False
def erode(m):
    r=m.copy(); r[1:,:]&=m[:-1,:]; r[:-1,:]&=m[1:,:]; r[:,1:]&=m[:,:-1]; r[:,:-1]&=m[:,1:]; return r
def dilate(m):
    r=m.copy(); r[1:,:]|=m[:-1,:]; r[:-1,:]|=m[1:,:]; r[:,1:]|=m[:,:-1]; r[:,:-1]|=m[:,1:]; return r
o=dilate(erode(m)); o=(o|dilate(o))&m
# componentes conexas
lab=np.zeros((H,W),int); comps=[]
for y in range(H):
    for x in range(W):
        if o[y,x] and not lab[y,x]:
            n=len(comps)+1; q=deque([(y,x)]); lab[y,x]=n; px=[]
            while q:
                cy,cx=q.popleft(); px.append((cy,cx))
                for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
                    ny,nx=cy+dy,cx+dx
                    if 0<=ny<H and 0<=nx<W and o[ny,nx] and not lab[ny,nx]:
                        lab[ny,nx]=n; q.append((ny,nx))
            ys=[p[0] for p in px]; xs=[p[1] for p in px]
            comps.append(dict(n=n,area=len(px),bb=(min(xs),min(ys),max(xs)+1,max(ys)+1)))
for c in sorted(comps,key=lambda c:-c['area']):
    if c['area']>=60: print(c)
np.save('lab.npy',lab); json.dump(comps,open('comps.json','w'))
