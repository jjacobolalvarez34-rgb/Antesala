/**
 * El pasillo de recuerdos (portada nueva, D-123): un espacio de luz en three.js.
 * - un vacío azul noche con un piso que refleja como agua, dos rieles de luz champán y, arriba,
 *   la rendija del logo como una línea de luz que lleva al fondo;
 * - polvo iluminado que flota;
 * - cada lugar es un recuerdo: la foto de su demo partida en fragmentos que flotan dispersos y se
 *   arman cuando uno llega (uProgress 0 → 1), dentro de un marco de luz;
 * - al fondo, la rendija se abre en una pared de luz.
 * La coreografía (cámara, recuerdos, final) la escribe la línea de tiempo de Portada.tsx con `update`;
 * las coordenadas son las mismas de la maqueta CSS (y crece hacia abajo allá, aquí hacia arriba).
 * Este módulo se carga aparte (import dinámico) y solo si hay WebGL y no es el modo ligero.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

export type Camara = { x: number; y: number; z: number; yaw: number };
export type Escena3D = {
  /** video: t = segundo del video del pasillo; s = cuánto se ha roto en paneles (0 entero, 1 roto) */
  update: (cam: Camara, recuerdos: number[], fin: number, video?: { t: number; s: number }) => void;
  resize: (persp: number) => void;
  dispose: () => void;
};
export type Opciones = {
  fotos: string[];
  puertas: { z: number; side: number }[];
  HW: number;
  /** centro del recuerdo, en y de la maqueta (hacia abajo) */
  DY: number;
  /** alto del pasillo en la maqueta: el piso va en +H/2 */
  H: number;
  ZSTART: number;
  ZEND: number;
  mem: { w: number; h: number };
  movil: boolean;
  /** el video del pasillo (todos los cuadros clave, para moverlo con el scroll) */
  video?: string;
};

const CHAMP = new THREE.Color(1.9, 1.55, 1.05); // > 1: brilla con el bloom
const NOCHE = new THREE.Color('#05070d');

/**
 * Paneles (como las transiciones del Animus de Assassin's Creed): la imagen se parte en una
 * cuadrícula de paneles cuadrados que se separan en profundidad, se inclinan un poco y quedan unidos
 * por una red de líneas de luz. uProgress 1 = la imagen armada; 0 = los paneles sueltos.
 */
const MOVER = /* glsl */ `
  attribute vec3 aCenter;
  attribute vec3 aScatter;
  attribute float aDelay;
  attribute vec2 aSpin;
  uniform float uProgress;
  uniform float uTime;
  uniform float uDrift;
  varying float vT;
  vec3 mover(vec3 local) {
    float t = clamp((uProgress - aDelay) / 0.55, 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);
    vT = t;
    float k = 1.0 - t;
    float ax = aSpin.x * k;
    float ay = aSpin.y * k;
    local.yz = mat2(cos(ax), -sin(ax), sin(ax), cos(ax)) * local.yz;
    local.xz = mat2(cos(ay), -sin(ay), sin(ay), cos(ay)) * local.xz;
    local *= mix(0.84, 1.0, t);
    vec3 drift = vec3(sin(uTime * 0.6 + aDelay * 40.0), cos(uTime * 0.5 + aSpin.x * 30.0), sin(uTime * 0.4 + aSpin.y * 17.0)) * uDrift * k;
    return aCenter + local + (aScatter + drift) * k;
  }
`;
const VERT = /* glsl */ `
  ${MOVER}
  attribute vec2 aLocal;
  uniform vec4 uCrop;
  varying vec2 vUv;
  varying vec2 vLocal;
  void main() {
    vec3 p = mover(position - aCenter);
    vUv = uCrop.xy + uv * uCrop.zw;
    vLocal = aLocal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uReady;
  uniform float uGain;
  uniform float uMinA;
  varying vec2 vUv;
  varying vec2 vLocal;
  varying float vT;
  void main() {
    float k = 1.0 - vT;
    vec3 c = texture2D(uMap, vUv).rgb * uReady * uGain * mix(0.4, 1.0, vT);
    // el borde de cada panel se enciende mientras está suelto
    float b = min(min(vLocal.x, 1.0 - vLocal.x), min(vLocal.y, 1.0 - vLocal.y));
    float borde = 1.0 - smoothstep(0.0, 0.07, b);
    c += vec3(1.0, 0.86, 0.62) * (borde * 0.9 + 0.1) * k;
    gl_FragColor = vec4(c, mix(uMinA, 1.0, vT));
  }
`;
const LINEA_VERT = /* glsl */ `
  ${MOVER}
  void main() {
    vec3 p = mover(vec3(0.0));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const LINEA_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uLineA;
  varying float vT;
  void main() { gl_FragColor = vec4(uColor, (1.0 - vT) * uLineA); }
`;

