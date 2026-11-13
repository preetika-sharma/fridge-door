-- Fridge Door — M0 foundation
-- Profiles, households, memberships (roles), invites, plus RLS.
-- Membership changes go through security-definer RPCs so role rules live in one place.

-- ─── Types ────────────────────────────────────────────────────────────────
create type public.household_role as enum ('admin', 'adult', 'kid');

-- ─── Tables ───────────────────────────────────────────────────────────────
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  avatar_url   text,
  color        text not null default '#5B8DEF',
  created_at   timestamptz not null default now()
);

create table public.households (
  id                 uuid primary key default gen_random_uuid(),
  name               text not null check (char_length(name) between 1 and 60),
  emoji              text not null default '🏠',
  color              text not null default '#FFD966',
  expiry_digest_time time not null default '09:00',
  timezone           text not null default 'America/Los_Angeles',
  created_by         uuid not null references public.profiles (id),
  created_at         timestamptz not null default now()
);

create table public.memberships (
  household_id uuid not null references public.households (id) on delete cascade,
  user_id      uuid not null references public.profiles (id) on delete cascade,
  role         public.household_role not null,
  joined_at    timestamptz not null default now(),
  primary key (household_id, user_id)
);
create index memberships_user_idx on public.memberships (user_id);

create table public.invites (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  code         text not null unique,
  role         public.household_role not null,
  created_by   uuid not null references public.profiles (id),
  created_at   timestamptz not null default now(),
  expires_at   timestamptz not null default now() + interval '7 days',
  used_by      uuid references public.profiles (id),
  used_at      timestamptz
);
create index invites_household_idx on public.invites (household_id);

-- ─── Helpers (security definer so policies don't recurse into memberships RLS) ──
create or replace function public.my_role(hid uuid)
returns public.household_role
language sql stable security definer set search_path = public as $$
  select role from memberships where household_id = hid and user_id = auth.uid();
$$;

create or replace function public.is_member(hid uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships where household_id = hid and user_id = auth.uid());
$$;

create or replace function public.is_adult(hid uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role(hid) in ('admin', 'adult'), false);
$$;

create or replace function public.shares_household(other uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from memberships a
    join memberships b on a.household_id = b.household_id
    where a.user_id = auth.uid() and b.user_id = other
  );
$$;

-- ─── New-user trigger: create a profile with a name and a random member color ──
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  palette text[] := array['#5B8DEF','#F2994A','#27AE60','#EB5757','#9B51E0','#2D9CDB','#F2C94C','#E86FB0'];
begin
  insert into profiles (id, display_name, avatar_url, color)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      split_part(new.email, '@', 1)
    ),
    new.raw_user_meta_data ->> 'avatar_url',
    palette[1 + floor(random() * array_length(palette, 1))::int]
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─── RLS ──────────────────────────────────────────────────────────────────
alter table public.profiles    enable row level security;
alter table public.households  enable row level security;
alter table public.memberships enable row level security;
alter table public.invites     enable row level security;

-- profiles: see yourself and people you share a household with; edit only yourself
create policy profiles_select on public.profiles for select
  using (id = auth.uid() or public.shares_household(id));
create policy profiles_update on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

-- households: members read; admins update/delete; creation via create_household()
create policy households_select on public.households for select
  using (public.is_member(id));
create policy households_update on public.households for update
  using (public.my_role(id) = 'admin') with check (public.my_role(id) = 'admin');
create policy households_delete on public.households for delete
  using (public.my_role(id) = 'admin');

-- memberships: members see who else is in the household; all writes via RPCs
create policy memberships_select on public.memberships for select
  using (public.is_member(household_id));

-- invites: adults see their household's invites; creation via create_invite()
create policy invites_select on public.invites for select
  using (public.is_adult(household_id));
create policy invites_delete on public.invites for delete
  using (public.is_adult(household_id));

-- ─── RPCs ─────────────────────────────────────────────────────────────────
create or replace function public.create_household(p_name text, p_emoji text default '🏠', p_color text default '#FFD966')
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  hid uuid;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  insert into households (name, emoji, color, created_by)
  values (trim(p_name), coalesce(p_emoji, '🏠'), coalesce(p_color, '#FFD966'), auth.uid())
  returning id into hid;
  insert into memberships (household_id, user_id, role) values (hid, auth.uid(), 'admin');
  return hid;
