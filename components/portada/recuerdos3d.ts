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
  update: (cam: Camara, recuerdos: number[], fin: number) => void;
  resize: (persp: number) => void;
  /** true mientras la pantalla está en negro: no dibuja (deja el cuadro libre al texto) */
  pausa: (v: boolean) => void;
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
  attribute float aCara;
  uniform vec4 uCrop;
  varying vec2 vUv;
  varying vec2 vLocal;
  varying float vCara;
  void main() {
    vec3 p = mover(position - aCenter);
    vUv = uCrop.xy + uv * uCrop.zw;
    vLocal = aLocal;
    vCara = aCara;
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
  varying float vCara;
  void main() {
    float k = 1.0 - vT;
    vec3 oro = vec3(1.0, 0.86, 0.62);
    vec3 c;
    if (vCara > 1.5) {
      // la cara de atrás: vidrio oscuro
      c = vec3(0.03, 0.04, 0.07) + oro * 0.12 * k;
    } else if (vCara > 0.5) {
      // los cantos: luz mientras el panel vuela, casi nada cuando encaja
      c = oro * (0.06 + 1.1 * k);
    } else {
      c = texture2D(uMap, vUv).rgb * uReady * uGain * mix(0.4, 1.0, vT);
      // el borde de cada panel se enciende mientras está suelto
      float b = min(min(vLocal.x, 1.0 - vLocal.x), min(vLocal.y, 1.0 - vLocal.y));
      float borde = 1.0 - smoothstep(0.0, 0.07, b);
      c += oro * (borde * 0.9 + 0.1) * k;
    }
    // el destello al encajar
    float fl = smoothstep(0.8, 0.95, vT) * (1.0 - smoothstep(0.95, 1.0, vT));
    // el destello: un brillo sobre la foto, no una mancha blanca que la queme
    c += c * fl * 0.5 + vec3(1.0, 0.9, 0.72) * fl * 0.18;
    gl_FragColor = vec4(c, mix(uMinA, 1.0, vT));
  }
`;
const LINEA_VERT = /* glsl */ `
  ${MOVER}
  attribute float aT;
  varying float vU;
  varying float vS;
  void main() {
    vec3 p = mover(vec3(0.0));
    vU = aT;
    vS = fract(aCenter.x * 0.013 + aCenter.y * 0.007 + aDelay * 3.1);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const LINEA_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uLineA;
  uniform float uTime;
  varying float vT;
  varying float vU;
  varying float vS;
  void main() {
    // un pulso de luz que viaja por la línea, como un dato
    float pulso = smoothstep(0.14, 0.0, abs(vU - fract(uTime * 0.5 + vS)));
    gl_FragColor = vec4(uColor * (1.0 + pulso * 1.5), (1.0 - vT) * uLineA * (0.55 + 1.6 * pulso));
  }
`;

/**
 * La cuadrícula de paneles y su red de líneas (una llamada de dibujo cada una). Los paneles sueltos
 * flotan fuera del pasillo, detrás de la pared (z < 0, hasta prof), y llegan de la orilla al centro.
 */
function paneles(w: number, h: number, cols: number, rows: number, prof: number) {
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
      C.set([cx, cy, 0], i * 3);
      const e = 0.5 + rnd() * 1.3;
      S.set([cx * e + (rnd() - 0.5) * tw * 2, cy * e + (rnd() - 0.5) * th * 2, -(150 + rnd() * prof)], i * 3);
      // oleada: el recuerdo se arma barriendo de un lado al otro
      Dl[i] = Math.min(0.45, 0.4 * ((c + 0.5) / cols) * 0.8 + 0.4 * ((r + 0.5) / rows) * 0.2 + rnd() * 0.05);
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

  // los paneles: cubitos con grosor (cara con la foto, cantos de luz y vidrio atrás)
  const e = Math.min(tw, th) * 0.22;
  const idx: number[] = [];
  const pos: number[] = [];
  const uv: number[] = [];
  const loc: number[] = [];
  const cara: number[] = [];
  const quad = (t: number, v: [number, number, number][], uvs: [number, number][], ls: [number, number][], k: number) => {
    for (const j of [0, 1, 2, 0, 2, 3]) {
      idx.push(t);
      pos.push(...v[j]!);
      uv.push(...uvs[j]!);
      loc.push(...ls[j]!);
      cara.push(k);
    }
  };
  const L: [number, number][] = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const t = r * cols + c;
      const x0 = -w / 2 + c * tw;
      const y0 = -h / 2 + r * th;
      const x1 = x0 + tw;
      const y1 = y0 + th;
      const u0 = c / cols;
      const v0 = r / rows;
      const u1 = (c + 1) / cols;
      const v1 = (r + 1) / rows;
      const f = e / 2;
      const uvF: [number, number][] = [
        [u0, v0],
        [u1, v0],
        [u1, v1],
        [u0, v1],
      ];
      // frente (z+), atrás (z-) y los cuatro cantos
      quad(t, [[x0, y0, f], [x1, y0, f], [x1, y1, f], [x0, y1, f]], uvF, L, 0);
      quad(t, [[x1, y0, -f], [x0, y0, -f], [x0, y1, -f], [x1, y1, -f]], uvF, L, 2);
      quad(t, [[x0, y0, -f], [x1, y0, -f], [x1, y0, f], [x0, y0, f]], uvF, L, 1);
      quad(t, [[x1, y1, -f], [x0, y1, -f], [x0, y1, f], [x1, y1, f]], uvF, L, 1);
      quad(t, [[x0, y1, -f], [x0, y0, -f], [x0, y0, f], [x0, y1, f]], uvF, L, 1);
      quad(t, [[x1, y0, -f], [x1, y1, -f], [x1, y1, f], [x1, y0, f]], uvF, L, 1);
    }
  }
  const panel = new THREE.BufferGeometry();
  panel.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  panel.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  panel.setAttribute('aLocal', new THREE.Float32BufferAttribute(loc, 2));
  panel.setAttribute('aCara', new THREE.Float32BufferAttribute(cara, 1));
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
  lineas.setAttribute('aT', new THREE.Float32BufferAttribute(li.map((_, k) => k % 2), 1));
  conAtributos(lineas, li);
  return { panel, lineas };
}

/**
 * La memoria de fondo: muchos paneles grandes que flotan fuera del pasillo, cada uno con un pedazo
 * de alguna foto, unidos por una red tenue. Instanciados: una llamada de dibujo por foto.
 */
const CAMPO_VERT = /* glsl */ `
  attribute vec4 aRect;
  attribute float aSeed;
  attribute float aShade;
  uniform float uTime;
  varying vec2 vUv;
  varying vec2 vLocal;
  varying float vA;
  varying float vShade;
  void main() {
    vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
    wp.y += sin(uTime * 0.35 + aSeed * 6.2831) * 10.0;
    wp.x += cos(uTime * 0.27 + aSeed * 12.0) * 6.0;
    vec4 mv = viewMatrix * wp;
    float d = -mv.z;
    vA = smoothstep(5600.0, 1300.0, d) * smoothstep(80.0, 320.0, d);
    vUv = aRect.xy + uv * aRect.zw;
    vLocal = uv;
    vShade = aShade;
    gl_Position = projectionMatrix * mv;
  }
`;
const CAMPO_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uReady;
  varying vec2 vUv;
  varying vec2 vLocal;
  varying float vA;
  varying float vShade;
  void main() {
    vec3 c = texture2D(uMap, vUv).rgb * uReady * vShade;
    float b = min(min(vLocal.x, 1.0 - vLocal.x), min(vLocal.y, 1.0 - vLocal.y));
    c += vec3(1.0, 0.86, 0.62) * (1.0 - smoothstep(0.0, 0.035, b)) * 0.55;
    // lejos se funde con la noche
    c = mix(vec3(0.02, 0.03, 0.06), c, vA);
    gl_FragColor = vec4(c, (0.25 + 0.6 * vShade) * vA);
  }
`;
const RED_VERT = /* glsl */ `
  attribute float aSeed;
  attribute float aT;
  attribute float aLinea;
  uniform float uTime;
  varying float vA;
  varying float vU;
  varying float vL;
  void main() {
    vU = aT;
    vL = aLinea;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    wp.y += sin(uTime * 0.35 + aSeed * 6.2831) * 10.0;
    wp.x += cos(uTime * 0.27 + aSeed * 12.0) * 6.0;
    vec4 mv = viewMatrix * wp;
    vA = smoothstep(5000.0, 1100.0, -mv.z) * smoothstep(80.0, 320.0, -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;
const RED_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  varying float vA;
  varying float vU;
  varying float vL;
  void main() {
    // datos que viajan por la red, cada línea a su ritmo
    float pulso = smoothstep(0.1, 0.0, abs(vU - fract(uTime * (0.18 + vL * 0.25) + vL * 7.0)));
    gl_FragColor = vec4(uColor * (1.0 + pulso * 2.0), (0.13 + 0.6 * pulso) * vA);
  }
`;

/**
 * La estructura del fondo: una cuadrícula de paneles (en la bóveda y en el piso de afuera) con
 * algunas celdas encendidas que respiran despacio. Aditiva: suma luz sobre la noche.
 */
const GRILLA_VERT = /* glsl */ `
  varying vec2 vGrid;
  varying vec3 vWorld;
  uniform vec2 uCells;
  uniform float uWorld;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    // en la bóveda la cuadrícula va por uv; en el piso, por x-z del mundo
    vGrid = uWorld > 0.5 ? wp.xz / uCells : uv * uCells;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;
const GRILLA_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uWorld;
  uniform float uHW;
  uniform float uFuerza;
  uniform vec3 uCam;
  varying vec2 vGrid;
  varying vec3 vWorld;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    vec2 id = floor(vGrid);
    vec2 f = fract(vGrid);
    float b = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
    vec2 fw = fwidth(vGrid);
    float w = max(fw.x, fw.y);
    float linea = 1.0 - smoothstep(0.0, w * 1.1 + 0.006, b);
    // cuando las celdas se ven muy chicas, la cuadrícula se apaga (sin parpadeo)
    float lejos = 1.0 - smoothstep(0.12, 0.45, w);
    float h = hash(id);
    float vivo = step(0.955, h) * (0.5 + 0.5 * sin(uTime * (0.25 + h * 0.7) + h * 40.0));
    float vidrio = step(0.86, h);
    // un susurro de estructura: líneas tenues, vidrios apenas, algunas celdas doradas que respiran
    vec3 c = vec3(0.10, 0.13, 0.22) * linea * 0.32 + vec3(0.06, 0.08, 0.14) * vidrio * 0.12 + vec3(1.0, 0.86, 0.62) * vivo * 0.2;
    c *= lejos * smoothstep(9500.0, 3400.0, distance(vWorld, uCam));
    if (uWorld > 0.5) {
      // piso entero (también el pasillo, más tenue), que se pierde con la distancia
      c *= mix(0.45, 1.0, smoothstep(uHW - 40.0, uHW + 200.0, abs(vWorld.x)));
      // una onda de escaneo que corre hacia el fondo
      float frente = uCam.z - mod(uTime * 520.0, 5200.0);
      float onda = exp(-pow((vWorld.z - frente) / 70.0, 2.0));
      c += vec3(1.0, 0.86, 0.62) * onda * (linea * 0.5 + 0.04) * lejos;
      c *= smoothstep(6500.0, 900.0, distance(vWorld.xz, uCam.xz)) * 1.6;
    } else {
      c *= smoothstep(-2400.0, 1200.0, vWorld.y);
    }
    gl_FragColor = vec4(c * uFuerza, 1.0);
  }
`;

/** El cielo: noche arriba y, en el horizonte, una franja de luz cálida y bruma (más hacia el fondo del pasillo). */
const CIELO_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const CIELO_FRAG = /* glsl */ `
  uniform float uTime;
  varying vec3 vDir;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    vec3 alto = vec3(0.008, 0.014, 0.034);
    vec3 medio = vec3(0.035, 0.05, 0.09);
    vec3 c = mix(medio, alto, smoothstep(0.0, 0.55, h));
    float hacia = smoothstep(-0.3, 1.0, -d.z);
    // el horizonte: una franja de luz y bruma, más fuerte al fondo del pasillo
    c += vec3(0.42, 0.33, 0.24) * exp(-abs(h) * 11.0) * (0.25 + 0.75 * hacia);
    c += vec3(0.16, 0.13, 0.11) * exp(-abs(h) * 3.0) * hacia * 0.6;
    // estrellas muy finas
    vec2 g = vec2(atan(d.x, d.z) * 180.0, h * 180.0);
    float s = step(0.9965, hash(floor(g))) * smoothstep(0.05, 0.4, h);
    c += vec3(0.8, 0.85, 1.0) * s * (0.5 + 0.5 * sin(uTime * 1.3 + hash(floor(g) + 3.0) * 40.0)) * 0.6;
    gl_FragColor = vec4(c, 1.0);
  }
`;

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
  const desechos0: { dispose: () => void }[] = [];
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  let dpr = Math.min(window.devicePixelRatio || 1, o.movil ? 1.25 : 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(NOCHE, 1);
  const canvas = renderer.domElement;
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  // la niebla se funde con la bruma del horizonte: lo lejano se aclara (profundidad)
  scene.fog = new THREE.FogExp2(new THREE.Color(0.05, 0.055, 0.08), 0.00034);
  const camera = new THREE.PerspectiveCamera(50, container.clientWidth / container.clientHeight, 1, 16000);
  camera.rotation.order = 'YXZ';

  const mundo = new THREE.Group();
  scene.add(mundo);
  // el cielo, pegado a la cámara (siempre infinito)
  const cieloUni = { uTime: { value: 0 } };
  const cielo = new THREE.Mesh(
    new THREE.SphereGeometry(12000, 48, 24),
    new THREE.ShaderMaterial({ uniforms: cieloUni, vertexShader: CIELO_VERT, fragmentShader: CIELO_FRAG, side: THREE.BackSide, depthWrite: false, fog: false }),
  );
  cielo.renderOrder = -10;
  scene.add(cielo);
  desechos0.push(cielo.geometry, cielo.material as THREE.Material);
  const piso = -o.H / 2;
  const largo = o.ZSTART + 600 - (o.ZEND - 600);
  const zc = (o.ZSTART + 600 + o.ZEND - 600) / 2;
  const desechos: { dispose: () => void }[] = [...desechos0];
  const track = <T extends { dispose: () => void }>(x: T) => {
    desechos.push(x);
    return x;
  };

  // el piso: espejo de agua oscuro (en el celular, solo brillo, sin el segundo render)
  if (!o.movil) {
    const espejo = new Reflector(track(new THREE.PlaneGeometry(30000, largo + 20000)), {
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
    track(new THREE.PlaneGeometry(30000, largo + 20000)),
    track(new THREE.MeshBasicMaterial({ color: NOCHE, transparent: true, opacity: o.movil ? 0.96 : 0.72 })),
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
  // paneles grandes (~60 px de lado en el recuerdo)
  const cols = o.movil ? 6 : 9;
  const rows = Math.max(6, Math.round((cols * o.mem.h) / o.mem.w));
  const recuerdos = o.puertas.map((p, i) => {
    const grupo = new THREE.Group();
    grupo.position.set(p.side * o.HW, -o.DY, p.z);
    grupo.rotation.y = -p.side * (Math.PI / 2);
    const geo = paneles(o.mem.w, o.mem.h, cols, rows, 900);
    track(geo.panel);
    track(geo.lineas);
    const uni = {
      uMap: { value: null as THREE.Texture | null },
      uProgress: { value: 0 },
      uTime: { value: 0 },
      uReady: { value: 0 },
      uDrift: { value: 10 },
      uGain: { value: 0.82 },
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
      // las fotos más claras se bajan un poco (si no, el brillo las lava)
      try {
        const cv = document.createElement('canvas');
        cv.width = cv.height = 16;
        const cx = cv.getContext('2d', { willReadFrequently: true });
        if (cx) {
          cx.drawImage(tex.image as CanvasImageSource, 0, 0, 16, 16);
          const d = cx.getImageData(0, 0, 16, 16).data;
          let l = 0;
          for (let k = 0; k < d.length; k += 4) l += (0.2126 * d[k]! + 0.7152 * d[k + 1]! + 0.0722 * d[k + 2]!) / 255;
          l /= d.length / 4;
          uni.uGain.value = Math.min(0.84, Math.max(0.62, 0.3 / Math.max(l, 0.05)));
        }
      } catch {
        // sin lectura de la imagen: se queda la ganancia de base
      }
      const c = campo.porFoto[i];
      if (c) {
        c.uni.uMap.value = tex;
        c.uni.uReady.value = 1;
      }
    });
    const mat = track(
      // con profundidad: la cara de atrás de cada cubito no tapa la foto
      new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: true, side: THREE.DoubleSide }),
    );
    // los paneles sueltos salen de su caja: que three.js no los recorte por fuera de cámara
    const pm = new THREE.Mesh(geo.panel, mat);
    const lineas = track(lineaMat(uni, 0.06));
    const pl = new THREE.LineSegments(geo.lineas, lineas);
    pm.frustumCulled = pl.frustumCulled = false;
    // el recuerdo se dibuja después de la memoria de fondo: la tapa
    pm.renderOrder = pl.renderOrder = 5;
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
      m.renderOrder = 6;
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
    return { uni, marcoMat, lineas };
  });

  // la memoria de fondo
  const campo = crearCampo();
  function crearCampo() {
    const rnd = Math.random;
    const total = o.movil ? 120 : 280;
    const zMin = o.ZEND - 500;
    const zMax = o.ZSTART + 500;
    const centros: { x: number; y: number; z: number; s: number }[] = [];
    const porFoto = o.fotos.map((_, k) => {
      const n = Math.ceil(total / o.fotos.length);
      const geo = track(new THREE.PlaneGeometry(1, 1));
      const uni = { uMap: { value: null as THREE.Texture | null }, uReady: { value: 0 }, uTime: { value: 0 } };
      const mat = track(
        new THREE.ShaderMaterial({ uniforms: uni, vertexShader: CAMPO_VERT, fragmentShader: CAMPO_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
      );
      const im = new THREE.InstancedMesh(geo, mat, n);
      im.frustumCulled = false;
      const rect = new Float32Array(n * 4);
      const seed = new Float32Array(n);
      const shade = new Float32Array(n);
      const d = new THREE.Object3D();
      for (let j = 0; j < n; j++) {
        const s = (o.movil ? 50 : 70) + rnd() * rnd() * (o.movil ? 170 : 260);
        const arriba = rnd() < 0.22;
        let x: number, y: number;
        if (arriba) {
          x = (rnd() - 0.5) * 2 * (o.HW + 700);
          y = o.H / 2 + 160 + rnd() * 900;
          d.rotation.set(Math.PI / 2 + (rnd() - 0.5) * 0.7, 0, (rnd() - 0.5) * 0.6);
        } else {
          const sd = rnd() < 0.5 ? -1 : 1;
          x = sd * (o.HW + 140 + Math.pow(rnd(), 0.8) * 1400);
          y = piso + 40 + rnd() * 1300;
          d.rotation.set((rnd() - 0.5) * 0.3, -sd * (Math.PI / 2) + (rnd() - 0.5) * 1.0, (rnd() - 0.5) * 0.2);
        }
        const z = zMin + rnd() * (zMax - zMin);
        const h = s * (0.62 + rnd() * 0.4);
        d.position.set(x, y, z);
        d.scale.set(s, h, 1);
        d.updateMatrix();
        im.setMatrixAt(j, d.matrix);
        const cw = 0.16 + rnd() * 0.3;
        const ch = Math.min(1, cw * 1.6 * (h / s));
        rect.set([rnd() * (1 - cw), rnd() * (1 - ch), cw, ch], j * 4);
        seed[j] = rnd();
        shade[j] = 0.3 + rnd() * 0.45;
        centros.push({ x, y, z, s: seed[j]! });
      }
      im.geometry = geo.clone();
      track(im.geometry);
      im.geometry.setAttribute('aRect', new THREE.InstancedBufferAttribute(rect, 4));
      im.geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1));
      im.geometry.setAttribute('aShade', new THREE.InstancedBufferAttribute(shade, 1));
      mundo.add(im);
      return { uni, k };
    });
    // la red: cada panel con sus dos vecinos más cercanos
    const pos: number[] = [];
    const sd: number[] = [];
    const tt: number[] = [];
    const ln: number[] = [];
    for (let i = 0; i < centros.length; i++) {
      const a = centros[i]!;
      const cerca = centros
        .map((b, j) => ({ j, d: (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2 }))
        .filter((e) => e.j !== i)
        .sort((p, q) => p.d - q.d)
        .slice(0, 2);
      for (const { j } of cerca) {
        const b = centros[j]!;
        pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
        sd.push(a.s, b.s);
        tt.push(0, 1);
        const l = rnd();
        ln.push(l, l);
      }
    }
    const rg = track(new THREE.BufferGeometry());
    rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    rg.setAttribute('aSeed', new THREE.Float32BufferAttribute(sd, 1));
    rg.setAttribute('aT', new THREE.Float32BufferAttribute(tt, 1));
    rg.setAttribute('aLinea', new THREE.Float32BufferAttribute(ln, 1));
    const redUni = { uTime: { value: 0 }, uColor: { value: CHAMP.clone().multiplyScalar(0.7) } };
    const red = new THREE.LineSegments(
      rg,
      track(new THREE.ShaderMaterial({ uniforms: redUni, vertexShader: RED_VERT, fragmentShader: RED_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })),
    );
    red.frustumCulled = false;
    mundo.add(red);
    return { porFoto, redUni };
  }

  // la estructura del fondo: bóveda, piso de paneles y una capa de vidrios oscuros
  const estructura = crearEstructura();
  function crearEstructura() {
    const zA = o.ZSTART + 2200;
    const zB = o.ZEND - 2200;
    const largoE = zA - zB;
    const grillaMat = (cells: THREE.Vector2, world: boolean) =>
      track(
        new THREE.ShaderMaterial({
          uniforms: {
            uTime: { value: 0 },
            uCells: { value: cells },
            uWorld: { value: world ? 1 : 0 },
            uHW: { value: o.HW },
            // en el celular la pantalla alta muestra más bóveda: más tenue
            uFuerza: { value: o.movil ? 0.55 : 1 },
            uCam: { value: new THREE.Vector3() },
          },
          vertexShader: GRILLA_VERT,
          fragmentShader: GRILLA_FRAG,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        }),
      );
    // el piso de paneles, afuera del pasillo
    const pisoG = new THREE.Mesh(track(new THREE.PlaneGeometry(30000, largoE + 12000)), grillaMat(new THREE.Vector2(130, 130), true));
    pisoG.rotation.x = -Math.PI / 2;
    pisoG.position.set(0, piso + 0.4, (zA + zB) / 2);
    pisoG.renderOrder = -1;
    mundo.add(pisoG);
    // la capa intermedia: vidrios oscuros con el borde encendido, entre la memoria y la bóveda
    const n = o.movil ? 200 : 480;
    const geo = track(new THREE.PlaneGeometry(1, 1));
    const uni = { uMap: { value: null as THREE.Texture | null }, uReady: { value: 0 }, uTime: { value: 0 } };
    const im = new THREE.InstancedMesh(
      geo,
      track(new THREE.ShaderMaterial({ uniforms: uni, vertexShader: CAMPO_VERT, fragmentShader: CAMPO_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide })),
      n,
    );
    im.frustumCulled = false;
    const rect = new Float32Array(n * 4);
    const seed = new Float32Array(n);
    const shade = new Float32Array(n);
    const d = new THREE.Object3D();
    for (let j = 0; j < n; j++) {
      // alrededor del eje del pasillo, a los lados y arriba (no debajo del piso)
      const ang = -0.35 + Math.random() * (Math.PI + 0.7);
      const r = 1700 + Math.random() * 1300;
      const x = Math.cos(ang) * r;
      const y = Math.max(piso + 60, Math.sin(ang) * r);
      const z = zB + 1200 + Math.random() * (largoE - 2400);
      const sz = 30 + Math.random() * Math.random() * 110;
      d.position.set(x, y, z);
      d.lookAt(0, y * 0.4, z);
      d.rotateZ((Math.random() - 0.5) * 0.4);
      d.scale.set(sz, sz * (0.6 + Math.random() * 0.5), 1);
      d.updateMatrix();
      im.setMatrixAt(j, d.matrix);
      rect.set([0, 0, 1, 1], j * 4);
      seed[j] = Math.random();
      shade[j] = 0.25 + Math.random() * 0.4;
    }
    im.geometry = track(geo.clone());
    im.geometry.setAttribute('aRect', new THREE.InstancedBufferAttribute(rect, 4));
    im.geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1));
    im.geometry.setAttribute('aShade', new THREE.InstancedBufferAttribute(shade, 1));
    im.renderOrder = -1;
    mundo.add(im);
    const mats = [pisoG.material] as THREE.ShaderMaterial[];
    return { mats, uni };
  }

  // el fondo: la rendija que se abre en una pared de luz
  const rendijaMat = track(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.3, 1.85), toneMapped: false }));
  const rendija = new THREE.Mesh(track(new THREE.PlaneGeometry(6, o.H * 0.86)), rendijaMat);
  rendija.position.set(0, -o.H * 0.05, o.ZEND);
  mundo.add(rendija);


  // el brillo (bloom)
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(container.clientWidth, container.clientHeight), o.movil ? 0.62 : 0.8, 0.55, 0.9);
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
    polvoMat.uniforms.uScale!.value = h * dpr * 0.5;
  };

  const t0 = performance.now();
  // la cámara respira un poco aunque no se mueva el scroll
  const base = { x: 0, y: 0, z: 0, ry: 0 };
  const poner = (t: number) => {
    camera.position.set(base.x + Math.sin(t * 0.45) * 3.5, base.y + Math.sin(t * 0.63) * 2.6, base.z);
    camera.rotation.set(Math.sin(t * 0.37) * 0.004, base.ry + Math.sin(t * 0.29) * 0.006, Math.sin(t * 0.31) * 0.003);
    cielo.position.copy(camera.position);
  };
  const update = (cam: Camara, progreso: number[], fin: number) => {
    base.x = cam.x;
    base.y = -cam.y;
    base.z = cam.z;
    base.ry = (-cam.yaw * Math.PI) / 180;
    poner((performance.now() - t0) / 1000);
    progreso.forEach((p, i) => {
      const r = recuerdos[i];
      if (!r) return;
      r.uni.uProgress.value = p;
      // la red casi no se ve en reposo; se enciende mientras el recuerdo se arma o se desarma
      r.lineas.uniforms.uLineA!.value = 0.06 + 0.5 * Math.sin(Math.PI * Math.min(1, p));
      r.marcoMat.color.copy(CHAMP).multiplyScalar(0.45 + 0.75 * p);
    });
    const f = Math.min(1, fin);
    rendija.scale.x = 1 + f * f * 220;
    rendijaMat.color.setRGB(2.6 + f * 2, 2.3 + f * 1.8, 1.85 + f * 1.5);
  };

  // dibuja mientras se ve (el polvo flota aunque no se mueva el scroll)
  let raf = 0;
  let visible = true;
  // en pausa mientras la pantalla está en negro (la entrada y la pregunta): el texto anima sin competir
  let pausado = false;
  let cuadros = 0;
  // calidad que se ajusta sola (Jacobo, 2026-12-20: "en algunos dispositivos se traba"): si los cuadros
  // tardan más de ~34 ms seguido, primero baja la resolución y, si no alcanza, apaga el brillo
  let lentitud = 0;
  let nivel = 0;
  let previo = 0;
  const bajarCalidad = () => {
    nivel++;
    if (nivel === 1) dpr = Math.min(dpr, o.movil ? 0.9 : 1);
    else {
      bloom.enabled = false;
      dpr = Math.min(dpr, o.movil ? 0.75 : 0.85);
    }
    renderer.setPixelRatio(dpr);
    composer.setPixelRatio(dpr);
    resize(persp);
  };
  const loop = () => {
    raf = 0;
    if (!visible || document.hidden) return;
    // los primeros cuadros sí se dibujan: compilan los shaders detrás del negro
    if (pausado && cuadros > 3) return;
    cuadros++;
    const ms = performance.now() - previo;
    previo = performance.now();
    // solo cuenta con la escena andando (no tras una pausa ni mientras compila)
    if (cuadros > 40 && ms < 250) {
      lentitud = lentitud * 0.96 + (ms > 34 ? 0.04 : 0);
      if (lentitud > 0.6 && nivel < 2) {
        lentitud = 0;
        bajarCalidad();
      }
    }
    const t = (performance.now() - t0) / 1000;
    polvoMat.uniforms.uTime!.value = t;
    for (const r of recuerdos) r.uni.uTime.value = t;
    for (const c of campo.porFoto) c.uni.uTime.value = t;
    campo.redUni.uTime.value = t;
    estructura.uni.uTime.value = t;
    cieloUni.uTime.value = t;
    poner(t);
    for (const m of estructura.mats) {
      m.uniforms.uTime!.value = t;
      (m.uniforms.uCam!.value as THREE.Vector3).copy(camera.position);
    }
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

  const pausa = (v: boolean) => {
    pausado = v;
    if (!v && visible && !document.hidden && !raf) raf = requestAnimationFrame(loop);
  };

  return {
    update,
    pausa,
    resize,
    dispose: () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      for (const d of desechos) d.dispose();
      composer.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
