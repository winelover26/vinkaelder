-- Land får sit eget felt i vindatabasen, som kode (fx "IT"), så det er ens på alle sprog.
alter table public.wine_catalog add column country text not null default '';

-- p_country kan udelades, så den gamle udgave af save-wine virker, indtil den nye er lagt op.
drop function public.confirm_wine(text, text, text, text, text, text, text, text);

create function public.confirm_wine(
  p_key text, p_language text, p_producer text, p_name text, p_vintage text, p_type text, p_grape text, p_region text,
  p_country text default ''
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

  insert into public.wine_catalog as w (fingerprint, match_key, language, producer, name, vintage, type, grape, country, region)
  values (
    md5(lower(jsonb_build_array(p_language, p_producer, p_name, p_vintage, p_type, p_grape, p_country, p_region)::text)),
    trim(regexp_replace(lower(p_producer || ' ' || p_name), '[^[:alnum:]]+', ' ', 'g')),
    p_language, p_producer, p_name, p_vintage, p_type, p_grape, p_country, p_region
  )
  on conflict (fingerprint) do update
    set confirmations = w.confirmations + 1, last_confirmed = current_date;
  return true;
end;
$$;

-- Kun serveren må kalde funktionen, ikke appen.
revoke execute on function public.confirm_wine(text, text, text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.confirm_wine(text, text, text, text, text, text, text, text, text) to service_role;
