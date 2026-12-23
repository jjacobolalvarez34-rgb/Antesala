import type { Metadata } from 'next';
import { routesFor, t, type Lang } from '@/lib/i18n';

import type { DemoProps } from './types';
import { notFound } from 'next/navigation';
import { Check, Eye } from 'lucide-react';

import { Breadcrumbs } from '@/components/hotel/Breadcrumbs';
import { ExactUnitPicker } from '@/components/hotel/ExactUnitPicker';
import { UnitSheet } from '@/components/hotel/UnitSheet';
import { UnidadExperiencia } from '@/components/hotel/UnidadExperiencia';
import { Facts } from '@/components/hotel/Facts';
import { OccupiedNotice } from '@/components/hotel/OccupiedNotice';
import { WhatsAppButton } from '@/components/booking/WhatsAppButton';
import { PlanSvg } from '@/components/plan/PlanSvg';
import { getHotelBundle } from '@/lib/content';
import { findCategory, findLevel, findUnit, formatArea, formatCOP, offerOf, pluralize, unitPrice } from '@/lib/hotel';
import { mediaUrl } from '@/lib/media';

export const dynamicParams = false;

export async function generateStaticParams({ params }: { params: { hotel: string } }) {
  const bundle = await getHotelBundle(params.hotel);
  return bundle ? bundle.hotel.units.map((u) => ({ unidad: u.id })) : [];
}

export async function generateMetadata({ params }: DemoProps<{ hotel: string; unidad: string }>, lang: Lang = 'es'): Promise<Metadata> {
  const { hotel, unidad } = await params;
  const bundle = await getHotelBundle(hotel, lang);
  return { title: bundle ? findUnit(bundle.hotel, unidad)?.name : undefined };
}

