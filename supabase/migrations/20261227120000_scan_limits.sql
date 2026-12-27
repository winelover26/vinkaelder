-- Tæller scanninger, så ingen kan bruge al din AI-kredit.
-- Tabellen ligger i et skema, som appen ikke har adgang til.
create schema if not exists private;

create table private.scan_counts (
  key text not null, -- hash af IP-adressen eller 'all'. Selve IP-adressen gemmes aldrig.
  window_start timestamptz not null,
  count integer not null default 1,
  primary key (key, window_start)
);

-- Højst 10 scanninger i minuttet pr. IP-adresse og 500 i døgnet i alt.
create function public.allow_scan(p_key text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  delete from private.scan_counts where window_start < now() - interval '2 days';

  insert into private.scan_counts as c (key, window_start)
  values (p_key, date_trunc('minute', now()))
  on conflict (key, window_start) do update set count = c.count + 1
  returning c.count into v_count;
  if v_count > 10 then
    return false;
  end if;

  insert into private.scan_counts as c (key, window_start)
  values ('all', date_trunc('day', now()))
  on conflict (key, window_start) do update set count = c.count + 1
  returning c.count into v_count;
  return v_count <= 500;
end;
$$;

-- Kun serveren må kalde funktionen, ikke appen.
revoke execute on function public.allow_scan(text) from public, anon, authenticated;
grant execute on function public.allow_scan(text) to service_role;
