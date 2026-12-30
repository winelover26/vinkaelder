-- Vine for brugere, der er logget ind. Hver bruger kan kun se og ændre sine egne.
create table public.wines (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id uuid not null, -- laves på telefonen
  data jsonb, -- vinen med køb, drukne flasker, stjerner og noter. Tom, når vinen er slettet.
  deleted boolean not null default false,
  updated_at timestamptz not null, -- ændret på telefonen
  primary key (user_id, id),
  constraint deleted_has_no_data check (deleted = (data is null)),
  constraint data_size check (octet_length(data::text) <= 50000)
);

alter table public.wines enable row level security;

create policy "Se egne vine" on public.wines
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Tilføj egne vine" on public.wines
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Ret egne vine" on public.wines
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.wines from public, anon, authenticated;
grant select, insert, update on public.wines to authenticated;
grant all on public.wines to service_role;

-- Den nyeste udgave vinder, også når to telefoner sender samtidig.
create function private.keep_newest_wine()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.updated_at < old.updated_at then
    return null;
  end if;
  return new;
end;
$$;

create trigger keep_newest_wine
  before update on public.wines
  for each row execute function private.keep_newest_wine();
