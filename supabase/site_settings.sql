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
