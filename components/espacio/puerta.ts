/**
 * La puerta, el gesto de Antesala en las páginas de un lugar: el espacio que sigue aparece por un vano que se
 * abre en medio del anterior. Con recorte (clip-path) para que la foto no se deforme ni se vuelva a cargar.
 */
export const ABRIR = [0.76, 0, 0.18, 1] as const;
export const ABIERTA = 'inset(0% 0% 0% 0%)';
/** el vano de una puerta al fondo del cuarto */
export const CERRADA = 'inset(30% 46% 12% 46%)';
/** cuando el marco ya es una puerta, se abre desde la rendija */
export const CERRADA_ANGOSTA = 'inset(0% 50% 0% 50%)';