type Tipo = 'recuerdo' | 'pantalla';

/**
 * La cuadrícula de paneles y su red de líneas (una llamada de dibujo cada una).
 * recuerdo: los paneles sueltos flotan fuera del pasillo, detrás de la pared (z < 0), y llegan de
 * la orilla al centro. pantalla: el cuadro del video se rompe del centro hacia afuera y los paneles
 * se abren en profundidad (prof = cuánto).
 */
function paneles(w: number, h: number, cols: number, rows: number, tipo: Tipo, prof: number) {
  const n = cols * rows;
  const tw = w / cols;
  const th = h / rows;
  const C = new Float32Array(n * 3);
  const S = new Float32Array(n * 3);
  const Dl = new Float32Array(n);
  const Sp = new Float32Array(n * 2);
  const rnd = Math.random;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const cx = -w / 2 + (c + 0.5) * tw;
      const cy = -h / 2 + (r + 0.5) * th;
      const dist = Math.hypot((c + 0.5) / cols - 0.5, (r + 0.5) / rows - 0.5);
      C.set([cx, cy, 0], i * 3);
      if (tipo === 'recuerdo') {
        const e = 0.5 + rnd() * 1.3;
        S.set([cx * e + (rnd() - 0.5) * tw * 2, cy * e + (rnd() - 0.5) * th * 2, -(150 + rnd() * prof)], i * 3);
        Dl[i] = Math.min(0.45, dist * 0.55 + rnd() * 0.12);
      } else {
        const e = 0.4 + rnd() * 1.4;
        S.set([cx * e + (rnd() - 0.5) * tw * 2, cy * e + (rnd() - 0.5) * th * 2, (rnd() - 0.6) * prof], i * 3);
        Dl[i] = Math.min(0.45, Math.max(0, (0.72 - dist) * 0.55 + rnd() * 0.14));
      }
      Sp.set([(rnd() - 0.5) * 1.8, (rnd() - 0.5) * 1.8], i * 2);
    }
  }
  const conAtributos = (g: THREE.BufferGeometry, idx: number[]) => {
    const m = idx.length;
    const a3 = (src: Float32Array) => {
      const out = new Float32Array(m * 3);
      idx.forEach((t, k) => out.set(src.subarray(t * 3, t * 3 + 3), k * 3));
      return out;
    };
    const sp = new Float32Array(m * 2);
    const dl = new Float32Array(m);
    idx.forEach((t, k) => {
      sp.set(Sp.subarray(t * 2, t * 2 + 2), k * 2);
      dl[k] = Dl[t]!;
    });
    g.setAttribute('aCenter', new THREE.BufferAttribute(a3(C), 3));
    g.setAttribute('aScatter', new THREE.BufferAttribute(a3(S), 3));
    g.setAttribute('aDelay', new THREE.BufferAttribute(dl, 1));
    g.setAttribute('aSpin', new THREE.BufferAttribute(sp, 2));
    return g;
  };

  // los paneles
  const idx: number[] = [];
  const pos: number[] = [];
  const uv: number[] = [];
  const loc: number[] = [];
  const esquinas = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 0],
    [1, 1],
    [0, 1],
  ] as const;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      for (const [lx, ly] of esquinas) {
        idx.push(r * cols + c);
        pos.push(-w / 2 + (c + lx) * tw, -h / 2 + (r + ly) * th, 0);
        uv.push((c + lx) / cols, (r + ly) / rows);
        loc.push(lx, ly);
      }
    }
  }
  const panel = new THREE.BufferGeometry();
  panel.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  panel.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  panel.setAttribute('aLocal', new THREE.Float32BufferAttribute(loc, 2));
  conAtributos(panel, idx);

  // la red: cada panel con su vecino de la derecha y el de abajo, y a veces en diagonal (triángulos)
  const li: number[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (c + 1 < cols) li.push(i, i + 1);
      if (r + 1 < rows) li.push(i, i + cols);
      if (r + 1 < rows && rnd() < 0.4) {
        if (c + 1 < cols && rnd() < 0.5) li.push(i, i + cols + 1);
        else if (c > 0) li.push(i, i + cols - 1);
      }
    }
  }
  const lineas = new THREE.BufferGeometry();
  lineas.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(li.length * 3), 3));
  conAtributos(lineas, li);
  return { panel, lineas };
}

