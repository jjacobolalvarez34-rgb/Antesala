/* eslint-disable @next/next/no-img-element -- ver components/gallery/Gallery.tsx */
import type { Metadata } from 'next';
import { routesFor, t, type Lang } from '@/lib/i18n';

import type { DemoProps } from './types';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Check, Eye } from 'lucide-react';

import { Breadcrumbs } from '@/components/hotel/Breadcrumbs';
import { ExactUnitPicker } from '@/components/hotel/ExactUnitPicker';
import { UnitSheet } from '@/components/hotel/UnitSheet';
import { PlanOr3d } from '@/components/hotel/PlanOr3d';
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

  return (
    <main>
      <UnitSheet hotel={hotel} unit={unit} category={category} level={level} />
      {/* Modo lista (sin escena) */}
      <div className="mx-auto max-w-6xl px-5 scene:hidden md:px-10">
        <div className="pt-6 md:pt-10">
          <Breadcrumbs
            items={
              // en un terreno (glamping) no hay pisos: de la lista a la unidad
              hotel.site.kind === 'terreno'
                ? [{ label: tr('Los alojamientos'), href: routes.lista(hotel.slug) }, { label: unit.name }]
                : [
                    { label: tr('Habitaciones'), href: routes.lista(hotel.slug) },
                    {
                      label: level?.name ?? unit.levelId,
                      href: routes.piso(hotel.slug, unit.levelId),
                    },
                    { label: unit.name },
                  ]
            }
          />
        </div>

        <div className="mt-4 grid gap-10 md:grid-cols-12 md:gap-12">
          <div className="md:col-span-7">
            <p className="eyebrow">{category?.name}</p>
            <h1 className="mt-2 font-display text-display md:text-6xl">{unit.name}</h1>
            {category?.feeling ? <p className="mt-3 font-display text-[1.375rem] text-pretty italic md:text-[1.75rem]">{category.feeling}</p> : null}
            {category ? <p className="mt-2 text-pretty text-muted-foreground md:text-lg">{category.tagline}</p> : null}
            {/* los datos técnicos, en pequeño (primero la experiencia; reunión del 2026-12-04) */}
            <p className="mt-3 text-xs text-muted-foreground">
              {[formatArea(unit.areaM2), pluralize(unit.capacity, tr('persona'), tr('personas')), unit.beds].filter(Boolean).join(' · ')}
            </p>

            {/* 1 · fotos y 360° de cada espacio, arriba */}
            <section aria-labelledby="espacios" className="mt-8">
              <h2 id="espacios" className="sr-only">
                {tr('Espacios')}
              </h2>
              <ul className="grid grid-cols-2 gap-3 md:gap-4">
                {unit.spaces.map((s, n) => {
                  const photo = s.media.find((m) => m.kind === 'photo');
                  const pano = s.media.some((m) => m.kind === 'pano360' && !m.src.endsWith('.svg'));
                  return (
                    <li key={s.id} className={n === 0 ? 'col-span-2' : ''}>
                      <Link
                        href={routes.espacio(hotel.slug, unit.id, s.id)}
                        className="group relative block overflow-hidden rounded-2xl border border-border bg-muted"
                      >
                        <div className={`relative overflow-hidden ${n === 0 ? 'aspect-[16/10]' : 'aspect-[4/3]'}`}>
                          {photo ? (
                            <img
                              src={mediaUrl(hotel.slug, photo.src)}
                              alt=""
                              loading={n === 0 ? 'eager' : 'lazy'}
                              decoding="async"
                              className="absolute inset-0 size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                            />
                          ) : null}
                          {pano ? (
                            <span className="absolute top-3 right-3 rounded-full bg-ink/70 px-2.5 py-1 text-xs font-medium text-bone backdrop-blur-sm">
                              360°
                            </span>
                          ) : null}
                        </div>
                        <span className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-ink/75 to-transparent px-4 pt-8 pb-3 text-bone">
                          <span className="truncate text-sm font-medium">{s.name}</span>
                          <ArrowRight aria-hidden className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* 2 · qué incluye y para quién es */}
            {category?.highlights.length || category?.idealFor ? (
              <section className="mt-10 grid gap-8 border-t border-border pt-8 sm:grid-cols-2">
                {category?.highlights.length ? (
                  <div>
                    <h2 className="eyebrow">{tr('Qué incluye')}</h2>
                    <ul className="mt-3 space-y-2">
                      {category.highlights.map((h) => (
                        <li key={h} className="flex gap-2 text-sm">
                          <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
                          {h}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {category?.idealFor ? (
                  <div>
                    <h2 className="eyebrow">{tr('Ideal para')}</h2>
                    <p className="mt-3 font-display text-[1.25rem] leading-snug text-pretty italic">{category.idealFor}</p>
                  </div>
                ) : null}
              </section>
            ) : null}

            {geometry ? (
              <>
                {/* 3 · por dentro, en 3D */}
                <section aria-labelledby="en-3d" className="mt-10">
                  <h2 id="en-3d" className="font-display text-subtitle">
                    {tr('Por dentro, en 3D')}
                  </h2>
                  <PlanOr3d
                    only3d
                    building={hotel.site.libre !== false}
                    terrain={hotel.site.kind === 'terreno'}
                  room={{
                    plan: geometry,
                    spaces: unit.spaces.map((s) => ({ id: s.id, name: s.name, type: s.type })),
                    realista: unit.realista ? mediaUrl(hotel.slug, unit.realista) : undefined,
                    hrefs: Object.fromEntries(unit.spaces.map((s) => [s.id, routes.espacio(hotel.slug, unit.id, s.id)])),
                    dome: unit.noun === 'domo',
                  }}
                  >
                    {null}
                  </PlanOr3d>
                </section>

                {/* 4 · el plano con los metros, al final y plegado */}
                <details className="group mt-10 border-t border-border pt-6">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4">
                    <span className="font-display text-subtitle">{tr('Plano con los metros')}</span>
                    <span className="text-sm text-muted-foreground group-open:hidden">{tr('Ver')}</span>
                    <span className="hidden text-sm text-muted-foreground group-open:inline">{tr('Ocultar')}</span>
                  </summary>
                  <div className="papel mt-3 rounded-3xl border border-border bg-secondary p-4 sm:p-8">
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
                      className="mx-auto max-w-xl"
                    />
                  </div>
                </details>
              </>
            ) : null}
          </div>

          <aside className="flex flex-col gap-5 md:col-span-5 md:pt-24">
            <Facts
              items={[
                {
                  label: tr('Capacidad'),
                  value: pluralize(unit.capacity, tr('persona'), tr('personas')),
                },
                { label: tr('Camas'), value: unit.beds },
                { label: tr('Ubicación'), value: level?.name ?? unit.levelId },
              ]}
            />

            {price !== undefined ? (
              <div className="rounded-2xl border border-border bg-card p-5">
                <p className="eyebrow">{offerOf(hotel, lang).priceLabel}</p>
                <p className="mt-2">
                  <span className="font-display text-title">{formatCOP(price)}</span>
                  <span className="text-sm text-muted-foreground">
                    {' '}
                    · {hotel.offer === 'venta' ? 'precio de referencia' : 'tarifa simulada'}
                  </span>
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
                {unit.view ? (
                  <p className="mt-4 flex gap-2 text-sm text-pretty">
                    <Eye aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
                    {unit.view}
                  </p>
                ) : null}
                {unit.occupied ? (
                  <OccupiedNotice hotel={hotel} unit={unit} className="mt-5" />
                ) : (
                  <WhatsAppButton
                    context={{
                      phone: hotel.contact.whatsapp,
                      engine: hotel.contact.bookingUrl,
                      unitId: unit.id,
                      hotelName: hotel.name,
                      unitName: unit.name,
                      visit: (hotel.offer ?? 'noche') !== 'noche',
                    }}
                    label={(hotel.offer ?? 'noche') === 'noche' ? tr(hotel.site.kind === 'terreno' ? 'Reservar este alojamiento' : 'Reservar esta habitación') : offerOf(hotel, lang).cta}
                    className="mt-5 w-full"
                  />
                )}
              </div>
            ) : null}


            {/* la misma unidad en otros pisos, en corto y junto al precio (antes, abajo y con mucho texto; Jacobo 2026-12-02) */}
            <ExactUnitPicker hotel={hotel} unit={unit} compact />
          </aside>
        </div>


      </div>
    </main>
  );
}
