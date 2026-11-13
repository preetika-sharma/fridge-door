-- Scope policies to signed-in users so signed-out requests get empty results
-- instead of "permission denied" on the helper functions.
alter policy profiles_select    on public.profiles    to authenticated;
alter policy profiles_update    on public.profiles    to authenticated;
alter policy households_select  on public.households  to authenticated;
alter policy households_update  on public.households  to authenticated;
alter policy households_delete  on public.households  to authenticated;
alter policy memberships_select on public.memberships to authenticated;
alter policy invites_select     on public.invites     to authenticated;
alter policy invites_delete     on public.invites     to authenticated;
