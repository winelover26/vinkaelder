-- Fælles vindatabase: kun fakta om vinen, aldrig hvem der har scannet den.
-- Hver forskellig udgave af oplysningerne får sin egen række med antal bekræftelser.
-- Så kan én brugers fejl aldrig overskrive det, andre har bekræftet.
-- Hver årgang har også sin egen række, for der kan være stor forskel fra år til år.
create table public.wine_catalog (
  fingerprint text primary key, -- aftryk af alle felter, uden forskel på store og små bogstaver
  match_key text not null, -- producent og navn uden tegnsætning, til opslag
  language text not null, -- området skrives på brugerens sprog
  producer text not null,
  name text not null,
  vintage text not null, -- fire cifre, eller tom når vinen ikke har en årgang
  type text not null,
  grape text not null,
  region text not null,
  confirmations integer not null default 1,
  first_confirmed date not null default current_date,
  last_confirmed date not null default current_date
);

create index wine_catalog_match on public.wine_catalog (match_key, vintage, language);

-- Ingen regler for adgang: appen kan hverken læse eller skrive direkte, kun serveren.
alter table public.wine_catalog enable row level security;
revoke all on public.wine_catalog from public, anon, authenticated;
grant all on public.wine_catalog to service_role;

-- Gemmer en vin, som brugeren har scannet, tjekket og gemt. Returnerer false, hvis grænsen er nået:
-- højst 10 vine i minuttet pr. IP-adresse og 2000 i døgnet i alt.
create function public.confirm_wine(
  p_key text, p_language text, p_producer text, p_name text, p_vintage text, p_type text, p_grape text, p_region text
)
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
  values ('wine:' || p_key, date_trunc('minute', now()))
  on conflict (key, window_start) do update set count = c.count + 1
  returning c.count into v_count;
  if v_count > 10 then
    return false;
  end if;

  insert into private.scan_counts as c (key, window_start)
  values ('wine:all', date_trunc('day', now()))
  on conflict (key, window_start) do update set count = c.count + 1
  returning c.count into v_count;
  if v_count > 2000 then
    return false;
  end if;

  insert into public.wine_catalog as w (fingerprint, match_key, language, producer, name, vintage, type, grape, region)
  values (
    md5(lower(jsonb_build_array(p_language, p_producer, p_name, p_vintage, p_type, p_grape, p_region)::text)),
    trim(regexp_replace(lower(p_producer || ' ' || p_name), '[^[:alnum:]]+', ' ', 'g')),
    p_language, p_producer, p_name, p_vintage, p_type, p_grape, p_region
  )
  on conflict (fingerprint) do update
    set confirmations = w.confirmations + 1, last_confirmed = current_date;
  return true;
end;
$$;

-- Kun serveren må kalde funktionen, ikke appen.
revoke execute on function public.confirm_wine(text, text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.confirm_wine(text, text, text, text, text, text, text, text) to service_role;
