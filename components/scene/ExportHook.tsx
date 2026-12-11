'use client';

import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import type * as THREE from 'three';

declare global {
  interface Window {
    /** solo con ?export=1: exporta un grupo de la escena a GLB (base64) para Blender (D-074) */
    __antesalaExport?: (name: string) => Promise<string>;
    /** solo con ?export=1: la escena del entorno (calles, vecinos, árboles), que dibuja Backdrop aparte */
    __antesalaFondo?: THREE.Scene;
  }
}

/**
 * Puente al pipeline del 3D realista: con ?export=1 deja en window una función
 * que exporta un objeto de la escena (por nombre) a GLB. Lo usa
 * pipeline/realista/exportar.spec.ts. Sin el parámetro no hace nada.
 */
export function ExportHook() {
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('export')) return;
    window.__antesalaExport = async (name: string) => {
      // '*': la escena entera, en coordenadas del mundo (el exterior realista, D-118: las cámaras del
      // guiado se usan tal cual en Blender)
      const todo = name === '*';
      const obj = (todo ? scene : scene.getObjectByName(name)) as THREE.Object3D | undefined;
      if (!obj) throw new Error(`no existe ${name}`);
      // la escena entera lleva también el entorno, que vive en la escena del fondo
      const fondo = todo ? window.__antesalaFondo : undefined;
      const raices = fondo ? [obj, fondo] : [obj];
      // con opacidad completa y visible, sin la animación de entrada
      for (const raiz of raices) raiz.traverse((o) => {
        // sin geometría (p. ej. el brillo al pasar el mouse, que la toma prestada) no se exporta; lo que
        // solo ve la cámara de la ventana (otra capa) tampoco
        const geo = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
        o.visible = !(o as THREE.Mesh).isMesh || (!!geo?.getAttribute('position') && o.layers.isEnabled(0));
        const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        for (const mat of Array.isArray(m) ? m : m ? [m] : []) {
          // la escena entera: las texturas comprimidas (KTX2, la luz horneada) no se pueden exportar y
          // Blender pone sus propios materiales y su propia luz
          if (todo)
            for (const k of ['map', 'lightMap', 'aoMap', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap'] as const) {
              const t = (mat as THREE.MeshStandardMaterial)[k] as THREE.Texture | null | undefined;
              if (t && (t as THREE.CompressedTexture).isCompressedTexture) (mat as THREE.MeshStandardMaterial)[k] = null;
            }
          mat.opacity = 1;
          mat.transparent = mat.name === 'vidrio' || mat.name === 'mueble-glass';
        }
      });
      const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
      // en el origen: así las coordenadas del GLB son las del plano (metros, centrado) y Blender
      // puede ubicar cada mueble con el SVG
      const prev = obj.position.clone();
      if (!todo) obj.position.set(0, 0, 0);
      obj.updateMatrixWorld(true);
      const buf = (await new GLTFExporter().parseAsync(raices.length > 1 ? raices : obj, { binary: true, onlyVisible: true })) as ArrayBuffer;
      obj.position.copy(prev);
      obj.updateMatrixWorld(true);
      let bin = '';
      const bytes = new Uint8Array(buf);
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return btoa(bin);
    };
    return () => {
      delete window.__antesalaExport;
    };
  }, [scene]);
  return null;
}