export async function UnidadPage({ params }: DemoProps<{ hotel: string; unidad: string }>, lang: Lang = 'es') {
  const tr = (es: string, vars?: Record<string, string | number>) => t(lang, es, vars);
  const routes = routesFor(lang);
  const { hotel: slug, unidad } = await params;
  const bundle = await getHotelBundle(slug, lang);
  const unit = bundle ? findUnit(bundle.hotel, unidad) : undefined;
  if (!bundle || !unit) notFound();
  const { hotel, plans } = bundle;

  const category = findCategory(hotel, unit.categoryId);
  const level = findLevel(hotel, unit.levelId);
  const geometry = plans[unit.plan];
  const price = unitPrice(unit);

  // fotos de verdad de cada espacio (los marcadores SVG no cuentan), con el nombre del espacio encima
  // (las capturas viejas del visor, renders/, solo si el espacio no tiene fotos de verdad)
  const fotos = unit.spaces.flatMap((s) => {
    const reales = s.media.filter((m) => m.kind === 'photo' && !m.src.endsWith('.svg'));
    const buenas = reales.filter((m) => !m.src.includes('/renders/'));
    return (buenas.some((m) => !m.tier) ? buenas : reales).map((m) => ({
      src: mediaUrl(hotel.slug, m.src),
      alt: m.alt,
      width: m.width,
      height: m.height,
      caption: s.name,
      espacio: s.id,
      tier: m.tier,
    }));
  });
  const espacios360 = unit.spaces.flatMap((s) => {
    const p = s.media.find((m) => m.kind === 'pano360' && !m.src.endsWith('.svg'));
    if (!p) return [];
    const foto = (fotos.find((f) => f.espacio === s.id && !f.tier) ?? fotos.find((f) => f.espacio === s.id))?.src;
    return [{ id: s.id, name: s.name, url: mediaUrl(hotel.slug, p.src), yaw: p.yaw, hotspots: p.hotspots ?? [], foto }];
  });
  const libre = (hotel.offer ?? 'noche') === 'noche';
  const cta = (clase: string) =>
    unit.occupied ? (
      <OccupiedNotice hotel={hotel} unit={unit} className={clase} />
    ) : (
      <WhatsAppButton
        context={{
          phone: hotel.contact.whatsapp,
          engine: hotel.contact.bookingUrl,
          unitId: unit.id,
          hotelName: hotel.name,
          unitName: unit.name,
          visit: !libre,
        }}
        label={libre ? tr(hotel.site.kind === 'terreno' ? 'Reservar este alojamiento' : 'Reservar esta habitación') : offerOf(hotel, lang).cta}
        className={clase}
      />
    );

  return (
    <main>
      <UnitSheet hotel={hotel} unit={unit} category={category} level={level} />
      {/* Modo lista (sin escena) */}
      <div className="mx-auto max-w-7xl px-5 pb-16 scene:hidden md:px-10">
        <div className="pt-5 md:pt-8">
          <Breadcrumbs
            label={tr('Ruta')}
            items={
              // en un terreno (glamping) no hay pisos: del lugar a la unidad
              hotel.site.kind === 'terreno'
                ? [{ label: hotel.name, href: routes.hotel(hotel.slug) }, { label: unit.name }]
                : [
                    { label: hotel.name, href: routes.hotel(hotel.slug) },
                    { label: level?.name ?? unit.levelId, href: routes.piso(hotel.slug, unit.levelId) },
                    { label: unit.name },
                  ]
            }
          />
        </div>

        {/* 1 · el nombre y, a la derecha, el precio con el botón: a la vista sin bajar */}
        <header className="mt-3 flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-10">
          <div className="min-w-0">
            <p className="eyebrow">{category?.name}</p>
            <h1 className="mt-1.5 font-display text-[2.6rem] leading-[0.95] md:text-6xl">{unit.name}</h1>
            {category?.feeling ? <p className="mt-2 font-display text-[1.25rem] text-pretty md:text-[1.5rem]">{category.feeling}</p> : null}
            <p className="mt-2 text-sm text-muted-foreground">
              {[formatArea(unit.areaM2), pluralize(unit.capacity, tr('persona'), tr('personas')), unit.beds, level?.name].filter(Boolean).join(' · ')}
            </p>
          </div>
          {price !== undefined ? (
            <div className="hidden flex-none items-center gap-5 md:flex">
              <p className="text-right">
                <span className="block font-display text-[2rem] leading-none">{formatCOP(price)}</span>
                <span className="text-sm text-muted-foreground">{offerOf(hotel, lang).suffix || (tr(hotel.offer === 'venta' ? 'precio de referencia' : 'tarifa simulada'))}</span>
              </p>
              {cta('min-w-[15rem]')}
            </div>
          ) : null}
        </header>

        {/* 2 · fotos con el 360° y, al lado, la maqueta o el plano */}
        <div className="mt-5 md:mt-7">
          <UnidadExperiencia
            titulo={unit.name}
            fotos={fotos}
            espacios={espacios360}
            room={
              geometry
                ? {
                    plan: geometry,
                    spaces: unit.spaces.map((s) => ({ id: s.id, name: s.name, type: s.type })),
                    realista: unit.realista ? mediaUrl(hotel.slug, unit.realista) : undefined,
                    hrefs: Object.fromEntries(unit.spaces.map((s) => [s.id, routes.espacio(hotel.slug, unit.id, s.id)])),
                    dome: unit.noun === 'domo',
                  }
                : undefined
            }
            plano={
              geometry ? (
                <PlanSvg
                  geometry={geometry}
                  spaces={unit.spaces.map((s) => ({
                    id: s.id,
                    name: s.name,
                    areaM2: s.areaM2,
                    href: routes.espacio(hotel.slug, unit.id, s.id),
                    outdoor: s.type === 'balcon' || s.type === 'terraza',
                  }))}
                  title={tr('Plano de {x}, {a}', { x: unit.name, a: formatArea(unit.areaM2) })}
                  className="mx-auto max-h-full w-full max-w-xl"
                />
              ) : undefined
            }
          />
        </div>

        {/* 3 · la información, en columnas y corta */}
        <div className="mt-10 grid gap-8 md:mt-12 md:grid-cols-12 md:gap-10">
          <div className="grid gap-8 sm:grid-cols-2 md:col-span-8">
            {category?.highlights.length ? (
              <section>
                <h2 className="eyebrow">{tr('Qué incluye')}</h2>
                <ul className="mt-3 space-y-2">
                  {category.highlights.map((h) => (
                    <li key={h} className="flex gap-2 text-sm">
                      <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
                      {h}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            <section className="space-y-6">
              {category?.idealFor ? (
                <div>
                  <h2 className="eyebrow">{tr('Ideal para')}</h2>
                  <p className="mt-3 font-display text-[1.25rem] leading-snug text-pretty">{category.idealFor}</p>
                </div>
              ) : null}
              {unit.view ? (
                <p className="flex gap-2 text-sm text-pretty">
                  <Eye aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
                  {unit.view}
                </p>
              ) : null}
              <Facts
                items={[
                  { label: tr('Capacidad'), value: pluralize(unit.capacity, tr('persona'), tr('personas')) },
                  { label: tr('Camas'), value: unit.beds },
                  { label: tr('Ubicación'), value: level?.name ?? unit.levelId },
                ]}
              />
            </section>
          </div>

          <aside className="flex flex-col gap-5 md:col-span-4">
            {price !== undefined ? (
              <div className="rounded-2xl border border-border bg-card p-5">
                <p className="eyebrow">{offerOf(hotel, lang).priceLabel}</p>
                <p className="mt-2">
                  <span className="font-display text-title">{formatCOP(price)}</span>
                  <span className="text-sm text-muted-foreground"> · {tr(hotel.offer === 'venta' ? 'precio de referencia' : 'tarifa simulada')}</span>
                </p>
                {unit.viewPremiumCOP && unit.basePriceCOP !== undefined ? (
                  <dl className="mt-4 space-y-1.5 border-t border-border pt-4 text-sm">
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted-foreground">{tr('Tarifa base')}</dt>
                      <dd>{formatCOP(unit.basePriceCOP)}</dd>
                    </div>
                    <div className="flex justify-between gap-4 font-medium text-accent">
                      <dt>{tr('Extra por vista y piso alto')}</dt>
                      <dd>+ {formatCOP(unit.viewPremiumCOP)}</dd>
                    </div>
                  </dl>
                ) : null}
                {cta('mt-5 w-full')}
              </div>
            ) : null}
            {/* la misma unidad en otros pisos, en corto y junto al precio (Jacobo 2026-12-02) */}
            <ExactUnitPicker hotel={hotel} unit={unit} compact />
          </aside>
        </div>
      </div>
    </main>
  );
}
