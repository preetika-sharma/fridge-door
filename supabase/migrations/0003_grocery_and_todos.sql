-- Fridge Door — M1 grocery lists + M2 to-dos
-- Items and tasks carry household_id (copied from their list by trigger) so RLS and
-- realtime filters work on one column. Kids' additions start as 'pending'.

-- ─── Types ────────────────────────────────────────────────────────────────
create type public.item_status as enum ('pending', 'open', 'done');
create type public.recurrence as enum ('daily', 'weekly', 'monthly');

-- ─── Grocery ──────────────────────────────────────────────────────────────
create table public.grocery_lists (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name         text not null check (char_length(name) between 1 and 40),
  sort_order   int not null default 0,
  created_at   timestamptz not null default now()
);
create index grocery_lists_household_idx on public.grocery_lists (household_id);

create table public.grocery_items (
  id           uuid primary key default gen_random_uuid(),
  list_id      uuid not null references public.grocery_lists (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  name         text not null check (char_length(name) between 1 and 80),
  quantity     text not null default '' check (char_length(quantity) <= 30),
  note         text not null default '' check (char_length(note) <= 200),
  category     text not null default 'Other',
  status       public.item_status not null default 'open',
  created_by   uuid not null default auth.uid() references public.profiles (id),
  created_at   timestamptz not null default now(),
  done_by      uuid references public.profiles (id),
  done_at      timestamptz
);
create index grocery_items_list_idx on public.grocery_items (list_id);
create index grocery_items_household_idx on public.grocery_items (household_id);

-- Remembers each item name the household has used, with its aisle. Feeds autocomplete.
create table public.grocery_catalog (
  household_id uuid not null references public.households (id) on delete cascade,
  name_key     text not null,
  name         text not null,
  category     text not null,
  times_added  int not null default 1,
  updated_at   timestamptz not null default now(),
  primary key (household_id, name_key)
);

-- ─── To-dos ───────────────────────────────────────────────────────────────
create table public.todo_lists (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name         text not null check (char_length(name) between 1 and 40),
  sort_order   int not null default 0,
  created_at   timestamptz not null default now()
);
create index todo_lists_household_idx on public.todo_lists (household_id);

create table public.tasks (
  id           uuid primary key default gen_random_uuid(),
  list_id      uuid not null references public.todo_lists (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  title        text not null check (char_length(title) between 1 and 120),
  notes        text not null default '' check (char_length(notes) <= 1000),
  assignee_id  uuid references public.profiles (id) on delete set null,
  due_on       date,
  recurrence   public.recurrence,
  repeat_of    uuid references public.tasks (id) on delete set null,  -- the task whose completion created this one
  status       public.item_status not null default 'open',
  created_by   uuid not null default auth.uid() references public.profiles (id),
  created_at   timestamptz not null default now(),
  done_by      uuid references public.profiles (id),
  done_at      timestamptz
);
create index tasks_list_idx on public.tasks (list_id);
create index tasks_household_idx on public.tasks (household_id);

-- ─── Keep household_id in step with the parent list ───────────────────────
create or replace function public.set_household_from_grocery_list()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  select household_id into new.household_id from grocery_lists where id = new.list_id;
  if new.household_id is null then raise exception 'List not found'; end if;
  return new;
end;
$$;
create trigger grocery_items_1_household before insert or update of list_id on public.grocery_items
  for each row execute function public.set_household_from_grocery_list();

create or replace function public.set_household_from_todo_list()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  select household_id into new.household_id from todo_lists where id = new.list_id;
  if new.household_id is null then raise exception 'List not found'; end if;
  return new;
end;
$$;
create trigger tasks_1_household before insert or update of list_id on public.tasks
  for each row execute function public.set_household_from_todo_list();

-- Assignees must belong to the task's household. Triggers fire alphabetically, so this runs after tasks_1_household.
create or replace function public.check_task_assignee()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.assignee_id is not null and not exists (
    select 1 from memberships where household_id = new.household_id and user_id = new.assignee_id
  ) then
    raise exception 'Assignee is not in this household';
  end if;
  return new;
end;
$$;
create trigger tasks_2_check_assignee before insert or update of assignee_id, household_id on public.tasks
  for each row execute function public.check_task_assignee();

-- ─── RLS ──────────────────────────────────────────────────────────────────
alter table public.grocery_lists   enable row level security;
alter table public.grocery_items   enable row level security;
alter table public.grocery_catalog enable row level security;
alter table public.todo_lists      enable row level security;
alter table public.tasks           enable row level security;

-- Lists: everyone reads, adults manage.
create policy grocery_lists_select on public.grocery_lists for select to authenticated using (public.is_member(household_id));
create policy grocery_lists_write  on public.grocery_lists for all    to authenticated
  using (public.is_adult(household_id)) with check (public.is_adult(household_id));
create policy todo_lists_select on public.todo_lists for select to authenticated using (public.is_member(household_id));
create policy todo_lists_write  on public.todo_lists for all    to authenticated
  using (public.is_adult(household_id)) with check (public.is_adult(household_id));

-- Grocery items: adults do anything; kids may only add pending items as themselves.
create policy grocery_items_select on public.grocery_items for select to authenticated using (public.is_member(household_id));
create policy grocery_items_insert on public.grocery_items for insert to authenticated with check (
  public.is_adult(household_id)
  or (public.my_role(household_id) = 'kid' and status = 'pending' and created_by = auth.uid())
);
create policy grocery_items_update on public.grocery_items for update to authenticated
  using (public.is_adult(household_id)) with check (public.is_adult(household_id));
create policy grocery_items_delete on public.grocery_items for delete to authenticated using (public.is_adult(household_id));

create policy grocery_catalog_select on public.grocery_catalog for select to authenticated using (public.is_member(household_id));
create policy grocery_catalog_write  on public.grocery_catalog for all    to authenticated
  using (public.is_adult(household_id)) with check (public.is_adult(household_id));

-- Tasks: adults do anything; kids may add pending tasks. Completing goes through set_task_done().
create policy tasks_select on public.tasks for select to authenticated using (public.is_member(household_id));
create policy tasks_insert on public.tasks for insert to authenticated with check (
  public.is_adult(household_id)
  or (public.my_role(household_id) = 'kid' and status = 'pending' and created_by = auth.uid())
);
create policy tasks_update on public.tasks for update to authenticated
  using (public.is_adult(household_id)) with check (public.is_adult(household_id));
create policy tasks_delete on public.tasks for delete to authenticated using (public.is_adult(household_id));

-- ─── RPCs ─────────────────────────────────────────────────────────────────
-- Check a task off (or back on). Adults can do any task; kids only ones assigned to them.
-- Finishing a repeating task creates its next occurrence.
create or replace function public.set_task_done(p_task uuid, p_done boolean)
returns void
language plpgsql security definer set search_path = public as $$
declare
  t tasks%rowtype;
  next_due date;
begin
  select * into t from tasks where id = p_task for update;
  if not found then raise exception 'Task not found'; end if;
  if not (public.is_adult(t.household_id) or (public.is_member(t.household_id) and t.assignee_id = auth.uid())) then
    raise exception 'You can only check off tasks assigned to you';
  end if;
  if t.status = 'pending' then raise exception 'This task is waiting for approval'; end if;

  if p_done and t.status = 'open' then
    update tasks set status = 'done', done_by = auth.uid(), done_at = now() where id = t.id;
    if t.recurrence is not null then
      next_due := greatest(coalesce(t.due_on, current_date), current_date) + case t.recurrence
        when 'daily' then interval '1 day'
        when 'weekly' then interval '1 week'
        else interval '1 month'
      end;
      insert into tasks (list_id, household_id, title, notes, assignee_id, due_on, recurrence, repeat_of, status, created_by)
      values (t.list_id, t.household_id, t.title, t.notes, t.assignee_id, next_due, t.recurrence, t.id, 'open', t.created_by);
    end if;
  elsif not p_done and t.status = 'done' then
    update tasks set status = 'open', done_by = null, done_at = null where id = t.id;
    -- Undo: drop the next occurrence this completion created, if nobody has finished it yet.
    delete from tasks where repeat_of = t.id and status = 'open';
  end if;
end;
$$;

-- Every new household starts with one grocery list and one to-do list.
create or replace function public.create_default_lists()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into grocery_lists (household_id, name) values (new.id, 'Groceries');
  insert into todo_lists (household_id, name) values (new.id, 'Household');
  return new;
end;
$$;
create trigger households_default_lists after insert on public.households
  for each row execute function public.create_default_lists();

-- Existing households get their defaults too.
insert into public.grocery_lists (household_id, name)
  select id, 'Groceries' from public.households h
  where not exists (select 1 from public.grocery_lists l where l.household_id = h.id);
insert into public.todo_lists (household_id, name)
  select id, 'Household' from public.households h
  where not exists (select 1 from public.todo_lists l where l.household_id = h.id);

revoke execute on function public.set_task_done(uuid, boolean) from anon, public;
grant execute on function public.set_task_done(uuid, boolean) to authenticated;

-- ─── Realtime ─────────────────────────────────────────────────────────────
alter publication supabase_realtime add table
  public.grocery_lists, public.grocery_items, public.todo_lists, public.tasks;
