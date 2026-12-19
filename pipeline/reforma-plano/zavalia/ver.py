# dibuja el JSON (cm → px) encima del plano, como la página de debug
from PIL import Image, ImageDraw; import json
p=json.load(open('../../../content/reformas/zavalia/plano.json',encoding='utf-8')); I=p['imagen']
px=lambda x: x/100*I['pxPorMetroX']+I['x0']; py=lambda y: y/100*I['pxPorMetroY']+I['y0']
S=2
img=Image.open('zip/nucleo-zavalia/plano.png').convert('RGB').resize((960*S,640*S)); d=ImageDraw.Draw(img,'RGBA')
for a in p['ambientes']:
    d.polygon([(px(x)*S,py(y)*S) for x,y in a['puntos']],fill=(210,184,140,70),outline=(150,100,20,255))
for w in p['paredes']:
    d.rectangle([px(w['x'])*S,py(w['y'])*S,px(w['x']+w['w'])*S-1,py(w['y']+w['h'])*S-1],fill=(30,60,200,120) if 'alto' not in w else (0,170,90,150))
for v in p['ventanas']: d.line([px(v['a'][0])*S,py(v['a'][1])*S,px(v['b'][0])*S,py(v['b'][1])*S],fill=(0,200,255,255),width=5)
for m in p['mamparas']: d.line([px(m['a'][0])*S,py(m['a'][1])*S,px(m['b'][0])*S,py(m['b'][1])*S],fill=(0,0,0,255),width=7)
img.save('debug.png')
