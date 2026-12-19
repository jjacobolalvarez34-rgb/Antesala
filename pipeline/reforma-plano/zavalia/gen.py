import json
g=json.load(open('geo_px.json'))
X0,SX,Y0,SY=49.1,34.06,139.0,32.66
cx=lambda p: round((p-X0)/SX*100,1)
cy=lambda p: round((p-Y0)/SY*100,1)
rects=[tuple(r) for r in g['rects']]
# fusionar rectángulos vecinos con el mismo lado
def merge(rs):
    ch=True
    rs=list(rs)
    while ch:
        ch=False; s=set(rs)
        for r in list(rs):
            if r not in s: continue
            for q in list(s):
                if q==r: continue
                if r[0]==q[0] and r[2]==q[2] and (r[3]==q[1] or q[3]==r[1]):
                    n=(r[0],min(r[1],q[1]),r[2],max(r[3],q[3]))
                elif r[1]==q[1] and r[3]==q[3] and (r[2]==q[0] or q[2]==r[0]):
                    n=(min(r[0],q[0]),r[1],max(r[2],q[2]),r[3])
                else: continue
                s.discard(r); s.discard(q); s.add(n); ch=True; break
            if ch: break
        rs=list(s)
    return rs
rects=merge(rects)
# mamparas: el tramo de pared entre el comedor y el comedor diario (Núcleo: la pared con puerta ahora son mamparas)
MAMP=(426,262,630,279)  # px, el largo se estima con las fotos (hasta la columna)
def inter(r,b): return not (r[2]<=b[0] or r[0]>=b[2] or r[3]<=b[1] or r[1]>=b[3])
out=[]
for r in rects:
    if inter(r,MAMP) and r[1]>=262 and r[3]<=280:
        # recorta lo que cae dentro del tramo de mamparas
        if r[0]<MAMP[0]: out.append((r[0],r[1],MAMP[0],r[3]))
        if r[2]>MAMP[2]: out.append((MAMP[2],r[1],r[2],r[3]))
        continue
    out.append(r)
rects=out
# balcón: lo que rodea al balcón es baranda (baja)
BAL=(46,130,118,258)
walls=[]
for r in rects:
    if (r[2]-r[0])*(r[3]-r[1])<6 or min(r[2]-r[0],r[3]-r[1])<2: continue  # bordes de 1 px (antialias)
    low = r[0]>=BAL[0] and r[2]<=BAL[2] and r[1]>=BAL[1] and r[3]<=BAL[3]
    if not low and inter(r,BAL) and r[0]<BAL[2] and r[2]>BAL[2] and r[3]<=145:
        walls.append(dict(x=cx(r[0]),y=cy(r[1]),w=round((BAL[2]-r[0])/SX*100,1),h=round((r[3]-r[1])/SY*100,1),alto=110))
        r=(BAL[2],r[1],r[2],r[3])
    w=dict(x=cx(r[0]),y=cy(r[1]),w=round((r[2]-r[0])/SX*100,1),h=round((r[3]-r[1])/SY*100,1))
    if low: w['alto']=110
    walls.append(w)
# ventanas (segmentos en px → cm)
NOWIN=[(701,420,717,425),(232,508,246,512)]
win=[tuple(s) for s in g['win'] if tuple(s) not in NOWIN]
win.append((117,150,119,226))  # ventanal living ↔ balcón (no sale solo: el balcón cuenta como interior)
ventanas=[]
for s in win:
    if s[2]-s[0]>=s[3]-s[1]:
        y=(s[1]+s[3])/2; ventanas.append(dict(a=[cx(s[0]),cy(y)],b=[cx(s[2]),cy(y)]))
    else:
        x=(s[0]+s[2])/2; ventanas.append(dict(a=[cx(x),cy(s[1])],b=[cx(x),cy(s[3])]))
ventanas[-1]['piso']=True  # puerta ventana al balcón: de piso a techo
# ambientes: polígonos en px, nombre y medidas tal como están en el plano
AMB=[
 ('balcon','Balcón','3,40 x 1,90',[(56,143),(117,143),(117,252),(56,252)]),
 ('living','Living','9,10 x 4,10',[(120,143),(422,143),(422,270),(120,270)]),
 ('comedor','Comedor','7,65 x 4,10',[(426,143),(682,143),(682,270),(426,270)]),
 ('recepcion','Recepción','3,80 x 2,20',[(345,270),(422,270),(422,302),(415,302),(415,385),(345,385)]),
 ('ingreso','Ingreso','2,10 x 1,25',[(415,345),(488,345),(488,385),(415,385)]),
 ('comedor-diario','Comedor diario','7,70 x 1,90',[(426,279),(684,279),(684,337),(478,337),(478,302),(426,302)]),
 ('cocina','Cocina','3,60 x 4,60',[(684,305),(803,305),(803,422),(649,422),(649,337),(684,337)]),
 ('lavadero','Lavadero','2,55 x 2,25',[(810,307),(895,307),(895,377),(810,377)]),
 ('bano-servicio','Baño de servicio','1,45 x 1,35',[(837,381),(886,381),(886,420),(837,420)]),
 ('dormitorio-servicio','Dormitorio de servicio','2,55 x 2,25',[(811,429),(893,429),(893,497),(811,497)]),
 ('dormitorio-principal','Dormitorio principal','4,25 x 3,50',[(72,272),(215,272),(215,383),(72,383)]),
 ('vestidor','Vestidor','3,35 x 1,85',[(220,272),(284,272),(284,330),(272,330),(272,383),(220,383)]),
 ('bano-suite','Baño suite','2,50 x 1,70',[(286,274),(343,274),(343,352),(286,352)]),
 ('hall','Hall de distribución','4,55 x 1,80',[(160,386),(272,386),(272,354),(345,354),(345,415),(160,415)]),
 ('paso-servicio','','',[(811,380),(836,380),(836,427),(811,427)]),
 ('dormitorio-2','Dormitorio','3,45 x 3,40',[(72,389),(186,389),(186,497),(72,497)]),
 ('bano','Baño','2,40 x 1,95',[(210,418),(276,418),(276,496),(210,496)]),
 ('dormitorio-3','Dormitorio','3,90 x 3,45',[(347,389),(472,389),(472,497),(347,497)]),
]
ambientes=[dict(id=i,nombre=n,medidas=m,puntos=[[cx(x),cy(y)] for x,y in p]) for i,n,m,p in AMB]
for a in ambientes:
    if not a['nombre']: del a['nombre']; del a['medidas']  # solo piso: el plano no le pone nombre
mamparas=[dict(a=[cx(MAMP[0]),cy(270.5)],b=[cx(MAMP[2]),cy(270.5)],estimado=True)]
plano=dict(
  nota='Sale de plano.png (pipeline: .tmp/trabajo/zavalia/gen.py). Centímetros; medidas aproximadas, como dice el plano.',
  imagen=dict(src='plano.png',ancho=960,alto=640,x0=X0,y0=Y0,pxPorMetroX=SX,pxPorMetroY=SY),
  paredes=walls, ventanas=ventanas, mamparas=mamparas, ambientes=ambientes)
json.dump(plano,open('../../../content/reformas/zavalia/plano.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print(len(walls),'paredes',len(ventanas),'ventanas')