function lineaMat(uni: Record<string, THREE.IUniform>, alpha: number) {
  return new THREE.ShaderMaterial({
    uniforms: { ...uni, uColor: { value: CHAMP.clone().multiplyScalar(0.6) }, uLineA: { value: alpha } },
    vertexShader: LINEA_VERT,
    fragmentShader: LINEA_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/** un punto suave para el polvo */
function textoPunto() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const x = cv.getContext('2d')!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,240,215,1)');
  g.addColorStop(0.35, 'rgba(242,222,186,0.45)');
  g.addColorStop(1, 'rgba(242,222,186,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function crearEscena(container: HTMLElement, o: Opciones): Escena3D {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  const dpr = Math.min(window.devicePixelRatio || 1, o.movil ? 1.25 : 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(NOCHE, 1);
  const canvas = renderer.domElement;
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(NOCHE, 0.00042);
  const camera = new THREE.PerspectiveCamera(50, container.clientWidth / container.clientHeight, 1, 9000);
  camera.rotation.order = 'YXZ';

  // todo lo del pasillo en código; el video va aparte, pegado a la cámara
  const mundo = new THREE.Group();
  scene.add(mundo);
  scene.add(camera);
  const piso = -o.H / 2;
  const largo = o.ZSTART + 600 - (o.ZEND - 600);
  const zc = (o.ZSTART + 600 + o.ZEND - 600) / 2;
  const desechos: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(x: T) => {
    desechos.push(x);
    return x;
  };

  // el piso: espejo de agua oscuro (en el celular, solo brillo, sin el segundo render)
  if (!o.movil) {
    const espejo = new Reflector(track(new THREE.PlaneGeometry(o.HW * 6, largo)), {
      textureWidth: Math.round(container.clientWidth * dpr * 0.5),
      textureHeight: Math.round(container.clientHeight * dpr * 0.5),
      color: 0x8a8f9c,
    });
    espejo.rotation.x = -Math.PI / 2;
    espejo.position.set(0, piso - 0.5, zc);
    mundo.add(espejo);
    desechos.push({ dispose: () => espejo.dispose() });
  }
  const velo = new THREE.Mesh(
    track(new THREE.PlaneGeometry(o.HW * 6, largo)),
    track(new THREE.MeshBasicMaterial({ color: NOCHE, transparent: true, opacity: o.movil ? 1 : 0.78 })),
  );
  velo.rotation.x = -Math.PI / 2;
  velo.position.set(0, piso, zc);
  mundo.add(velo);

  // los rieles de luz y la rendija del techo
  const luzMat = track(new THREE.MeshBasicMaterial({ color: CHAMP, toneMapped: false, fog: true }));
  const riel = track(new THREE.BoxGeometry(2.5, 1.5, largo));
  for (const sd of [-1, 1]) {
    const m = new THREE.Mesh(riel, luzMat);
    m.position.set(sd * o.HW, piso + 1, zc);
    mundo.add(m);
  }
  const techo = new THREE.Mesh(track(new THREE.BoxGeometry(3, 2, largo)), luzMat);
  techo.position.set(0, o.H / 2 + 40, zc);
  mundo.add(techo);

  // el polvo iluminado
  const nPolvo = o.movil ? 550 : 1500;
  const pp = new Float32Array(nPolvo * 3);
  const seed = new Float32Array(nPolvo);
  for (let i = 0; i < nPolvo; i++) {
    pp[i * 3] = (Math.random() - 0.5) * o.HW * 1.7; // dentro del pasillo: detrás de las paredes se vería a través de las fotos
    pp[i * 3 + 1] = piso + Math.random() * (o.H + 200);
    pp[i * 3 + 2] = o.ZEND + Math.random() * (o.ZSTART + 400 - o.ZEND);
    seed[i] = Math.random();
  }
  const polvoG = track(new THREE.BufferGeometry());
  polvoG.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  polvoG.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const punto = track(textoPunto());
  const polvoMat = track(
    new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uMap: { value: punto }, uScale: { value: container.clientHeight * dpr * 0.5 }, uH: { value: o.H + 200 }, uFloor: { value: piso } },
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime, uScale, uH, uFloor;
        varying float vA;
        void main() {
          vec3 p = position;
          p.y = uFloor + mod(p.y - uFloor + uTime * (6.0 + aSeed * 10.0), uH);
          p.x += sin(uTime * 0.3 + aSeed * 30.0) * 18.0;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = min((2.0 + aSeed * 5.0) * uScale / -mv.z, 14.0 * uScale / 900.0);
          vA = 0.35 + 0.65 * sin(uTime * (0.6 + aSeed) + aSeed * 50.0) * 0.5 + 0.3;
          vA *= smoothstep(3800.0, 600.0, -mv.z) * smoothstep(90.0, 320.0, -mv.z); // ni lejos ni pegado a la cámara
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying float vA;
        void main() { gl_FragColor = texture2D(uMap, gl_PointCoord) * vA; }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  mundo.add(new THREE.Points(polvoG, polvoMat));

  // los recuerdos: la foto en fragmentos dentro de un marco de luz
  const loader = new THREE.TextureLoader();
  const cols = o.movil ? 10 : 16;
  const rows = Math.max(6, Math.round((cols * o.mem.h) / o.mem.w));
  const recuerdos = o.puertas.map((p, i) => {
    const grupo = new THREE.Group();
    grupo.position.set(p.side * o.HW, -o.DY, p.z);
    grupo.rotation.y = -p.side * (Math.PI / 2);
    const geo = paneles(o.mem.w, o.mem.h, cols, rows, 'recuerdo', 900);
    track(geo.panel);
    track(geo.lineas);
    const uni = {
      uMap: { value: null as THREE.Texture | null },
      uProgress: { value: 0 },
      uTime: { value: 0 },
      uReady: { value: 0 },
      uDrift: { value: 10 },
      uGain: { value: 0.92 },
      uMinA: { value: 0.3 },
      uCrop: { value: new THREE.Vector4(0, 0, 1, 1) },
    };
    loader.load(o.fotos[i]!, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      track(tex);
      // recorta la foto a la proporción del recuerdo, sin deformarla
      const img = tex.image as { width: number; height: number };
      const ar = img.width / img.height;
      const mr = o.mem.w / o.mem.h;
      if (ar > mr) uni.uCrop.value.set((1 - mr / ar) / 2, 0, mr / ar, 1);
      else uni.uCrop.value.set(0, (1 - ar / mr) / 2, 1, ar / mr);
      uni.uMap.value = tex;
      uni.uReady.value = 1;
    });
    const mat = track(
      new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
    );
    // los paneles sueltos salen de su caja: que three.js no los recorte por fuera de cámara
    const pm = new THREE.Mesh(geo.panel, mat);
    const pl = new THREE.LineSegments(geo.lineas, track(lineaMat(uni, 0.45)));
    pm.frustumCulled = pl.frustumCulled = false;
    grupo.add(pm, pl);
    // el marco de luz
    const marcoMat = track(new THREE.MeshBasicMaterial({ color: CHAMP.clone().multiplyScalar(0.75), toneMapped: false, transparent: true }));
    const mw = o.mem.w + 28;
    const mh = o.mem.h + 28;
    for (const [w, h, x, y] of [
      [mw, 2.5, 0, mh / 2],
      [mw, 2.5, 0, -mh / 2],
      [2.5, mh, -mw / 2, 0],
      [2.5, mh, mw / 2, 0],
    ] as const) {
      const m = new THREE.Mesh(track(new THREE.PlaneGeometry(w, h)), marcoMat);
      m.position.set(x, y, -2);
      grupo.add(m);
    }
    // una luz en el piso, frente al recuerdo
    const charco = new THREE.Mesh(
      track(new THREE.PlaneGeometry(o.mem.w * 1.1, 160)),
      track(new THREE.MeshBasicMaterial({ map: punto, color: CHAMP.clone().multiplyScalar(0.35), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })),
    );
    charco.rotation.x = -Math.PI / 2;
    charco.position.set(0, piso + o.DY + 2, 70);
    grupo.add(charco);
    mundo.add(grupo);
    return { uni, marcoMat };
  });

  // el fondo: la rendija que se abre en una pared de luz
  const rendijaMat = track(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.3, 1.85), toneMapped: false }));
  const rendija = new THREE.Mesh(track(new THREE.PlaneGeometry(6, o.H * 0.86)), rendijaMat);
  rendija.position.set(0, -o.H * 0.05, o.ZEND);
  mundo.add(rendija);

  // el video del pasillo, pegado a la cámara: en cada puerta su cuadro se rompe en paneles
  const DIST = 100;
  let video: HTMLVideoElement | null = null;
  let vListo = false;
  let deseado = 0;
  const pedir = () => {
    if (!video || !vListo || video.seeking) return;
    const t = Math.min(Math.max(0, deseado), (video.duration || 6) - 0.05);
    if (Math.abs(video.currentTime - t) > 0.02) video.currentTime = t;
  };
  const pantalla = new THREE.Group();
  pantalla.position.z = -DIST;
  pantalla.visible = false;
  camera.add(pantalla);
  const pUni = {
    uMap: { value: null as THREE.Texture | null },
    uProgress: { value: 1 },
    uTime: { value: 0 },
    uReady: { value: 1 },
    uDrift: { value: 1.5 },
    uGain: { value: 1 },
    uMinA: { value: 0 },
    uCrop: { value: new THREE.Vector4(0, 0, 1, 1) },
  };
  const pMat = track(new THREE.ShaderMaterial({ uniforms: pUni, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: false }));
  const pLin = track(lineaMat(pUni, 0));
  pLin.depthTest = false;
  let pGeo: ReturnType<typeof paneles> | null = null;
  // el recorte del video que cubre la pantalla; zoom > 1 acerca hacia el fondo del pasillo
  let base = new THREE.Vector4(0, 0, 1, 1);
  const recortar = (zoom: number) => {
    const w = base.z / zoom;
    const h = base.w / zoom;
    // el punto de fuga del pasillo está un poco arriba del centro del cuadro
    pUni.uCrop.value.set(base.x + (base.z - w) * 0.5, base.y + (base.w - h) * 0.56, w, h);
  };
  const armarPantalla = () => {
    pantalla.clear();
    pGeo?.panel.dispose();
    pGeo?.lineas.dispose();
    const ph = 2 * DIST * Math.tan((camera.fov * Math.PI) / 360) * 1.02;
    const pw = ph * camera.aspect;
    const pc = o.movil ? 9 : 22;
    pGeo = paneles(pw, ph, pc, Math.max(4, Math.round((pc * ph) / pw)), 'pantalla', DIST * 1.6);
    const m = new THREE.Mesh(pGeo.panel, pMat);
    const l = new THREE.LineSegments(pGeo.lineas, pLin);
    m.renderOrder = l.renderOrder = 10;
    m.frustumCulled = l.frustumCulled = false;
    pantalla.add(m, l);
    // el video cubre la pantalla sin deformarse
    if (video?.videoWidth) {
      const va = video.videoWidth / video.videoHeight;
      const sa = pw / ph;
      base = va > sa ? new THREE.Vector4((1 - sa / va) / 2, 0, sa / va, 1) : new THREE.Vector4(0, (1 - va / sa) / 2, 1, va / sa);
      recortar(1);
    }
  };
  if (o.video) {
    const v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.src = o.video;
    const tex = track(new THREE.Texture(v));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    pUni.uMap.value = tex;
    // three.js reserva la textura con video.width/height (atributos, 0 por defecto): se ponen los reales
    v.addEventListener('loadedmetadata', () => {
      v.width = v.videoWidth;
      v.height = v.videoHeight;
    });
    v.addEventListener('loadeddata', () => {
      vListo = true;
      tex.needsUpdate = true;
      armarPantalla();
      pedir();
    });
    v.addEventListener('seeked', () => {
      if (v.readyState >= 2) tex.needsUpdate = true;
      pedir();
    });
    // en iPhone el video no carga cuadros hasta que se le da play
    void v.play().then(() => v.pause(), () => undefined);
    video = v;
  }
  let vidS = 0;

  // el brillo (bloom)
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(container.clientWidth, container.clientHeight), o.movil ? 0.7 : 0.9, 0.55, 0.9);
  if (o.movil) bloom.resolution.set(container.clientWidth / 2, container.clientHeight / 2);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let persp = 900;
  const resize = (p: number) => {
    persp = p;
    const w = container.clientWidth;
    const h = container.clientHeight;
    renderer.setSize(w, h);
    composer.setSize(w, h);
    camera.aspect = w / h;
    // el mismo campo de visión que la maqueta CSS (perspectiva p en px)
    camera.fov = (2 * Math.atan(h / 2 / persp) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    if (vListo) armarPantalla();
    polvoMat.uniforms.uScale!.value = h * dpr * 0.5;
  };

  const update = (cam: Camara, progreso: number[], fin: number, vid?: { t: number; s: number }) => {
    if (vid && video) {
      deseado = vid.t;
      vidS = vid.s;
      pedir();
      // un acercamiento leve a lo largo del tramo: suma sensación de avance
      recortar(1 + 0.14 * Math.min(1, Math.max(0, vid.t / 5.8)));
      pUni.uProgress.value = 1 - vid.s;
      // la red de líneas se ve mientras los paneles vuelan
      pLin.uniforms.uLineA!.value = 0.6 * Math.sin(Math.PI * Math.min(1, vid.s));
    }
    // con el video entero, el pasillo en código no se ve (y no se dibuja)
    pantalla.visible = vListo && vidS < 0.999;
    mundo.visible = !vListo || vidS > 0.001;
    camera.position.set(cam.x, -cam.y, cam.z);
    camera.rotation.set(0, (-cam.yaw * Math.PI) / 180, 0);
    progreso.forEach((p, i) => {
      const r = recuerdos[i];
      if (!r) return;
      r.uni.uProgress.value = p;
      r.marcoMat.color.copy(CHAMP).multiplyScalar(0.45 + 0.75 * p);
    });
    const f = Math.min(1, fin);
    rendija.scale.x = 1 + f * f * 220;
    rendijaMat.color.setRGB(2.6 + f * 2, 2.3 + f * 1.8, 1.85 + f * 1.5);
  };

  // dibuja mientras se ve (el polvo flota aunque no se mueva el scroll)
  let raf = 0;
  let visible = true;
  const t0 = performance.now();
  const loop = () => {
    raf = 0;
    if (!visible || document.hidden) return;
    const t = (performance.now() - t0) / 1000;
    polvoMat.uniforms.uTime!.value = t;
    for (const r of recuerdos) r.uni.uTime.value = t;
    pUni.uTime.value = t;
    composer.render();
    raf = requestAnimationFrame(loop);
  };
  const io = new IntersectionObserver((es) => {
    visible = es.some((e) => e.isIntersecting);
    if (visible && !raf) raf = requestAnimationFrame(loop);
  });
  io.observe(container);
  const onVis = () => {
    if (!document.hidden && visible && !raf) raf = requestAnimationFrame(loop);
  };
  document.addEventListener('visibilitychange', onVis);
  raf = requestAnimationFrame(loop);

  return {
    update,
    resize,
    dispose: () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      for (const d of desechos) d.dispose();
      pGeo?.panel.dispose();
      pGeo?.lineas.dispose();
      if (video) {
        video.removeAttribute('src');
        video.load();
      }
      composer.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
