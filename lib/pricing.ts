/** Precios por piezas de Antesala (D-103, 2026-12-02; D-112, 2026-12-09): la sección de precios y la calculadora leen de aquí. */
export const PRICING = {
  base: 1_000_000,
  monthly: 150_000,
  standard: 300_000,
  hyper: 1_200_000,
  building: 2_000_000,
  pano: 150_000,
  /** salón con 3 montajes en 360° (D-112) */
  salon: 1_000_000,
  /** un inmueble suelto, para inmobiliarias y agentes (D-112) */
  property: 250_000,
  extraImage: 250_000,
};

export const cop = (n: number) => `$${n.toLocaleString('es-CO')}`;
