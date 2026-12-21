'use client';

import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import type * as THREE from 'three';

/**
 * Puente a Blender para las fotos y los 360° de un lugar de /e (2026-12-20, docs/COLEGIO.md): con ?export=1
 * deja en window.__antesalaExport una función que exporta la maqueta levantada a GLB (base64), en metros
 * y centrada como en el visor (x = (x_cm − cx)/100, z = (y_cm − cy)/100). La usa
 * pipeline/realista/exportar-lugar.mjs. Sin el parámetro no hace nada.
 */
export function ExportarMaqueta() {
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('export')) return;
    window.__antesalaExport = async () => {
      scene.traverse((o) => {
        const malla = o as THREE.Mesh;
        if (!malla.isMesh) return;
        const mats = (Array.isArray(malla.material) ? malla.material : [malla.material]) as THREE.Material[];
        // la sombra de piso y el pie de las paredes son del escenario azul: en Blender sobran
        malla.visible = Boolean(malla.geometry.getAttribute('position')) && !mats.some((m) => m.type === 'MeshBasicMaterial');
        for (const m of mats) {
          m.clippingPlanes = null;
          // lo que la entrada deja en opacidad 0 (pisos) ya está entero: sin transparencia
          if (m.transparent && m.opacity === 0) {
            m.opacity = 1;
            m.transparent = false;
          }
        }
      });
      const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
      const buf = (await new GLTFExporter().parseAsync(scene, { binary: true, onlyVisible: true })) as ArrayBuffer;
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
