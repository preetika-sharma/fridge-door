-- Fridge Door — delete a household (PRD §9.1, P2)
-- Admins can delete a household. Every list, task, shopping item, fridge item,
-- membership and invite in it is removed too (all foreign keys cascade).

create or replace function public.delete_household(p_household uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.my_role(p_household) is distinct from 'admin' then
    raise exception 'Only admins can delete a household';
  end if;
  delete from households where id = p_household;
end;
$$;

revoke execute on function public.delete_household(uuid) from anon, public;
grant execute on function public.delete_household(uuid) to authenticated;
