'use client';

import { useEffect, useMemo, useState } from 'react';

import { aplicarCambios, guardarCambio, leerInventario, validarEnlace, type Estado } from '@/lib/inventario';

type Fila = { id: string; floor: number; tipo: string; priceCOP: number; status: Estado };

const ESTADOS: { v: Estado; label: string; clase: string }[] = [
  { v: 'disponible', label: 'Disponible', clase: 'bg-emerald-700 text-white' },
  { v: 'separado', label: 'Separada', clase: 'bg-amber-600 text-white' },
  { v: 'vendido', label: 'Vendida', clase: 'bg-neutral-600 text-white' },
];
const cop = (n: number) => `$${n.toLocaleString('es-CO')}`;

/**
 * Panel de inventario de la sala de ventas (docs/INVENTARIO.md): cada unidad con su estado y su precio.
 * Cada cambio se guarda al tocarlo y la página pública lo muestra en la siguiente carga. Solo funciona
 * con el enlace secreto del lugar.
 */
export function PanelInventario({ lugar, nombre, token, unidades }: { lugar: string; nombre: string; token: string; unidades: Fila[] }) {
  const [ok, setOk] = useState<boolean | null>(null);
  const [filas, setFilas] = useState(unidades);
  const [guardando, setGuardando] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [piso, setPiso] = useState<number | 'todos'>('todos');

  useEffect(() => {
    let vivo = true;
    validarEnlace(lugar, token).then((v) => vivo && setOk(v));
    leerInventario(lugar).then((c) => vivo && setFilas(aplicarCambios(unidades, c)));
    return () => {
      vivo = false;
    };
  }, [lugar, token, unidades]);

  const pisos = useMemo(() => [...new Set(unidades.map((u) => u.floor))].sort((a, b) => b - a), [unidades]);
  const cuenta = (e: Estado) => filas.filter((f) => f.status === e).length;
  const vistas = filas.filter((f) => piso === 'todos' || f.floor === piso).sort((a, b) => b.floor - a.floor || a.id.localeCompare(b.id));

  async function guardar(f: Fila, cambio: Partial<Pick<Fila, 'status' | 'priceCOP'>>) {
    const nueva = { ...f, ...cambio };
    setGuardando(f.id);
    const bien = await guardarCambio(lugar, token, { unidad: f.id, estado: nueva.status, precio: nueva.priceCOP });
    setGuardando(null);
    if (bien) {
      setFilas((xs) => xs.map((x) => (x.id === f.id ? nueva : x)));
      setAviso(`${f.id}: guardado`);
    } else setAviso(`${f.id}: no se pudo guardar; revise el enlace o la conexión`);
  }

  if (ok === false) {
    return (
      <main className="mx-auto max-w-xl px-5 py-20 text-center">
        <h1 className="text-2xl font-semibold">Enlace no válido</h1>
        <p className="mt-3 text-neutral-600">Este panel solo abre con el enlace privado de la sala de ventas.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-5 pt-8 pb-24">
      <p className="text-xs tracking-[0.18em] text-neutral-500 uppercase">Panel de inventario · privado</p>
      <h1 className="mt-1 text-3xl font-semibold">{nombre}</h1>
      <p className="mt-2 text-sm text-neutral-600">
        Toque el estado de una unidad o cambie su precio: se guarda al momento y la página pública lo muestra al recargar.
      </p>
      <div className="mt-5 flex flex-wrap gap-2 text-sm">
        {ESTADOS.map((e) => (
          <span key={e.v} className="rounded-full border border-neutral-300 px-3 py-1">
            {e.label}: <b>{cuenta(e.v)}</b>
          </span>
        ))}
      </div>
      <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
        {(['todos', ...pisos] as const).map((x) => (
          <button
            key={x}
            type="button"
            onClick={() => setPiso(x)}
            aria-pressed={piso === x}
            className={`min-h-10 shrink-0 rounded-md border px-3 text-sm ${piso === x ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-300'}`}
          >
            {x === 'todos' ? 'Todos' : `Piso ${x}`}
          </button>
        ))}
      </div>
      <ul className="mt-4 divide-y divide-neutral-200 border-y border-neutral-200">
        {vistas.map((f) => (
          <li key={f.id} className="flex flex-wrap items-center gap-3 py-3">
            <div className="w-28">
              <p className="font-semibold">{f.id}</p>
              <p className="text-xs text-neutral-500">
                Piso {f.floor} · {f.tipo}
              </p>
            </div>
            <div className="flex gap-1" role="group" aria-label={`Estado de ${f.id}`}>
              {ESTADOS.map((e) => (
                <button
                  key={e.v}
                  type="button"
                  disabled={guardando === f.id || ok !== true}
                  onClick={() => f.status !== e.v && guardar(f, { status: e.v })}
                  aria-pressed={f.status === e.v}
                  className={`min-h-10 rounded-md px-3 text-sm ${f.status === e.v ? e.clase : 'border border-neutral-300 text-neutral-700'}`}
                >
                  {e.label}
                </button>
              ))}
            </div>
            <label className="ml-auto flex items-center gap-2 text-sm">
              <span className="text-neutral-500 tabular-nums">{cop(f.priceCOP)}</span>
              <input
                key={`${f.id}-${f.priceCOP}`}
                type="number"
                inputMode="numeric"
                min={0}
                step={1000000}
                defaultValue={f.priceCOP}
                disabled={guardando === f.id || ok !== true}
                onBlur={(ev) => {
                  const n = Math.round(Number(ev.currentTarget.value));
                  if (Number.isFinite(n) && n > 0 && n !== f.priceCOP) guardar(f, { priceCOP: n });
                }}
                className="w-40 rounded-md border border-neutral-300 px-2 py-2 text-right tabular-nums"
                aria-label={`Precio de ${f.id} (${cop(f.priceCOP)})`}
              />
            </label>
          </li>
        ))}
      </ul>
      <p role="status" aria-live="polite" className="fixed inset-x-0 bottom-0 bg-neutral-900 px-5 py-3 text-center text-sm text-white empty:hidden">
        {ok === null ? 'Revisando el enlace…' : (aviso ?? '')}
      </p>
    </main>
  );
}
