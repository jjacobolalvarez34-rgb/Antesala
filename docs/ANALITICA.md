# Analítica por hotel

La mensualidad incluye analítica básica: cuántos visitan la página del hotel, cuántos entran al recorrido, qué unidades miran y cuántos tocan Reservar. Los datos van a **Supabase**, en el proyecto de la cuenta antesala.mamut@gmail.com.

**Sin datos personales.** De cada evento se guarda:
- qué pasó;
- en qué hotel, piso, unidad o espacio;
- si fue desde un celular o un computador;
- un número de sesión al azar, que sirve para contar visitas sin repetir.

No se guarda la IP, el nombre, el correo ni el teléfono.

## Qué se cuenta

| Evento | Cuándo |
|---|---|
| `visita` | La primera página del hotel que se abre en la sesión |
| `recorrido` | Entra al guiado o al libre, una vez por modo y sesión |
| `piso` | Abre un piso, en el guiado o en el libre |
| `unidad` | Abre una habitación, apartamento o domo |
| `espacio` | Abre un espacio de la unidad |
| `pano` | Mira un 360° |
| `reservar` | Toca Reservar o Agendar visita |
| `whatsapp` | Envía la reserva por WhatsApp |
| `motor` | Va al motor de reservas del hotel (reservado para cuando exista) |

El código está en `lib/analytics.ts`, que envía los eventos, y en `components/analytics/Tracker.tsx`, que registra los cambios de página. Los botones que llaman a `track()` son Reservar, WhatsApp y el 360°. **Si no hay llaves, no se envía nada.**

## Paso 1 · Crear el proyecto (una sola vez)

1. Entra a supabase.com con antesala.mamut@gmail.com y crea un proyecto. Región: la más cercana, por ejemplo São Paulo o us-east-1.
2. Ve a **SQL Editor**, pega todo el bloque de abajo y dale **Run**.
3. Ve a **Project Settings → API Keys** y copia la **Project URL** y la llave **publishable** (en proyectos viejos, la **anon / public**).
4. Ponlas en Vercel (proyecto → Settings → Environment Variables, para Production y Preview) y en un archivo `.env.local` en la raíz del repo. Ese archivo no se sube a GitHub.
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...   (en proyectos viejos: NEXT_PUBLIC_SUPABASE_ANON_KEY)
   ```
   La llave pública **no** permite leer los eventos. Solo permite agregarlos, y pedir el resumen de un hotel si se tiene su enlace secreto. **La llave `service_role` no se usa: no la pongas en ningún lado.**
5. Haz un nuevo deploy en Vercel para que tome las variables.

```sql
-- Eventos: solo se pueden agregar desde la página; nadie los lee con la llave pública
create table if not exists public.eventos (
  id bigint generated always as identity primary key,
  creado timestamptz not null default now(),
  hotel text not null check (hotel ~ '^[a-z0-9-]{2,40}$'),
  tipo text not null check (tipo in ('visita','recorrido','piso','unidad','espacio','pano','reservar','whatsapp','motor')),
  modo text check (modo in ('guiado','libre')),
  piso text check (char_length(piso) <= 20),
  unidad text check (char_length(unidad) <= 40),
  espacio text check (char_length(espacio) <= 40),
  dispositivo text check (dispositivo in ('celular','computador')),
  sesion uuid
);
create index if not exists eventos_hotel_creado on public.eventos (hotel, creado desc);
alter table public.eventos enable row level security;
drop policy if exists "la página agrega eventos" on public.eventos;
create policy "la página agrega eventos" on public.eventos for insert to anon with check (true);
-- (sin política de lectura: con la llave pública no se puede leer ningún evento)

-- Enlace secreto de cada hotel para su panel
create table if not exists public.paneles (
  hotel text primary key,
  token text not null unique check (char_length(token) >= 24),
  creado timestamptz not null default now()
);
alter table public.paneles enable row level security;
-- (sin políticas: nadie la lee desde afuera; solo la función de abajo)

