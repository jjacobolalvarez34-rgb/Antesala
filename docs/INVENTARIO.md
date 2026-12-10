# Inventario en vivo

La sala de ventas de un proyecto (preventa, `/p/<slug>`) marca cada unidad disponible, separada o vendida y cambia su precio desde un panel privado, sin tocar `proyecto.json`. La página pública sale de `proyecto.json` y, al cargar, aplica encima lo guardado (`lib/inventario.ts`). Sin la tabla o sin llaves, la página se ve igual que antes (regla 2).

- Panel: `/p/<slug>/panel?k=<enlace secreto>`. El enlace es el mismo del panel de analítica (tabla `paneles`, ver `docs/ANALITICA.md`), con el slug del proyecto.
- Cada cambio se guarda al tocarlo; la página pública lo muestra al recargar.

## Instalación (una vez, en Supabase → SQL Editor)

```sql
create table if not exists public.inventario (
  lugar text not null,
  unidad text not null,
  estado text not null check (estado in ('disponible', 'separado', 'vendido')),
  precio bigint check (precio is null or precio > 0),
  actualizado timestamptz not null default now(),
  primary key (lugar, unidad)
);
alter table public.inventario enable row level security;
drop policy if exists "inventario se lee" on public.inventario;
create policy "inventario se lee" on public.inventario for select using (true);

create or replace function public.inventario_valida(p_lugar text, p_token text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from paneles where hotel = p_lugar and token = p_token);
$$;

create or replace function public.inventario_guardar(p_lugar text, p_token text, p_unidad text, p_estado text, p_precio bigint)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from paneles where hotel = p_lugar and token = p_token) then
    return false;
  end if;
  insert into inventario (lugar, unidad, estado, precio, actualizado)
  values (p_lugar, p_unidad, p_estado, p_precio, now())
  on conflict (lugar, unidad) do update set estado = excluded.estado, precio = excluded.precio, actualizado = now();
  return true;
end $$;

grant execute on function public.inventario_valida(text, text) to anon;
grant execute on function public.inventario_guardar(text, text, text, text, bigint) to anon;
```

Enlace secreto de un proyecto (si no lo tiene ya):

```sql
insert into public.paneles (hotel, token) values ('cenit', encode(gen_random_bytes(18), 'hex'))
on conflict (hotel) do nothing
returning token;
```

El enlace para la sala de ventas queda `https://<dominio>/p/cenit/panel?k=<token>`. Para cambiarlo, se actualiza el token en `paneles`.