end;
$$;

-- Only admins can invite another admin; adults can invite adults and kids.
create or replace function public.create_invite(p_household uuid, p_role public.household_role)
returns text
language plpgsql security definer set search_path = public as $$
declare
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';  -- no 0/O/1/I
  new_code text;
  me public.household_role := public.my_role(p_household);
begin
  if me is null or me = 'kid' then raise exception 'Only adults can invite people'; end if;
  if p_role = 'admin' and me <> 'admin' then raise exception 'Only admins can invite admins'; end if;
  loop
    new_code := '';
    for i in 1..6 loop
      new_code := new_code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from invites where code = new_code);
  end loop;
  insert into invites (household_id, code, role, created_by)
  values (p_household, new_code, p_role, auth.uid());
  return new_code;
end;
$$;

-- Lets someone holding a code see which household it's for before joining.
create or replace function public.preview_invite(p_code text)
returns table (household_name text, household_emoji text, role public.household_role)
language sql stable security definer set search_path = public as $$
  select h.name, h.emoji, i.role
  from invites i join households h on h.id = i.household_id
  where i.code = upper(trim(p_code)) and i.used_by is null and i.expires_at > now();
$$;

create or replace function public.join_household(p_code text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  inv invites%rowtype;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into inv from invites
  where code = upper(trim(p_code)) and used_by is null and expires_at > now()
  for update;
  if not found then raise exception 'This invite code is invalid or has expired'; end if;
  if exists (select 1 from memberships where household_id = inv.household_id and user_id = auth.uid()) then
    raise exception 'You are already in this household';
  end if;
  insert into memberships (household_id, user_id, role) values (inv.household_id, auth.uid(), inv.role);
  update invites set used_by = auth.uid(), used_at = now() where id = inv.id;
  return inv.household_id;
end;
$$;

create or replace function public.admin_count(hid uuid)
returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from memberships where household_id = hid and role = 'admin';
$$;

create or replace function public.set_member_role(p_household uuid, p_user uuid, p_role public.household_role)
returns void
language plpgsql security definer set search_path = public as $$
declare
  existing_role public.household_role;
begin
  if public.my_role(p_household) is distinct from 'admin' then
    raise exception 'Only admins can change roles';
  end if;
  select role into existing_role from memberships where household_id = p_household and user_id = p_user;
  if existing_role is null then raise exception 'Member not found'; end if;
  if existing_role = 'admin' and p_role <> 'admin' and public.admin_count(p_household) = 1 then
    raise exception 'A household needs at least one admin';
  end if;
  update memberships set role = p_role where household_id = p_household and user_id = p_user;
end;
$$;

-- Admins can remove anyone; anyone can remove themselves (leave). The last admin can't leave.
create or replace function public.remove_member(p_household uuid, p_user uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
  target_role public.household_role;
begin
  if p_user <> auth.uid() and public.my_role(p_household) is distinct from 'admin' then
    raise exception 'Only admins can remove members';
  end if;
  select role into target_role from memberships where household_id = p_household and user_id = p_user;
  if target_role is null then raise exception 'Member not found'; end if;
  if target_role = 'admin' and public.admin_count(p_household) = 1 then
    raise exception 'Make someone else an admin first';
  end if;
  delete from memberships where household_id = p_household and user_id = p_user;
end;
$$;

-- Lock down: RPCs are callable only by signed-in users.
revoke execute on all functions in schema public from anon, public;
grant execute on function
  public.create_household(text, text, text),
  public.create_invite(uuid, public.household_role),
  public.preview_invite(text),
  public.join_household(text),
  public.set_member_role(uuid, uuid, public.household_role),
  public.remove_member(uuid, uuid),
  public.my_role(uuid),
  public.is_member(uuid),
  public.is_adult(uuid),
  public.shares_household(uuid),
  public.admin_count(uuid)
to authenticated;

-- ─── Realtime ─────────────────────────────────────────────────────────────
alter publication supabase_realtime add table public.memberships, public.households;