-- Resumen del panel: solo responde si el enlace secreto coincide
create or replace function public.panel_resumen(p_hotel text, p_token text, p_dias int default 30)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  desde timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_dias, 30), 90)));
begin
  if not exists (select 1 from paneles where hotel = p_hotel and token = p_token) then
    return null;
  end if;
  return json_build_object(
    'dias', (
      select coalesce(json_agg(d order by d.dia), '[]'::json) from (
        select ((creado at time zone 'America/Bogota')::date)::text as dia,
               count(distinct coalesce(sesion::text, id::text)) as visitas
        from eventos where hotel = p_hotel and tipo = 'visita' and creado >= desde
        group by 1
      ) d
    ),
    'visitas', (select count(distinct coalesce(sesion::text, id::text)) from eventos where hotel = p_hotel and tipo = 'visita' and creado >= desde),
    'recorridos', (select count(distinct coalesce(sesion::text, id::text)) from eventos where hotel = p_hotel and tipo = 'recorrido' and creado >= desde),
    'guiado', (select count(distinct coalesce(sesion::text, id::text)) from eventos where hotel = p_hotel and tipo = 'recorrido' and modo = 'guiado' and creado >= desde),
    'libre', (select count(distinct coalesce(sesion::text, id::text)) from eventos where hotel = p_hotel and tipo = 'recorrido' and modo = 'libre' and creado >= desde),
    'reservar', (select count(*) from eventos where hotel = p_hotel and tipo = 'reservar' and creado >= desde),
    'whatsapp', (select count(*) from eventos where hotel = p_hotel and tipo in ('whatsapp','motor') and creado >= desde),
    'pano', (select count(*) from eventos where hotel = p_hotel and tipo = 'pano' and creado >= desde),
    'celular', (select count(distinct coalesce(sesion::text, id::text)) from eventos where hotel = p_hotel and tipo = 'visita' and dispositivo = 'celular' and creado >= desde),
    'unidades', (
      select coalesce(json_agg(u), '[]'::json) from (
        select unidad, count(*) as vistas from eventos
        where hotel = p_hotel and tipo = 'unidad' and unidad is not null and creado >= desde
        group by unidad order by vistas desc limit 10
      ) u
    )
  );
end;
$$;
revoke all on function public.panel_resumen(text, text, int) from public;
grant execute on function public.panel_resumen(text, text, int) to anon;
```

### Paso 1b · Horas y visitas pedidas (colegios, 2026-12-23)

El panel de un lugar de `/e` (`/e/<slug>/panel`) también muestra a qué horas entran las familias y qué visitas pidieron. Para eso la función lleva dos listas más. Sin este paso el panel funciona, pero sin esos dos bloques. No borra ni cambia datos: guarda la función anterior con otro nombre y la envuelve.

```sql
alter function public.panel_resumen(text, text, int) rename to panel_resumen_base;
revoke all on function public.panel_resumen_base(text, text, int) from public, anon;

create function public.panel_resumen(p_hotel text, p_token text, p_dias int default 30)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  base jsonb := panel_resumen_base(p_hotel, p_token, p_dias)::jsonb;
  desde timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_dias, 30), 90)));
begin
  if base is null then return null; end if; -- enlace secreto equivocado
  return (base || jsonb_build_object(
    'horas', (
      select coalesce(jsonb_agg(h), '[]'::jsonb) from (
        select extract(hour from creado at time zone 'America/Bogota')::int as hora,
               count(distinct coalesce(sesion::text, id::text)) as visitas
        from eventos where hotel = p_hotel and tipo = 'visita' and creado >= desde
        group by 1
      ) h
    ),
    'citas', (
      select coalesce(jsonb_agg(c), '[]'::jsonb) from (
        select split_part(espacio, '|', 1) as dia, split_part(espacio, '|', 2) as franja,
               coalesce(unidad, '') as etapa, count(distinct coalesce(sesion::text, id::text)) as n
        from eventos
        where hotel = p_hotel and tipo = 'whatsapp' and espacio ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}[|]'
          and split_part(espacio, '|', 1) >= ((now() at time zone 'America/Bogota')::date)::text
        group by 1, 2, 3 order by 1, 2 desc
      ) c
    )
  ))::json;
end;
$$;
revoke all on function public.panel_resumen(text, text, int) from public;
grant execute on function public.panel_resumen(text, text, int) to anon;
```

En `/e`, `unidad` es la zona que se abrió y, al escribir por WhatsApp, `unidad` es la etapa y `espacio` es `día|franja`. El nombre que escribe la familia no se guarda.

## Paso 2 · Darle acceso a un hotel

1. En Supabase → SQL Editor, crea su enlace secreto. Va con el slug del hotel, el nombre de su carpeta en `content/hotels/`:
   ```sql
   insert into public.paneles (hotel, token)
   values ('niebla-alta', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
   returning token;
   ```
2. Copia el `token` que sale y mándale al gerente el enlace:
   `https://<dominio>/h/niebla-alta/panel?k=<token>`
   En el panel elige entre los últimos 7 o los últimos 30 días.
3. **Para quitarle el acceso**, o si el enlace se filtró: `delete from public.paneles where hotel = 'niebla-alta';`, y crea uno nuevo si hace falta.

Sin `?k=` o con un enlace equivocado, `/h/<hotel>/panel` muestra el panel de ejemplo con datos simulados, el de la demo, o da 404.

## Paso 3 · Comprobar que funciona

1. Abre la página de un hotel, entra al guiado, abre una unidad y toca Reservar.
2. En Supabase → Table Editor → `eventos` deben aparecer las filas.
3. Abre el panel con el enlace secreto.

Cuando esto funcione con datos reales, en la página de Antesala se quita el "Próximamente" de la analítica, en la sección de precios de `app/page.tsx`.
