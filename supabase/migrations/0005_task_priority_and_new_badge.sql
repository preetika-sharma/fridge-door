-- Fridge Door — task priority + "new for you" badge (PRD §5.2.1, §5.2.2)

create type public.task_priority as enum ('urgent', 'high', 'medium', 'low');

-- Null priority means "none".
alter table public.tasks add column priority public.task_priority;

-- False while the assignee hasn't opened a task that reached them from someone else
-- (or a repeating chore that came back). Drives the To-dos tab badge.
alter table public.tasks add column assignee_seen boolean not null default true;

-- Clients can't set assignee_seen directly; this trigger decides it, and only mark_task_seen() may flip it on.
-- Named tasks_3_* so it runs after tasks_1_household and tasks_2_check_assignee (triggers fire alphabetically).
create or replace function public.track_task_seen()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.assignee_seen := new.assignee_id is null
      or (new.repeat_of is null and new.assignee_id = auth.uid());
  elsif new.assignee_id is distinct from old.assignee_id then
    new.assignee_seen := new.assignee_id is null or new.assignee_id = auth.uid();
  elsif current_setting('fridge_door.marking_seen', true) = 'on' then
    new.assignee_seen := true;
  else
    new.assignee_seen := old.assignee_seen;
  end if;
  return new;
end;
$$;

create trigger tasks_3_seen before insert or update on public.tasks
  for each row execute function public.track_task_seen();

-- The assignee opened the task: it's no longer new for them.
create or replace function public.mark_task_seen(p_task uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  perform set_config('fridge_door.marking_seen', 'on', true);
  update tasks set assignee_seen = true
  where id = p_task and assignee_id = auth.uid() and not assignee_seen;
  perform set_config('fridge_door.marking_seen', 'off', true);
end;
$$;

revoke execute on function public.mark_task_seen(uuid) from anon, public;
grant execute on function public.mark_task_seen(uuid) to authenticated;
