-- Execute no SQL Editor do Supabase (Dashboard > SQL)
create table if not exists public.site_settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

drop policy if exists "Leitura pública de site_settings" on public.site_settings;
drop policy if exists "Escrita via service role" on public.site_settings;
revoke all on public.site_settings from public, anon, authenticated;
grant select on public.site_settings to anon, authenticated;
grant select, insert, update, delete on public.site_settings to service_role;
create policy "Leitura pública de site_settings" on public.site_settings
  for select to anon, authenticated using (key = 'hero_video');
drop policy if exists settings_backend on public.site_settings;
create policy settings_backend on public.site_settings for all to service_role
  using (true) with check (key = 'hero_video');

do $$
begin
  if to_regclass('public.perfumes') is not null then
    revoke insert, update, delete, truncate on public.perfumes from public, anon, authenticated;
    grant select, insert, update, delete on public.perfumes to service_role;
  end if;
end $$;

-- Um registro por administrador. A atualização condicional serializa reservas concorrentes.
create table if not exists public.upload_budget (
  actor_id uuid primary key, window_start timestamptz not null, used_bytes bigint not null, files int not null
);
alter table public.upload_budget enable row level security;
revoke all on public.upload_budget from public, anon, authenticated, service_role;
create or replace function public.reserve_upload(actor uuid, amount int)
returns boolean language plpgsql security definer set search_path = pg_catalog as $$
declare slot timestamptz := date_trunc('hour', now());
begin
  if actor is null or amount is null or amount not between 1 and 4194304 then return false; end if;
  insert into public.upload_budget as b values(actor,slot,amount,1)
  on conflict(actor_id) do update set
    window_start=slot,
    used_bytes=case when b.window_start=slot then b.used_bytes+amount else amount end,
    files=case when b.window_start=slot then b.files+1 else 1 end
  where b.window_start<slot or (b.window_start=slot and b.used_bytes+amount<=33554432 and b.files<20);
  return found;
end $$;
revoke all on function public.reserve_upload(uuid,int) from public,anon,authenticated;
grant execute on function public.reserve_upload(uuid,int) to service_role;
