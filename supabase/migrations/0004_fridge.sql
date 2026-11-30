-- Fridge Door — M3 fridge inventory
-- Adults manage the inventory. Kids may only mark items used up or tossed (via finish_fridge_item),
-- and adults can undo that from the Kid activity list.

create type public.fridge_status as enum ('active', 'used', 'tossed');

create table public.fridge_items (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name         text not null check (char_length(name) between 1 and 80),
  quantity     text not null default '' check (char_length(quantity) <= 30),
  category     text not null default 'Other',
  expires_on   date,
  barcode      text,
  status       public.fridge_status not null default 'active',
  added_by     uuid not null default auth.uid() references public.profiles (id),
  added_at     timestamptz not null default now(),
  finished_by  uuid references public.profiles (id),
  finished_at  timestamptz
);
create index fridge_items_household_idx on public.fridge_items (household_id, status);

alter table public.fridge_items enable row level security;

create policy fridge_items_select on public.fridge_items for select to authenticated using (public.is_member(household_id));
create policy fridge_items_insert on public.fridge_items for insert to authenticated
  with check (public.is_adult(household_id) and added_by = auth.uid());
create policy fridge_items_update on public.fridge_items for update to authenticated
  using (public.is_adult(household_id)) with check (public.is_adult(household_id));
create policy fridge_items_delete on public.fridge_items for delete to authenticated using (public.is_adult(household_id));

-- Mark an item used up or tossed. Anyone in the household may, kids included.
create or replace function public.finish_fridge_item(p_item uuid, p_status public.fridge_status)
returns void
language plpgsql security definer set search_path = public as $$
declare
  f fridge_items%rowtype;
begin
  if p_status = 'active' then raise exception 'Use undo to put an item back'; end if;
  select * into f from fridge_items where id = p_item for update;
  if not found or not public.is_member(f.household_id) then raise exception 'Item not found'; end if;
  if f.status <> 'active' then raise exception 'This item was already removed'; end if;
  update fridge_items set status = p_status, finished_by = auth.uid(), finished_at = now() where id = p_item;
end;
$$;

revoke execute on function public.finish_fridge_item(uuid, public.fridge_status) from anon, public;
grant execute on function public.finish_fridge_item(uuid, public.fridge_status) to authenticated;

alter publication supabase_realtime add table public.fridge_items;
