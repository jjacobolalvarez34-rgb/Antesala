import type { HotelBundle } from './content';
import { mediaUrl } from './media';

/** Un espacio de la planta de un piso, como lo dibuja `FloorPlanModel`. */
export interface LevelPlanSpace {
  id: string;
  kind: 'unit' | 'poi' | 'other';
  name: string;
  unitId?: string;
  occupied?: boolean;
}

export interface LevelPlanSource {
  /** el SVG de la planta: se pide y se interpreta en el cliente (D-058) */
  url: string;
  spaces: LevelPlanSpace[];
  realista?: string;
}

/**
 * La planta 3D de cada piso, la misma del modo libre (D-058): la usan la escena 3D y la vista guiada
 * (el botón 3D de un piso muestra este modelo, no fotos; Jacobo 2026-12-19).
 */
export function levelPlanSources(bundle: HotelBundle): Record<string, LevelPlanSource> {
  const { hotel } = bundle;
  return Object.fromEntries(
    hotel.levels.flatMap((l) => {
      const plan = l.plan ? bundle.plans[l.plan] : undefined;
      if (!plan || !l.plan) return [];
      const spaces = plan.spaces.map((s) => {
        const unit = hotel.units.find((u) => u.id === s.id && u.levelId === l.id);
        const poi = hotel.site.pois.find((p) => p.id === s.id);
        return {
          id: s.id,
          kind: unit ? ('unit' as const) : poi ? ('poi' as const) : ('other' as const),
          name: unit?.name ?? poi?.name ?? s.label ?? s.id,
          unitId: unit?.id,
          occupied: unit?.occupied === true,
        };
      });
      return [[l.id, { url: mediaUrl(hotel.slug, l.plan), spaces, realista: l.realista ? mediaUrl(hotel.slug, l.realista) : undefined }]];
    }),
  );
}
