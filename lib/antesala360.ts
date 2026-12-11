/**
 * Antesala 360° (Jacobo, 2026-12-11): producto aparte, más rápido y económico, que se vende junto a
 * Antesala completa sin reemplazarla. Grabamos el local en 360° (Insta360) y entregamos el recorrido
 * para Instagram, WhatsApp y la ficha de Google Maps, en pocos días.
 */
import { antesalaWhatsApp } from '@/lib/antesala';

/** precio de entrada, pago único (COP). Cambiarlo aquí cambia la página, la portada y la vista previa */
export const PRECIO_360 = 390_000;

/** cuántos espacios incluye el paquete */
export const ESPACIOS_360 = 8;

export const WHATSAPP_360 = antesalaWhatsApp('Hola, quiero un recorrido 360° para mi negocio');
