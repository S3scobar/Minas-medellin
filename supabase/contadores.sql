-- Contadores de Minas Medellín: conectados ahora y horarios armados.
-- Viven en el proyecto de Supabase de la web de Sistemas, en un esquema propio que la API no expone:
-- desde la web solo se puede llamar a public.minas_pulso, que devuelve dos números.
-- No guarda nombres, correos, IP ni materias: solo un código al azar por dispositivo y la carrera.
create schema if not exists minas;
revoke all on schema minas from public, anon, authenticated;

create table if not exists minas.presencia (
  id uuid primary key,
  visto timestamptz not null default now()
);
create index if not exists presencia_visto on minas.presencia (visto);

create table if not exists minas.horarios (
  id uuid not null,
  carrera text not null check (carrera in ('sistemas','ambiental','industrial','geologica','quimica','petroleos','mecanica','administrativa','civil','electrica','minas','control')),
  desde timestamptz not null default now(),
  primary key (id, carrera)
);
alter table minas.presencia enable row level security;
alter table minas.horarios enable row level security;

-- Conectado: dio señal en los últimos 3 minutos (la web la da cada 2). Un horario cuenta una vez por dispositivo y carrera.
-- Los topes evitan que alguien llene la base a punta de códigos inventados.
create or replace function public.minas_pulso(aparato uuid default null, carreras text[] default '{}')
returns json language plpgsql volatile security definer set search_path = '' as $$
begin
  if aparato is not null then
    delete from minas.presencia where visto < now() - interval '10 minutes';
    if (select count(*) from minas.presencia) < 5000 then
      insert into minas.presencia (id) values (aparato) on conflict (id) do update set visto = now();
    end if;
    if cardinality(carreras) between 1 and 12 and (select count(*) from minas.horarios) < 50000 then
      insert into minas.horarios (id, carrera)
        select distinct aparato, c from unnest(carreras) c
        where c in ('sistemas','ambiental','industrial','geologica','quimica','petroleos','mecanica','administrativa','civil','electrica','minas','control')
        on conflict do nothing;
    end if;
  end if;
  return json_build_object(
    'conectados', (select count(*) from minas.presencia where visto > now() - interval '3 minutes'),
    'armados', (select count(*) from minas.horarios));
end $$;
revoke all on function public.minas_pulso(uuid, text[]) from public;
grant execute on function public.minas_pulso(uuid, text[]) to anon, authenticated;
