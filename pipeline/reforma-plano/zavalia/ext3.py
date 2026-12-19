from PIL import Image, ImageDraw
import numpy as np, json
from collections import deque
src=Image.open('zip/nucleo-zavalia/plano.png').convert('RGB'); a=np.array(src.convert('L')).astype(int)
H,W=a.shape
lab=np.load('lab.npy'); comps=json.load(open('comps.json'))
keep=set(c['n'] for c in comps if c['area']>=400 and c['n']!=67)|{79}
walls=np.isin(lab,list(keep))
small=[c for c in comps if c['n'] not in keep and c['area']>=15]
img=src.copy(); d=ImageDraw.Draw(img,'RGBA')
ys,xs=np.nonzero(walls)
for y,x in zip(ys,xs): d.point((x,y),fill=(230,40,40,170))
for c in small:
    b=c['bb']; d.rectangle([b[0],b[1],b[2],b[3]],outline=(40,80,230,255))
img.resize((1920,1280),Image.NEAREST).save('walls2.png')
np.save('walls.npy',walls)
print('descartados', [(c['n'],c['area'],c['bb']) for c in small if c['area']>=30])
