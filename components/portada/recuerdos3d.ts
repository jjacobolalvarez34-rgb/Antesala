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

const VERT = /* glsl */ `
  attribute vec3 aCenter;
  attribute vec3 aScatter;
  attribute float aDelay;
  attribute float aSpin;
  uniform float uProgress;
  uniform float uTime;
  uniform vec4 uCrop;
  varying vec2 vUv;
  varying float vT;
  void main() {
    float t = clamp((uProgress - aDelay) / 0.55, 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);
    vec3 local = position - aCenter;
    float ang = (1.0 - t) * aSpin * 6.2831;
    float c = cos(ang), s = sin(ang);
    local.xz = mat2(c, -s, s, c) * local.xz;
    local *= mix(0.55, 1.0, t);
    vec3 drift = vec3(sin(uTime * 0.6 + aDelay * 40.0), cos(uTime * 0.5 + aSpin * 30.0), sin(uTime * 0.4 + aSpin * 17.0)) * 14.0 * (1.0 - t);
    vec3 p = aCenter + local + (aScatter + drift) * (1.0 - t);
    vUv = uCrop.xy + uv * uCrop.zw;
    vT = t;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uReady;
  varying vec2 vUv;
  varying float vT;
  void main() {
    // La foto se queda por debajo del umbral del bloom: brillan las luces, no el cielo.
    vec3 c = texture2D(uMap, vUv).rgb * uReady * 0.86;
    vec3 glow = vec3(1.0, 0.86, 0.62) * (1.0 - vT) * 0.55;
    float a = mix(0.42, 1.0, vT);
    gl_FragColor = vec4(c * mix(0.35, 1.0, vT) + glow, a);
  }
`;

/** la foto partida en fragmentos: una sola geometría (una llamada de dibujo por recuerdo) */
function fragmentos(w: number, h: number, cols: number, rows: number) {
  const n = cols * rows;
  const pos = new Float32Array(n * 6 * 3);
  const uv = new Float32Array(n * 6 * 2);
  const center = new Float32Array(n * 6 * 3);
  const scatter = new Float32Array(n * 6 * 3);
  const delay = new Float32Array(n * 6);
  const spin = new Float32Array(n * 6);
  const tw = w / cols;
  const th = h / rows;
  let k = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x0 = -w / 2 + c * tw;
      const y0 = -h / 2 + r * th;
      const cx = x0 + tw / 2;
      const cy = y0 + th / 2;
      const u0 = c / cols;
      const v0 = r / rows;
      const sc = [(Math.random() - 0.5) * w * 1.1, (Math.random() - 0.5) * h * 1.2, 40 + Math.random() * 380];
      // de la orilla hacia el centro: los fragmentos de afuera llegan después
      const dist = Math.hypot((c + 0.5) / cols - 0.5, (r + 0.5) / rows - 0.5);
      const dl = Math.min(0.45, dist * 0.55 + Math.random() * 0.12);
      const sp = (Math.random() - 0.5) * 0.9;
      const quad: [number, number, number, number][] = [
        [x0, y0, u0, v0],
        [x0 + tw, y0, u0 + 1 / cols, v0],
        [x0 + tw, y0 + th, u0 + 1 / cols, v0 + 1 / rows],
        [x0, y0, u0, v0],
        [x0 + tw, y0 + th, u0 + 1 / cols, v0 + 1 / rows],
        [x0, y0 + th, u0, v0 + 1 / rows],
      ];
      for (const [x, y, u, v] of quad) {
        pos.set([x, y, 0], k * 3);
        uv.set([u, v], k * 2);
        center.set([cx, cy, 0], k * 3);
        scatter.set(sc, k * 3);
        delay[k] = dl;
        spin[k] = sp;
        k++;
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aCenter', new THREE.BufferAttribute(center, 3));
  g.setAttribute('aScatter', new THREE.BufferAttribute(scatter, 3));
  g.setAttribute('aDelay', new THREE.BufferAttribute(delay, 1));
  g.setAttribute('aSpin', new THREE.BufferAttribute(spin, 1));
  return g;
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
    scene.add(espejo);
    desechos.push({ dispose: () => espejo.dispose() });
  }
  const velo = new THREE.Mesh(
    track(new THREE.PlaneGeometry(o.HW * 6, largo)),
    track(new THREE.MeshBasicMaterial({ color: NOCHE, transparent: true, opacity: o.movil ? 1 : 0.78 })),
  );
  velo.rotation.x = -Math.PI / 2;
  velo.position.set(0, piso, zc);
  scene.add(velo);

  // los rieles de luz y la rendija del techo
  const luzMat = track(new THREE.MeshBasicMaterial({ color: CHAMP, toneMapped: false, fog: true }));
  const riel = track(new THREE.BoxGeometry(2.5, 1.5, largo));
  for (const sd of [-1, 1]) {
    const m = new THREE.Mesh(riel, luzMat);
    m.position.set(sd * o.HW, piso + 1, zc);
    scene.add(m);
  }
  const techo = new THREE.Mesh(track(new THREE.BoxGeometry(3, 2, largo)), luzMat);
  techo.position.set(0, o.H / 2 + 40, zc);
  scene.add(techo);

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
  scene.add(new THREE.Points(polvoG, polvoMat));

  // los recuerdos: la foto en fragmentos dentro de un marco de luz
  const loader = new THREE.TextureLoader();
  const cols = o.movil ? 10 : 16;
  const rows = Math.max(6, Math.round((cols * o.mem.h) / o.mem.w));
  const geo = track(fragmentos(o.mem.w, o.mem.h, cols, rows));
  const recuerdos = o.puertas.map((p, i) => {
    const grupo = new THREE.Group();
    grupo.position.set(p.side * o.HW, -o.DY, p.z);
    grupo.rotation.y = -p.side * (Math.PI / 2);
    const uni = {
      uMap: { value: null as THREE.Texture | null },
      uProgress: { value: 0 },
      uTime: { value: 0 },
      uReady: { value: 0 },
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
    grupo.add(new THREE.Mesh(geo, mat));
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
    scene.add(grupo);
    return { uni, marcoMat };
  });

  // el fondo: la rendija que se abre en una pared de luz
  const rendijaMat = track(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.3, 1.85), toneMapped: false }));
  const rendija = new THREE.Mesh(track(new THREE.PlaneGeometry(6, o.H * 0.86)), rendijaMat);
  rendija.position.set(0, -o.H * 0.05, o.ZEND);
  scene.add(rendija);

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
    polvoMat.uniforms.uScale!.value = h * dpr * 0.5;
  };

  const update = (cam: Camara, progreso: number[], fin: number) => {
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
      composer.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
