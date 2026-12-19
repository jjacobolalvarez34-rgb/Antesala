from PIL import Image, ImageDraw
import numpy as np, json
from collections import deque
src=Image.open('zip/nucleo-zavalia/plano.png').convert('RGB'); a=np.array(src.convert('L')).astype(int)
H,W=a.shape
walls=np.load('walls.npy')
EXCL=[(288,274,332,296),(436,346,470,386),(250,450,273,470),(838,384,884,420),(783,333,802,357)]
for x0,y0,x1,y1 in EXCL: walls[y0:y1,x0:x1]=False
# rectángulos (franjas horizontales que se estiran hacia abajo)
rem=walls.copy(); rects=[]
H_,W_=rem.shape
for y in range(H_):
    for x in range(W_):
        if not rem[y,x]: continue
        # opción A: primero a lo ancho; opción B: primero a lo alto. Gana la de más área
        x1=x
        while x1+1<W_ and rem[y,x1+1]: x1+=1
        ya=y
        while ya+1<H_ and rem[ya+1,x:x1+1].all(): ya+=1
        y1=y
        while y1+1<H_ and rem[y1+1,x]: y1+=1
        xb=x
        while xb+1<W_ and rem[y:y1+1,xb+1].all(): xb+=1
        A=(x1-x+1)*(ya-y+1); B=(xb-x+1)*(y1-y+1)
        r=(x,y,x1+1,ya+1) if A>=B else (x,y,xb+1,y1+1)
        rem[r[1]:r[3],r[0]:r[2]]=False
        if (r[2]-r[0])*(r[3]-r[1])>=4: rects.append(r)
# ventanas: borde del área construida que no es pared
white=(a>=235); outside=np.zeros((H,W),bool); q=deque()
for x in range(W):
    for y in (0,H-1): q.append((y,x))
for y in range(H):
    for x in (0,W-1): q.append((y,x))
while q:
    y,x=q.popleft()
    if 0<=y<H and 0<=x<W and white[y,x] and not outside[y,x]:
        outside[y,x]=True; q.extend(((y+1,x),(y-1,x),(y,x+1),(y,x-1)))
inside=~outside
border=inside&(np.roll(outside,1,0)|np.roll(outside,-1,0)|np.roll(outside,1,1)|np.roll(outside,-1,1))
near=walls.copy()
for _ in range(3):
    n=near.copy(); n[1:,:]|=near[:-1,:]; n[:-1,:]|=near[1:,:]; n[:,1:]|=near[:,:-1]; n[:,:-1]|=near[:,1:]; near=n
win=border&~near
win[:132,:]=False; win[512:,:]=False; win[:,:46]=False; win[:,905:]=False
seen=np.zeros_like(win); segs=[]
for y in range(H):
    for x in range(W):
        if win[y,x] and not seen[y,x]:
            q=deque([(y,x)]); seen[y,x]=True; px=[]
            while q:
                cy,cx=q.popleft(); px.append((cy,cx))
                for dy in (-1,0,1):
                    for dx in (-1,0,1):
                        ny,nx=cy+dy,cx+dx
                        if 0<=ny<H and 0<=nx<W and win[ny,nx] and not seen[ny,nx]: seen[ny,nx]=True; q.append((ny,nx))
            ys=[p[0] for p in px]; xs=[p[1] for p in px]
            w=max(xs)-min(xs)+1; h=max(ys)-min(ys)+1
            if max(w,h)>=12: segs.append((min(xs),min(ys),max(xs)+1,max(ys)+1))
print('rects',len(rects),'ventanas',segs)
json.dump({'rects':rects,'win':segs},open('geo_px.json','w'))
img=src.copy(); d=ImageDraw.Draw(img,'RGBA')
for r in rects: d.rectangle([r[0],r[1],r[2]-1,r[3]-1],fill=(230,40,40,150))
for s in segs: d.rectangle(list(s),outline=(20,120,255,255),width=2)
img.resize((1920,1280),Image.NEAREST).save('walls3.png')
