"""Deja una maqueta exportada sin las imágenes grandes del suelo: Blender las reemplaza por materiales de verdad
(lugar_acabados.py), así que solo pesan en el repositorio.  python aligerar_glb.py entrada.glb salida.glb [KB máximos]"""
import json
import struct
import sys

ent, sal = sys.argv[1:3]
tope = int(sys.argv[3]) * 1024 if len(sys.argv) > 3 else 600 * 1024
b = open(ent, 'rb').read()
n = struct.unpack('<I', b[12:16])[0]
g = json.loads(b[20:20 + n])
bin_ = b[20 + n + 8:]
bv = g['bufferViews']
fuera = {i for i, im in enumerate(g.get('images', [])) if bv[im['bufferView']]['byteLength'] > tope}
# 1 × 1 píxel en lugar de cada imagen grande: el archivo sigue siendo válido y nada cambia de número
PUNTO = bytes.fromhex('89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c49444154789c63e8e8e8000003340199c1acc0b10000000049454e44ae426082')
cambia = {g['images'][i]['bufferView'] for i in fuera}
sale = bytearray()
for i, v in enumerate(bv):
    o = v.get('byteOffset', 0)
    d = PUNTO if i in cambia else bin_[o:o + v['byteLength']]
    sale += b'\0' * (-len(sale) % 4)
    v['byteOffset'], v['byteLength'] = len(sale), len(d)
    sale += d
sale += b'\0' * (-len(sale) % 4)
g['buffers'][0]['byteLength'] = len(sale)
j = json.dumps(g, separators=(',', ':')).encode()
j += b' ' * (-len(j) % 4)
with open(sal, 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(sale)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(sale), b'BIN\0') + sale)
print(f'{len(fuera)} imágenes fuera · {len(b) // 1024} KB a {(28 + len(j) + len(sale)) // 1024} KB')
